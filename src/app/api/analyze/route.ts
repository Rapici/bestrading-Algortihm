import { NextRequest, NextResponse } from 'next/server';
import { AnalysisResult } from '@/types';

// This is a mock API that generates sample analysis data
// In production, this would call the Python backend for AI image analysis

export async function POST(request: NextRequest) {
  try {
    const { image } = await request.json();

    if (!image) {
      return NextResponse.json(
        { error: 'No image provided' },
        { status: 400 }
      );
    }

    // In production, send image to Python backend for analysis
    // const response = await fetch('http://localhost:8000/analyze', {
    //   method: 'POST',
    //   headers: { 'Content-Type': 'application/json' },
    //   body: JSON.stringify({ image }),
    // });
    // return NextResponse.json(await response.json());

    // For demo purposes, generate mock analysis data
    const mockAnalysis = generateMockAnalysis();

    // Simulate processing time
    await new Promise((resolve) => setTimeout(resolve, 2000));

    return NextResponse.json(mockAnalysis);
  } catch (error) {
    return NextResponse.json(
      { error: 'Failed to analyze image' },
      { status: 500 }
    );
  }
}

function generateMockAnalysis(): AnalysisResult {
  // Generate realistic candle data
  const basePrice = 42000 + Math.random() * 5000;
  const volatility = 0.02;
  const candleCount = 100;
  const startTime = Math.floor(Date.now() / 1000) - candleCount * 3600;

  const candles = [];
  let currentPrice = basePrice;

  for (let i = 0; i < candleCount; i++) {
    const time = startTime + i * 3600;
    const change = (Math.random() - 0.48) * volatility * currentPrice;
    const open = currentPrice;
    const close = currentPrice + change;
    const high = Math.max(open, close) + Math.random() * volatility * currentPrice * 0.5;
    const low = Math.min(open, close) - Math.random() * volatility * currentPrice * 0.5;

    candles.push({
      time,
      open: Math.round(open * 100) / 100,
      high: Math.round(high * 100) / 100,
      low: Math.round(low * 100) / 100,
      close: Math.round(close * 100) / 100,
      volume: Math.floor(Math.random() * 1000000) + 500000,
    });

    currentPrice = close;
  }

  // Calculate EMAs
  const ema20Data = calculateEMA(candles, 20);
  const ema50Data = calculateEMA(candles, 50);
  const sma200Data = calculateSMA(candles, Math.min(200, candles.length));

  // Find support and resistance levels
  const prices = candles.map((c) => c.close);
  const minPrice = Math.min(...candles.map((c) => c.low));
  const maxPrice = Math.max(...candles.map((c) => c.high));
  const priceRange = maxPrice - minPrice;

  const priceLevels = [
    {
      price: Math.round((minPrice + priceRange * 0.236) * 100) / 100,
      type: 'support' as const,
      strength: 'strong' as const,
      touches: 3,
    },
    {
      price: Math.round((minPrice + priceRange * 0.382) * 100) / 100,
      type: 'support' as const,
      strength: 'moderate' as const,
      touches: 2,
    },
    {
      price: Math.round((minPrice + priceRange * 0.5) * 100) / 100,
      type: 'support' as const,
      strength: 'weak' as const,
      touches: 1,
    },
    {
      price: Math.round((minPrice + priceRange * 0.618) * 100) / 100,
      type: 'resistance' as const,
      strength: 'moderate' as const,
      touches: 2,
    },
    {
      price: Math.round((minPrice + priceRange * 0.786) * 100) / 100,
      type: 'resistance' as const,
      strength: 'strong' as const,
      touches: 4,
    },
    {
      price: Math.round(maxPrice * 100) / 100,
      type: 'resistance' as const,
      strength: 'strong' as const,
      touches: 2,
    },
  ];

  // Volume data
  const volume = candles.map((c, i) => ({
    time: c.time,
    value: c.volume!,
    color: c.close >= c.open ? '#26a69a80' : '#ef535080',
  }));

  // Determine bias
  const recentCandles = candles.slice(-20);
  const recentChange = (recentCandles[recentCandles.length - 1].close - recentCandles[0].open) / recentCandles[0].open;
  const bias = recentChange > 0.02 ? 'bullish' : recentChange < -0.02 ? 'bearish' : 'neutral';
  const lastPrice = candles[candles.length - 1].close;

  // Generate patterns
  const patterns = [
    {
      id: 'pattern-1',
      name: 'Ascending Channel',
      type: 'channel' as const,
      startTime: candles[20].time as number,
      endTime: candles[60].time as number,
      coordinates: [],
      confidence: 78,
      description: 'Price is trading within an ascending channel, suggesting continued upward momentum.',
      bullishBearish: 'bullish' as const,
    },
    {
      id: 'pattern-2',
      name: 'Support Zone Test',
      type: 'range' as const,
      startTime: candles[70].time as number,
      endTime: candles[90].time as number,
      coordinates: [],
      confidence: 85,
      description: 'Price is testing a key support zone with multiple touches, watch for bounce or breakdown.',
      bullishBearish: 'neutral' as const,
    },
  ];

  const result: AnalysisResult = {
    candles,
    priceLevels,
    trendLines: [
      {
        id: 'tl-1',
        startTime: candles[0].time as number,
        startPrice: candles[0].low,
        endTime: candles[candles.length - 1].time as number,
        endPrice: candles[candles.length - 1].low + priceRange * 0.1,
        type: 'support',
        color: '#26a69a',
      },
    ],
    movingAverages: [
      { type: 'EMA', period: 20, data: ema20Data, color: '#f7931a', visible: true },
      { type: 'EMA', period: 50, data: ema50Data, color: '#00bcd4', visible: true },
      { type: 'SMA', period: 200, data: sma200Data, color: '#e91e63', visible: true },
    ],
    patterns,
    volume,
    summary: {
      bias,
      confidence: Math.floor(Math.random() * 20) + 65,
      shortTermOutlook: bias === 'bullish'
        ? `The chart shows a ${bias} structure with price making higher highs and higher lows. The EMA 20 is above EMA 50, confirming the uptrend. Key resistance at $${formatPrice(priceLevels.find(p => p.type === 'resistance')?.price || maxPrice)} should be watched for a potential breakout.`
        : bias === 'bearish'
        ? `The chart displays a ${bias} structure with price making lower highs and lower lows. The EMA 20 has crossed below EMA 50, signaling downward momentum. Support at $${formatPrice(priceLevels.find(p => p.type === 'support')?.price || minPrice)} is critical to hold.`
        : `The market is in a consolidation phase with no clear directional bias. Price is ranging between support at $${formatPrice(minPrice)} and resistance at $${formatPrice(maxPrice)}. Wait for a clear breakout before taking directional positions.`,
      keyLevels: {
        immediateSupport: Math.round((lastPrice * 0.97) * 100) / 100,
        immediateResistance: Math.round((lastPrice * 1.03) * 100) / 100,
        majorSupport: Math.round(minPrice * 100) / 100,
        majorResistance: Math.round(maxPrice * 100) / 100,
      },
      signals: [
        {
          type: bias === 'bullish' ? 'buy' : bias === 'bearish' ? 'sell' : 'hold',
          indicator: 'Trend Analysis',
          message: `Price is ${bias === 'bullish' ? 'above' : bias === 'bearish' ? 'below' : 'near'} key moving averages, suggesting ${bias} momentum.`,
          strength: bias === 'neutral' ? 'weak' : 'moderate',
        },
        {
          type: 'warning',
          indicator: 'Volume',
          message: 'Volume has been declining recently, indicating potential loss of momentum.',
          strength: 'moderate',
        },
        {
          type: lastPrice > ema20Data[ema20Data.length - 1]?.value ? 'buy' : 'sell',
          indicator: 'EMA 20',
          message: `Price is ${lastPrice > ema20Data[ema20Data.length - 1]?.value ? 'above' : 'below'} the 20 EMA at $${formatPrice(ema20Data[ema20Data.length - 1]?.value)}.`,
          strength: 'moderate',
        },
        {
          type: ema20Data[ema20Data.length - 1]?.value > ema50Data[ema50Data.length - 1]?.value ? 'buy' : 'sell',
          indicator: 'EMA Cross',
          message: `EMA 20 is ${ema20Data[ema20Data.length - 1]?.value > ema50Data[ema50Data.length - 1]?.value ? 'above' : 'below'} EMA 50, indicating ${ema20Data[ema20Data.length - 1]?.value > ema50Data[ema50Data.length - 1]?.value ? 'bullish' : 'bearish'} trend.`,
          strength: 'strong',
        },
      ],
      recommendation: bias === 'bullish'
        ? `Consider long positions with stops below the immediate support at $${formatPrice(lastPrice * 0.97)}. Target the resistance zone at $${formatPrice(maxPrice)}. Risk-reward ratio appears favorable for continuation trades.`
        : bias === 'bearish'
        ? `Consider short positions or reducing exposure. Set stops above the immediate resistance at $${formatPrice(lastPrice * 1.03)}. Watch for support at $${formatPrice(minPrice)} for potential bounce plays.`
        : `Wait for a clear breakout from the current range before taking new positions. Consider range-bound strategies like selling at resistance and buying at support with tight stops.`,
    },
    metadata: {
      symbol: 'BTC/USDT',
      timeframe: '1H',
      exchange: 'Binance',
      analyzedAt: new Date().toISOString(),
      candleCount,
      priceRange: {
        high: Math.round(maxPrice * 100) / 100,
        low: Math.round(minPrice * 100) / 100,
      },
      currentPrice: Math.round(lastPrice * 100) / 100,
      previousClose: Math.round(candles[0].open * 100) / 100,
      change: Math.round((lastPrice - candles[0].open) * 100) / 100,
      changePercent: Math.round(((lastPrice - candles[0].open) / candles[0].open) * 10000) / 100,
    },
  };

  return result;
}

function calculateEMA(candles: any[], period: number) {
  const data: { time: number | string; value: number }[] = [];
  const multiplier = 2 / (period + 1);
  let ema = candles[0].close;

  for (let i = 0; i < candles.length; i++) {
    if (i < period - 1) {
      // Use SMA for initial period
      const sum = candles.slice(0, i + 1).reduce((a, b) => a + b.close, 0);
      ema = sum / (i + 1);
    } else {
      ema = (candles[i].close - ema) * multiplier + ema;
    }
    data.push({
      time: candles[i].time,
      value: Math.round(ema * 100) / 100,
    });
  }

  return data;
}

function calculateSMA(candles: any[], period: number) {
  const data: { time: number | string; value: number }[] = [];

  for (let i = 0; i < candles.length; i++) {
    if (i < period - 1) {
      continue;
    }
    const sum = candles.slice(i - period + 1, i + 1).reduce((a, b) => a + b.close, 0);
    data.push({
      time: candles[i].time,
      value: Math.round((sum / period) * 100) / 100,
    });
  }

  return data;
}

function formatPrice(price: number): string {
  return price.toLocaleString('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
}
