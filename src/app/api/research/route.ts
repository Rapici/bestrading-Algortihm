import { NextRequest, NextResponse } from 'next/server';
import { mean, stdDev } from '@/lib/stats';

const TRADING_DAYS_PER_YEAR = 252;

// Fixed list of disclosure keys rendered under messages.research.* on the
// frontend, so they stay translated instead of being hardcoded prose here.
const WEAKNESS_KEYS = [
  'weaknessSimplifiedStrategy',
  'weaknessTransactionCosts',
  'weaknessGaussianTail',
  'weaknessLimitedHistory',
  'weaknessNoRegimeChange',
];

export async function GET(request: NextRequest) {
  const symbol = request.nextUrl.searchParams.get('symbol');

  if (!symbol) {
    return NextResponse.json({ error: 'Symbol is required' }, { status: 400 });
  }

  try {
    const url = `https://query1.finance.yahoo.com/v8/finance/chart/${encodeURIComponent(symbol)}?interval=1d&range=1y`;
    const response = await fetch(url, {
      headers: { 'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36' },
      next: { revalidate: 300 },
    });

    if (!response.ok) {
      throw new Error(`Yahoo Finance API error: ${response.status}`);
    }

    const data = await response.json();
    if (data.chart.error) {
      throw new Error(data.chart.error.description);
    }

    const result = data.chart.result[0];
    const timestamps: number[] = result.timestamp || [];
    const closesRaw: (number | null)[] = result.indicators.quote[0].close || [];

    const times: number[] = [];
    const closes: number[] = [];
    for (let i = 0; i < timestamps.length; i++) {
      if (closesRaw[i] !== null && closesRaw[i] !== undefined) {
        times.push(timestamps[i]);
        closes.push(closesRaw[i] as number);
      }
    }

    if (closes.length < 60) {
      throw new Error('Not enough historical data for a backtest');
    }

    const report = backtestEmaStrategy(times, closes);

    return NextResponse.json({ symbol, ...report, weaknessKeys: WEAKNESS_KEYS });
  } catch (error: any) {
    return NextResponse.json({ error: error.message || 'Failed to build research report' }, { status: 500 });
  }
}

function calculateEMA(data: number[], period: number): number[] {
  const result: number[] = new Array(data.length).fill(NaN);
  if (data.length < period) return result;

  const k = 2 / (period + 1);
  let ema = data.slice(0, period).reduce((a, b) => a + b, 0) / period;
  result[period - 1] = ema;

  for (let i = period; i < data.length; i++) {
    ema = data[i] * k + ema * (1 - k);
    result[i] = ema;
  }
  return result;
}

/**
 * Toy long/flat backtest: long whenever EMA20 > EMA50, flat otherwise.
 * Position is lagged by one day to avoid lookahead bias. Illustrative only —
 * see the `weaknessKeys` disclosures returned above.
 */
function backtestEmaStrategy(times: number[], closes: number[]) {
  const ema20 = calculateEMA(closes, 20);
  const ema50 = calculateEMA(closes, 50);

  const equityCurve: { time: number; value: number }[] = [];
  const drawdown: { time: number; value: number }[] = [];
  const strategyReturns: number[] = [];

  let equity = 1;
  let peak = 1;

  for (let i = 1; i < closes.length; i++) {
    const marketReturn = closes[i] / closes[i - 1] - 1;
    const previousPosition = !isNaN(ema20[i - 1]) && !isNaN(ema50[i - 1]) && ema20[i - 1] > ema50[i - 1] ? 1 : 0;
    const strategyReturn = previousPosition * marketReturn;

    equity *= 1 + strategyReturn;
    peak = Math.max(peak, equity);
    strategyReturns.push(strategyReturn);

    equityCurve.push({ time: times[i], value: equity });
    drawdown.push({ time: times[i], value: (equity / peak - 1) * 100 });
  }

  const maxDrawdownPercent = Math.min(0, ...drawdown.map((d) => d.value));
  const dailyMean = mean(strategyReturns);
  const dailyStd = stdDev(strategyReturns);
  const sharpeRatio = dailyStd > 0 ? (dailyMean / dailyStd) * Math.sqrt(TRADING_DAYS_PER_YEAR) : 0;

  return { equityCurve, drawdown, maxDrawdownPercent, sharpeRatio };
}
