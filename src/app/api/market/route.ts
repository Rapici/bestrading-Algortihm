import { NextRequest, NextResponse } from 'next/server';
import { AnalysisResult, CandleData, PriceLevel, MovingAverage, Pattern, Signal } from '@/types';
import { resolveConversionRate } from '@/lib/exchangeRate';
import { sanitizeTimeSeries } from '@/lib/sanitizeTimeSeries';
import { activeForecastModel } from '@/lib/forecast/registry';
import { deriveTradingSignal } from '@/lib/risk/tradingSignal';

// Fetch real market data from Yahoo Finance
export async function GET(request: NextRequest) {
  const searchParams = request.nextUrl.searchParams;
  const symbol = searchParams.get('symbol');
  const interval = searchParams.get('interval') || '1h'; // 1m, 5m, 15m, 1h, 1d
  const range = searchParams.get('range') || '1mo'; // 1d, 5d, 1mo, 3mo, 6mo, 1y
  const requestedCurrency = (searchParams.get('currency') || 'EUR').toUpperCase();

  if (!symbol) {
    return NextResponse.json({ error: 'Symbol is required' }, { status: 400 });
  }

  try {

    // Map interval to Yahoo Finance format
    const yahooInterval = mapInterval(interval);
    const yahooRange = mapRange(range, interval);

    // Fetch data from Yahoo Finance
    const url = `https://query1.finance.yahoo.com/v8/finance/chart/${encodeURIComponent(symbol)}?interval=${yahooInterval}&range=${yahooRange}&includePrePost=false`;
    
    const response = await fetch(url, {
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
      },
      next: { revalidate: 60 },
    });

    if (!response.ok) {
      throw new Error(`Yahoo Finance API error: ${response.status}`);
    }

    const data = await response.json();
    
    if (data.chart.error) {
      throw new Error(data.chart.error.description);
    }

    const result = data.chart.result[0];
    const meta = result.meta;
    const timestamps = result.timestamp || [];
    const quote = result.indicators.quote[0];

    // Build candle data
    const candles: CandleData[] = [];
    for (let i = 0; i < timestamps.length; i++) {
      if (quote.open[i] !== null && quote.close[i] !== null) {
        candles.push({
          time: timestamps[i],
          open: roundPrice(quote.open[i]),
          high: roundPrice(quote.high[i]),
          low: roundPrice(quote.low[i]),
          close: roundPrice(quote.close[i]),
          volume: quote.volume[i] || 0,
        });
      }
    }

    if (candles.length === 0) {
      throw new Error('No data available for this symbol');
    }

    // Yahoo occasionally returns duplicate/out-of-order timestamps (e.g.
    // around DST changes or pre/post-market overlaps); lightweight-charts
    // throws at render time if candles aren't strictly ascending/unique.
    const sanitizedCandles = sanitizeTimeSeries(candles);

    // Calculate technical analysis
    const analysis = await calculateTechnicalAnalysis(sanitizedCandles, symbol, meta, interval, requestedCurrency);

    return NextResponse.json(analysis);
  } catch (error: any) {
    return NextResponse.json(
      { error: error.message || 'Failed to fetch market data' },
      { status: 500 }
    );
  }
}

function mapInterval(interval: string): string {
  const map: Record<string, string> = {
    '1m': '1m',
    '5m': '5m',
    '15m': '15m',
    '30m': '30m',
    '1h': '1h',
    '4h': '1h', // Yahoo doesn't support 4h, we'll aggregate
    '1d': '1d',
    '1wk': '1wk',
    '1w': '1wk',
    '1mo': '1mo',
    '1M': '1mo',
  };
  return map[interval] || '1h';
}

function mapRange(range: string, interval: string): string {
  // Adjust range based on interval for appropriate data
  if (interval === '1m') return '1d';
  if (interval === '5m') return '5d';
  if (interval === '15m') return '5d';
  if (interval === '30m') return '1mo';
  if (interval === '1h') return '1mo';
  if (interval === '4h') return '3mo';
  if (interval === '1d') return '1y';
  if (interval === '1wk' || interval === '1w') return '2y';
  if (interval === '1mo' || interval === '1M') return '5y';
  return range;
}

function roundPrice(price: number): number {
  if (price > 1000) return Math.round(price * 100) / 100;
  if (price > 1) return Math.round(price * 1000) / 1000;
  return Math.round(price * 100000) / 100000;
}

async function calculateTechnicalAnalysis(
  candles: CandleData[],
  symbol: string,
  meta: any,
  interval: string,
  requestedCurrency: string
): Promise<AnalysisResult> {
  const closes = candles.map((c) => c.close);
  const highs = candles.map((c) => c.high);
  const lows = candles.map((c) => c.low);
  const volumes = candles.map((c) => c.volume || 0);

  // Calculate Moving Averages
  const ema20 = calculateEMA(closes, 20);
  const ema50 = calculateEMA(closes, 50);
  const sma200 = calculateSMA(closes, Math.min(200, closes.length));

  // Calculate Support & Resistance
  const priceLevels = findSupportResistance(candles);

  // Calculate RSI
  const rsi = calculateRSI(closes, 14);

  // Calculate MACD
  const macd = calculateMACD(closes);

  // Detect patterns
  const patterns = detectPatterns(candles, ema20, ema50);

  // Generate volume data
  const volumeData = candles.map((c, i) => ({
    time: c.time,
    value: c.volume || 0,
    color: c.close >= c.open ? '#26a69a80' : '#ef535080',
  }));

  // Calculate analysis summary
  const summary = generateSummary(candles, ema20, ema50, sma200, rsi, macd, priceLevels);

  // Price stats
  const lastPrice = candles[candles.length - 1].close;
  const minPrice = Math.min(...lows);
  const maxPrice = Math.max(...highs);

  // Quantitative forecast (placeholder moving-average + volatility model; see
  // src/lib/forecast/registry.ts to swap in a more advanced engine later).
  // Computed in the chart's native currency, like the candles themselves.
  const lastCandleTime = Number(candles[candles.length - 1].time);
  const prevCandleTime = candles.length > 1 ? Number(candles[candles.length - 2].time) : lastCandleTime - 86400;
  const stepSeconds = Math.max(1, lastCandleTime - prevCandleTime);
  const forecast = activeForecastModel.generate(closes, lastCandleTime, stepSeconds);

  // Trading signal + ATR-based risk management, derived from the same
  // EMA/RSI/MACD-based bias computed above.
  const tradingSignal = deriveTradingSignal(summary.bias, summary.confidence, lastPrice, candles, priceLevels);

  // Convert the summary price fields to the requested display currency. Only
  // USD<->EUR is supported; the chart's candles/levels stay in native currency.
  const nativeCurrency = (meta?.currency || 'USD').toUpperCase();
  let outputCurrency = nativeCurrency;

  let currentPrice = typeof meta?.regularMarketPrice === 'number' ? meta.regularMarketPrice : lastPrice;
  let previousClose = typeof meta?.regularMarketPreviousClose === 'number' ? meta.regularMarketPreviousClose : candles[0].open;
  let change = typeof meta?.regularMarketChange === 'number' ? meta.regularMarketChange : currentPrice - candles[0].open;
  const changePercent = typeof meta?.regularMarketChangePercent === 'number' ? meta.regularMarketChangePercent : ((currentPrice - candles[0].open) / candles[0].open) * 100;

  const conversionRate = await resolveConversionRate(nativeCurrency, requestedCurrency);
  if (conversionRate !== null && conversionRate !== 1) {
    currentPrice *= conversionRate;
    previousClose *= conversionRate;
    change *= conversionRate;
    outputCurrency = requestedCurrency;
    // changePercent is a ratio and is unaffected by currency conversion.
  }

  return {
    candles,
    priceLevels,
    trendLines: generateTrendLines(candles),
    movingAverages: [
      {
        type: 'EMA',
        period: 20,
        data: sanitizeTimeSeries(ema20.map((value, idx) => ({
          time: candles[candles.length - ema20.length + idx]?.time ?? candles[candles.length - 1].time,
          value,
        }))),
        color: '#f7931a',
        visible: true,
      },
      {
        type: 'EMA',
        period: 50,
        data: sanitizeTimeSeries(ema50.map((value, idx) => ({
          time: candles[candles.length - ema50.length + idx]?.time ?? candles[candles.length - 1].time,
          value,
        }))),
        color: '#00bcd4',
        visible: true,
      },
      {
        type: 'SMA',
        period: 200,
        data: sanitizeTimeSeries(sma200.map((value, idx) => ({
          time: candles[candles.length - sma200.length + idx]?.time ?? candles[candles.length - 1].time,
          value,
        }))),
        color: '#e91e63',
        visible: true,
      },
    ],
    patterns,
    rsi: sanitizeTimeSeries(rsi.map((value, idx) => ({
      time: candles[idx + (closes.length - rsi.length)]?.time ?? candles[candles.length - 1].time,
      value,
    }))),
    macd: sanitizeTimeSeries(macd.histogram.map((h, idx) => ({
      time: candles[idx + (closes.length - macd.histogram.length)]?.time ?? candles[candles.length - 1].time,
      macd: macd.macdLine[idx + (closes.length - macd.macdLine.length)] ?? 0,
      signal: macd.signalLine[idx + (closes.length - macd.signalLine.length)] ?? 0,
      histogram: h,
    }))),
    volume: sanitizeTimeSeries(volumeData),
    summary,
    forecast,
    tradingSignal,
    metadata: {
      symbol: meta?.symbol || symbol,
      timeframe: formatInterval(interval),
      exchange: meta?.exchangeName || meta?.exchange || 'Unknown',
      analyzedAt: new Date().toISOString(),
      candleCount: candles.length,
      priceRange: {
        high: roundPrice(maxPrice),
        low: roundPrice(minPrice),
      },
      currentPrice: roundPrice(currentPrice),
      previousClose: roundPrice(previousClose),
      change: roundPrice(change),
      changePercent: roundPrice(changePercent),
      currency: outputCurrency,
    },
  } as AnalysisResult;
}

function calculateEMA(data: number[], period: number): number[] {
  const result: number[] = [];
  const k = 2 / (period + 1);
  let ema = data.slice(0, period).reduce((a, b) => a + b, 0) / period;

  for (let i = 0; i < data.length; i++) {
    if (i < period - 1) {
      continue;
    } else if (i === period - 1) {
      result.push(roundPrice(ema));
    } else {
      ema = data[i] * k + ema * (1 - k);
      result.push(roundPrice(ema));
    }
  }

  return result;
}

function calculateSMA(data: number[], period: number): number[] {
  const result: number[] = [];

  for (let i = period - 1; i < data.length; i++) {
    const sum = data.slice(i - period + 1, i + 1).reduce((a, b) => a + b, 0);
    result.push(roundPrice(sum / period));
  }

  return result;
}

function calculateRSI(closes: number[], period: number = 14): number[] {
  const result: number[] = [];
  let gains = 0;
  let losses = 0;

  for (let i = 1; i < closes.length; i++) {
    const change = closes[i] - closes[i - 1];

    if (i <= period) {
      if (change > 0) gains += change;
      else losses -= change;

      if (i === period) {
        const avgGain = gains / period;
        const avgLoss = losses / period;
        const rs = avgLoss === 0 ? 100 : avgGain / avgLoss;
        result.push(Math.round((100 - 100 / (1 + rs)) * 100) / 100);
      }
    } else {
      const avgGain = (gains * (period - 1) + (change > 0 ? change : 0)) / period;
      const avgLoss = (losses * (period - 1) + (change < 0 ? -change : 0)) / period;
      gains = avgGain;
      losses = avgLoss;
      const rs = avgLoss === 0 ? 100 : avgGain / avgLoss;
      result.push(Math.round((100 - 100 / (1 + rs)) * 100) / 100);
    }
  }

  return result;
}

function calculateMACD(
  closes: number[],
  fastPeriod: number = 12,
  slowPeriod: number = 26,
  signalPeriod: number = 9
) {
  const fastEMA = calculateEMA(closes, fastPeriod);
  const slowEMA = calculateEMA(closes, slowPeriod);

  // Align arrays
  const offset = fastPeriod - 1;
  const macdLine: number[] = [];

  for (let i = 0; i < slowEMA.length; i++) {
    const fastIndex = i + (slowPeriod - fastPeriod);
    if (fastIndex >= 0 && fastIndex < fastEMA.length) {
      macdLine.push(roundPrice(fastEMA[fastIndex] - slowEMA[i]));
    }
  }

  const signalLine = calculateEMA(macdLine, signalPeriod);
  const histogram: number[] = [];

  for (let i = 0; i < signalLine.length; i++) {
    const macdIndex = i + (signalPeriod - 1);
    if (macdIndex < macdLine.length) {
      histogram.push(roundPrice(macdLine[macdIndex] - signalLine[i]));
    }
  }

  return { macdLine, signalLine, histogram };
}

function findSupportResistance(candles: CandleData[]): PriceLevel[] {
  const levels: PriceLevel[] = [];
  const closes = candles.map((c) => c.close);
  const highs = candles.map((c) => c.high);
  const lows = candles.map((c) => c.low);

  const minPrice = Math.min(...lows);
  const maxPrice = Math.max(...highs);
  const priceRange = maxPrice - minPrice;

  // Find swing highs and lows
  const swingHighs: number[] = [];
  const swingLows: number[] = [];

  for (let i = 2; i < candles.length - 2; i++) {
    // Swing high
    if (
      highs[i] > highs[i - 1] &&
      highs[i] > highs[i - 2] &&
      highs[i] > highs[i + 1] &&
      highs[i] > highs[i + 2]
    ) {
      swingHighs.push(highs[i]);
    }
    // Swing low
    if (
      lows[i] < lows[i - 1] &&
      lows[i] < lows[i - 2] &&
      lows[i] < lows[i + 1] &&
      lows[i] < lows[i + 2]
    ) {
      swingLows.push(lows[i]);
    }
  }

  // Cluster swing points
  const clusterLevels = (prices: number[], type: 'support' | 'resistance') => {
    if (prices.length === 0) return;
    
    prices.sort((a, b) => a - b);
    const clusters: number[][] = [];
    let currentCluster = [prices[0]];

    for (let i = 1; i < prices.length; i++) {
      if (prices[i] - currentCluster[currentCluster.length - 1] < priceRange * 0.02) {
        currentCluster.push(prices[i]);
      } else {
        clusters.push(currentCluster);
        currentCluster = [prices[i]];
      }
    }
    clusters.push(currentCluster);

    clusters.forEach((cluster) => {
      const avgPrice = cluster.reduce((a, b) => a + b, 0) / cluster.length;
      const touches = cluster.length;
      const strength = touches >= 3 ? 'strong' : touches >= 2 ? 'moderate' : 'weak';

      levels.push({
        price: roundPrice(avgPrice),
        type,
        strength,
        touches,
      });
    });
  };

  clusterLevels(swingHighs, 'resistance');
  clusterLevels(swingLows, 'support');

  // Add Fibonacci levels
  const lastClose = closes[closes.length - 1];
  const fibLevels = [0.236, 0.382, 0.5, 0.618, 0.786];
  
  fibLevels.forEach((fib) => {
    const price = minPrice + priceRange * fib;
    const type = price < lastClose ? 'support' : 'resistance';
    
    // Only add if not too close to existing level
    const exists = levels.some((l) => Math.abs(l.price - price) < priceRange * 0.01);
    if (!exists) {
      levels.push({
        price: roundPrice(price),
        type,
        strength: 'moderate',
        touches: 1,
      });
    }
  });

  return levels.sort((a, b) => b.price - a.price).slice(0, 10);
}

function generateTrendLines(candles: CandleData[]) {
  const lows = candles.map((c) => c.low);
  const highs = candles.map((c) => c.high);

  // Simple trendline from recent lows
  const recentLows: { index: number; price: number }[] = [];
  for (let i = 2; i < Math.min(candles.length - 2, 50); i++) {
    if (lows[i] < lows[i - 1] && lows[i] < lows[i + 1]) {
      recentLows.push({ index: i, price: lows[i] });
    }
  }

  const trendLines = [];

  if (recentLows.length >= 2) {
    const start = recentLows[0];
    const end = recentLows[recentLows.length - 1];
    
    trendLines.push({
      id: 'tl-support',
      startTime: candles[start.index].time as number,
      startPrice: start.price,
      endTime: candles[candles.length - 1].time as number,
      endPrice: start.price + (end.price - start.price) * (candles.length - 1 - start.index) / (end.index - start.index),
      type: 'support' as const,
      color: '#26a69a',
    });
  }

  return trendLines;
}

// NOTE: `description` below is hardcoded English prose, same as the signal
// messages and outlook/recommendation text in generateSummary() further
// down. The frontend pattern-matches these fixed templates to translate them
// (see src/lib/translateMarketText.ts) rather than this API returning i18n
// keys + params directly. If these templates change, update that file too —
// a cleaner long-term fix would be for this route to return structured
// {key, params} data and let the frontend render the sentence per locale.
function detectPatterns(candles: CandleData[], ema20: number[], ema50: number[]): Pattern[] {
  const patterns: Pattern[] = [];
  const closes = candles.map((c) => c.close);
  const highs = candles.map((c) => c.high);
  const lows = candles.map((c) => c.low);

  // Detect trend
  const recentCloses = closes.slice(-20);
  const trendUp = recentCloses[recentCloses.length - 1] > recentCloses[0];
  
  // Higher highs / Lower lows detection
  let higherHighs = 0;
  let lowerLows = 0;
  
  for (let i = closes.length - 10; i < closes.length - 1; i++) {
    if (highs[i + 1] > highs[i]) higherHighs++;
    if (lows[i + 1] < lows[i]) lowerLows++;
  }

  if (higherHighs >= 6) {
    patterns.push({
      id: 'pattern-uptrend',
      name: 'Uptrend Channel',
      type: 'channel',
      startTime: candles[candles.length - 20].time as number,
      endTime: candles[candles.length - 1].time as number,
      coordinates: [],
      confidence: 70 + higherHighs * 2,
      description: 'Price is making higher highs, indicating bullish momentum.',
      bullishBearish: 'bullish',
    });
  } else if (lowerLows >= 6) {
    patterns.push({
      id: 'pattern-downtrend',
      name: 'Downtrend Channel',
      type: 'channel',
      startTime: candles[candles.length - 20].time as number,
      endTime: candles[candles.length - 1].time as number,
      coordinates: [],
      confidence: 70 + lowerLows * 2,
      description: 'Price is making lower lows, indicating bearish momentum.',
      bullishBearish: 'bearish',
    });
  }

  // Range detection
  const last20High = Math.max(...highs.slice(-20));
  const last20Low = Math.min(...lows.slice(-20));
  const rangePercent = (last20High - last20Low) / last20Low * 100;

  if (rangePercent < 5 && closes.length > 20) {
    patterns.push({
      id: 'pattern-range',
      name: 'Consolidation Range',
      type: 'range',
      startTime: candles[candles.length - 20].time as number,
      endTime: candles[candles.length - 1].time as number,
      coordinates: [],
      confidence: 75,
      description: `Price is consolidating in a tight ${rangePercent.toFixed(1)}% range.`,
      bullishBearish: 'neutral',
    });
  }

  // EMA crossover detection
  if (ema20.length > 5 && ema50.length > 5) {
    const recentEma20 = ema20.slice(-5);
    const recentEma50 = ema50.slice(-5);
    
    // Golden cross (bullish)
    if (recentEma20[0] < recentEma50[0] && recentEma20[recentEma20.length - 1] > recentEma50[recentEma50.length - 1]) {
      patterns.push({
        id: 'pattern-golden-cross',
        name: 'Golden Cross',
        type: 'breakout',
        startTime: candles[candles.length - 5].time as number,
        endTime: candles[candles.length - 1].time as number,
        coordinates: [],
        confidence: 80,
        description: 'EMA 20 crossed above EMA 50, signaling potential bullish trend.',
        bullishBearish: 'bullish',
      });
    }
    
    // Death cross (bearish)
    if (recentEma20[0] > recentEma50[0] && recentEma20[recentEma20.length - 1] < recentEma50[recentEma50.length - 1]) {
      patterns.push({
        id: 'pattern-death-cross',
        name: 'Death Cross',
        type: 'breakout',
        startTime: candles[candles.length - 5].time as number,
        endTime: candles[candles.length - 1].time as number,
        coordinates: [],
        confidence: 80,
        description: 'EMA 20 crossed below EMA 50, signaling potential bearish trend.',
        bullishBearish: 'bearish',
      });
    }
  }

  return patterns;
}

// NOTE: signal.message, the returned outlook and recommendation strings are
// hardcoded English prose. See the comment on detectPatterns() above — the
// frontend translates these via src/lib/translateMarketText.ts.
function generateSummary(
  candles: CandleData[],
  ema20: number[],
  ema50: number[],
  sma200: number[],
  rsi: number[],
  macd: { macdLine: number[]; signalLine: number[]; histogram: number[] },
  priceLevels: PriceLevel[]
) {
  if (!candles || candles.length === 0) {
    return {
      bias: 'neutral' as const,
      confidence: 0,
      signals: [],
      keyLevels: [],
      recommendation: 'Insufficient data for analysis',
    };
  }

  const lastPrice = candles[candles.length - 1]?.close || 0;
  const lastEma20 = ema20.length > 0 ? ema20[ema20.length - 1] : lastPrice;
  const lastEma50 = ema50.length > 0 ? ema50[ema50.length - 1] : lastPrice;
  const lastSma200 = sma200.length > 0 ? sma200[sma200.length - 1] : null;
  const lastRsi = rsi.length > 0 ? rsi[rsi.length - 1] : 50;
  const lastMacdHistogram = macd.histogram.length > 0 ? macd.histogram[macd.histogram.length - 1] : 0;

  const signals: Signal[] = [];
  let bullishPoints = 0;
  let bearishPoints = 0;

  const formatPrice = (price: number | null | undefined) => {
    if (price === null || price === undefined || isNaN(price)) return '0';
    return price.toLocaleString();
  };

  if (lastPrice > lastEma20) {
    bullishPoints += 1;
    signals.push({
      type: 'buy',
      indicator: 'EMA 20',
      message: `Price ($${formatPrice(lastPrice)}) is above EMA 20 ($${formatPrice(lastEma20)})`,
      strength: 'moderate',
    });
  } else {
    bearishPoints += 1;
    signals.push({
      type: 'sell',
      indicator: 'EMA 20',
      message: `Price ($${formatPrice(lastPrice)}) is below EMA 20 ($${formatPrice(lastEma20)})`,
      strength: 'moderate',
    });
  }

  // EMA 20 vs EMA 50
  if (lastEma20 > lastEma50) {
    bullishPoints += 2;
    signals.push({
      type: 'buy',
      indicator: 'EMA Cross',
      message: 'EMA 20 is above EMA 50 (bullish alignment)',
      strength: 'strong',
    });
  } else {
    bearishPoints += 2;
    signals.push({
      type: 'sell',
      indicator: 'EMA Cross',
      message: 'EMA 20 is below EMA 50 (bearish alignment)',
      strength: 'strong',
    });
  }

  // Helper function to format RSI safely
  const formatRsi = (value: number) => {
    if (value === null || value === undefined || isNaN(value)) return '50.0';
    return value.toFixed(1);
  };

  // RSI
  if (lastRsi > 70) {
    signals.push({
      type: 'warning',
      indicator: 'RSI',
      message: `RSI at ${formatRsi(lastRsi)} - Overbought territory`,
      strength: 'strong',
    });
    bearishPoints += 1;
  } else if (lastRsi < 30) {
    signals.push({
      type: 'warning',
      indicator: 'RSI',
      message: `RSI at ${formatRsi(lastRsi)} - Oversold territory`,
      strength: 'strong',
    });
    bullishPoints += 1;
  } else if (lastRsi > 50) {
    bullishPoints += 0.5;
    signals.push({
      type: 'hold',
      indicator: 'RSI',
      message: `RSI at ${formatRsi(lastRsi)} - Bullish momentum`,
      strength: 'weak',
    });
  } else {
    bearishPoints += 0.5;
    signals.push({
      type: 'hold',
      indicator: 'RSI',
      message: `RSI at ${formatRsi(lastRsi)} - Bearish momentum`,
      strength: 'weak',
    });
  }

  // MACD
  if (lastMacdHistogram > 0) {
    bullishPoints += 1;
    signals.push({
      type: 'buy',
      indicator: 'MACD',
      message: 'MACD histogram is positive (bullish momentum)',
      strength: 'moderate',
    });
  } else {
    bearishPoints += 1;
    signals.push({
      type: 'sell',
      indicator: 'MACD',
      message: 'MACD histogram is negative (bearish momentum)',
      strength: 'moderate',
    });
  }

  // SMA 200 trend
  if (lastSma200) {
    if (lastPrice > lastSma200) {
      bullishPoints += 1.5;
      signals.push({
        type: 'buy',
        indicator: 'SMA 200',
        message: 'Price is above 200 SMA (long-term bullish)',
        strength: 'strong',
      });
    } else {
      bearishPoints += 1.5;
      signals.push({
        type: 'sell',
        indicator: 'SMA 200',
        message: 'Price is below 200 SMA (long-term bearish)',
        strength: 'strong',
      });
    }
  }

  // Determine bias
  const totalPoints = bullishPoints + bearishPoints;
  const bullishPercent = totalPoints > 0 ? (bullishPoints / totalPoints) * 100 : 50;
  
  let bias: 'bullish' | 'bearish' | 'neutral';
  if (bullishPercent > 60) bias = 'bullish';
  else if (bullishPercent < 40) bias = 'bearish';
  else bias = 'neutral';

  const confidence = Math.round(Math.abs(bullishPercent - 50) + 50);

  // Key levels
  const supports = priceLevels.filter((l) => l.type === 'support' && l.price < lastPrice);
  const resistances = priceLevels.filter((l) => l.type === 'resistance' && l.price > lastPrice);

  const immediateSupport = supports.length > 0 ? Math.max(...supports.map((l) => l.price)) : lastPrice * 0.97;
  const immediateResistance = resistances.length > 0 ? Math.min(...resistances.map((l) => l.price)) : lastPrice * 1.03;
  const majorSupport = supports.length > 0 ? Math.min(...supports.map((l) => l.price)) : lastPrice * 0.9;
  const majorResistance = resistances.length > 0 ? Math.max(...resistances.map((l) => l.price)) : lastPrice * 1.1;

  // Generate outlook
  const outlook = bias === 'bullish'
    ? `Bullish structure with ${signals.filter((s) => s.type === 'buy').length} buy signals. Watch resistance at $${formatPrice(immediateResistance)}.`
    : bias === 'bearish'
    ? `Bearish structure with ${signals.filter((s) => s.type === 'sell').length} sell signals. Watch support at $${formatPrice(immediateSupport)}.`
    : `Neutral/consolidating. Range between $${formatPrice(immediateSupport)} and $${formatPrice(immediateResistance)}.`;

  // Generate recommendation
  const upsidePercent = lastPrice > 0 ? ((immediateResistance - lastPrice) / lastPrice * 100) : 0;
  const recommendation = bias === 'bullish'
    ? `Consider long positions with stops below $${formatPrice(immediateSupport)}. Target: $${formatPrice(immediateResistance)} (${upsidePercent.toFixed(1)}% upside).`
    : bias === 'bearish'
    ? `Consider short positions or reducing exposure. Stop above $${formatPrice(immediateResistance)}. Support target: $${formatPrice(immediateSupport)}.`
    : `Wait for breakout confirmation. Buy above $${formatPrice(immediateResistance)} or sell below $${formatPrice(immediateSupport)}.`;

  return {
    bias,
    confidence,
    shortTermOutlook: outlook,
    keyLevels: {
      immediateSupport: roundPrice(immediateSupport),
      immediateResistance: roundPrice(immediateResistance),
      majorSupport: roundPrice(majorSupport),
      majorResistance: roundPrice(majorResistance),
    },
    signals,
    recommendation,
  };
}

function formatInterval(interval: string): string {
  const map: Record<string, string> = {
    '1m': '1 Minute',
    '5m': '5 Minutes',
    '15m': '15 Minutes',
    '30m': '30 Minutes',
    '1h': '1 Hour',
    '4h': '4 Hours',
    '1d': 'Daily',
    '1w': 'Weekly',
    '1M': 'Monthly',
  };
  return map[interval] || interval;
}
