import { logReturns, stdDev } from '../stats';

export interface PositionSizing {
  method: 'half-kelly';
  winProbability: number; // 0-100, from the strategy's own historical edge
  payoffRatio: number; // avg win / avg loss
  rawKellyFraction: number; // half-Kelly %, before the reduction ladder
  reductionApplied: boolean;
  reductionReason: 'consecutive-losses' | 'drawdown' | null;
}

export interface StopEngineBreakdown {
  atrStop: number | null;
  trailingStop: number | null;
  structureStop: number | null;
  /** The tightest (closest to price) of the three above — what's actually applied. */
  appliedStop: number | null;
  timeStopPeriods: number;
}

export interface TradingSignal {
  action: 'BUY' | 'SELL' | 'HOLD';
  confidence: number;
  atr: number;
  positionSizePercent: number;
  stopLoss: number | null;
  takeProfit: number | null;
  riskRewardRatio: number | null;
  positionSizing: PositionSizing;
  stopEngine: StopEngineBreakdown;
}

interface CandleLike {
  high: number;
  low: number;
  close: number;
  open: number;
}

interface PriceLevelLike {
  price: number;
  type: 'support' | 'resistance';
}

const ATR_PERIOD = 14;
const ATR_STOP_MULTIPLIER = 2;
const REWARD_RISK_MULTIPLIER = 2; // take-profit distance = 2x stop-loss distance
const TRADING_DAYS_PER_YEAR = 252;
const CONSECUTIVE_LOSS_THRESHOLD = 3;
const DRAWDOWN_THRESHOLD_PERCENT = 5;
const REDUCTION_FACTOR = 0.5;
const TIME_STOP_PERIODS = 10;

/** Average True Range over the last `period` candles (simple average of True Range). */
export function calculateATR(candles: CandleLike[], period: number = ATR_PERIOD): number {
  if (candles.length < 2) return 0;

  const trueRanges: number[] = [];
  for (let i = 1; i < candles.length; i++) {
    const { high, low } = candles[i];
    const prevClose = candles[i - 1].close;
    trueRanges.push(Math.max(high - low, Math.abs(high - prevClose), Math.abs(low - prevClose)));
  }

  const recent = trueRanges.slice(-period);
  return recent.length > 0 ? recent.reduce((a, b) => a + b, 0) / recent.length : 0;
}

function calculateEMA(data: number[], period: number): number[] {
  const result: number[] = [];
  if (data.length < period) return result;
  const k = 2 / (period + 1);
  let ema = data.slice(0, period).reduce((a, b) => a + b, 0) / period;
  result.push(ema);
  for (let i = period; i < data.length; i++) {
    ema = data[i] * k + ema * (1 - k);
    result.push(ema);
  }
  return result;
}

/**
 * Derives the strategy's own historical edge (win probability + payoff
 * ratio) from an EMA20>EMA50 long/flat rule applied to its own candle
 * history — the same rule /api/research backtests — so Half-Kelly sizing is
 * grounded in a real (if simplified) track record rather than a fixed
 * volatility target. Also tracks the trailing consecutive-loss count and
 * current drawdown of that same equity curve for the reduction ladder.
 */
function computeStrategyEdge(candles: CandleLike[]): {
  winProbability: number;
  payoffRatio: number;
  consecutiveLosses: number;
  drawdownPercent: number;
} {
  const closes = candles.map((c) => c.close);
  const ema20 = calculateEMA(closes, 20);
  const ema50 = calculateEMA(closes, 50);
  const offset20 = closes.length - ema20.length;
  const offset50 = closes.length - ema50.length;

  const positionReturns: number[] = [];
  let equity = 1;
  let peak = 1;
  let drawdownPercent = 0;
  let consecutiveLosses = 0;

  for (let i = 1; i < closes.length; i++) {
    const idx20 = i - 1 - offset20;
    const idx50 = i - 1 - offset50;
    const inPosition = idx20 >= 0 && idx50 >= 0 && ema20[idx20] > ema50[idx50];
    if (!inPosition) continue;

    const dayReturn = closes[i] / closes[i - 1] - 1;
    positionReturns.push(dayReturn);

    equity *= 1 + dayReturn;
    peak = Math.max(peak, equity);
    drawdownPercent = (equity / peak - 1) * 100;

    consecutiveLosses = dayReturn < 0 ? consecutiveLosses + 1 : 0;
  }

  const wins = positionReturns.filter((r) => r > 0);
  const losses = positionReturns.filter((r) => r < 0);

  const winProbability = positionReturns.length > 0 ? (wins.length / positionReturns.length) * 100 : 50;
  const avgWin = wins.length > 0 ? wins.reduce((a, b) => a + b, 0) / wins.length : 0.01;
  const avgLoss = losses.length > 0 ? Math.abs(losses.reduce((a, b) => a + b, 0) / losses.length) : 0.01;
  const payoffRatio = avgLoss > 0 ? avgWin / avgLoss : 1;

  return { winProbability, payoffRatio, consecutiveLosses, drawdownPercent };
}

/**
 * Half-Kelly position size (%), with a reduction ladder that halves it again
 * after 3+ consecutive losing periods or a drawdown beyond 5% in the
 * strategy's own recent track record.
 */
function calculateHalfKellyPositionSize(candles: CandleLike[]): PositionSizing {
  const { winProbability, payoffRatio, consecutiveLosses, drawdownPercent } = computeStrategyEdge(candles);
  const p = winProbability / 100;
  const R = Math.max(payoffRatio, 0.01);

  // Full Kelly: f* = p - (1-p)/R. Negative edge -> no position.
  const fullKelly = Math.max(0, p - (1 - p) / R);
  const halfKelly = (fullKelly / 2) * 100;

  const shouldReduce = consecutiveLosses >= CONSECUTIVE_LOSS_THRESHOLD || drawdownPercent <= -DRAWDOWN_THRESHOLD_PERCENT;
  const reductionReason: PositionSizing['reductionReason'] = shouldReduce
    ? consecutiveLosses >= CONSECUTIVE_LOSS_THRESHOLD
      ? 'consecutive-losses'
      : 'drawdown'
    : null;

  const sized = Math.min(100, shouldReduce ? halfKelly * REDUCTION_FACTOR : halfKelly);

  return {
    method: 'half-kelly',
    winProbability,
    payoffRatio,
    rawKellyFraction: halfKelly,
    reductionApplied: shouldReduce,
    reductionReason,
  };
}

/**
 * Multiple candidate stops — initial (ATR), trailing (EMA20), and structure
 * (nearest support/resistance) — with the tightest (closest to price) one
 * actually applied, plus a time-based stop expressed in periods rather than
 * a price level.
 */
function buildStopEngine(
  action: 'BUY' | 'SELL',
  currentPrice: number,
  atr: number,
  candles: CandleLike[],
  priceLevels: PriceLevelLike[]
): StopEngineBreakdown {
  const closes = candles.map((c) => c.close);
  const ema20Series = calculateEMA(closes, 20);
  const ema20 = ema20Series.length > 0 ? ema20Series[ema20Series.length - 1] : null;

  const direction = action === 'BUY' ? -1 : 1; // stop sits below price for BUY, above for SELL
  const atrStop = currentPrice + direction * ATR_STOP_MULTIPLIER * atr;

  let trailingStop: number | null = null;
  if (ema20 !== null) {
    if (action === 'BUY' && ema20 < currentPrice) trailingStop = ema20;
    if (action === 'SELL' && ema20 > currentPrice) trailingStop = ema20;
  }

  let structureStop: number | null = null;
  if (action === 'BUY') {
    const supportsBelow = priceLevels.filter((l) => l.type === 'support' && l.price < currentPrice);
    if (supportsBelow.length > 0) structureStop = Math.max(...supportsBelow.map((l) => l.price));
  } else {
    const resistancesAbove = priceLevels.filter((l) => l.type === 'resistance' && l.price > currentPrice);
    if (resistancesAbove.length > 0) structureStop = Math.min(...resistancesAbove.map((l) => l.price));
  }

  // "Nearest" = tightest risk: highest stop below price for BUY, lowest above for SELL.
  const candidates = [atrStop, trailingStop, structureStop].filter((v): v is number => v !== null);
  const appliedStop = candidates.length
    ? action === 'BUY'
      ? Math.max(...candidates)
      : Math.min(...candidates)
    : null;

  return { atrStop, trailingStop, structureStop, appliedStop, timeStopPeriods: TIME_STOP_PERIODS };
}

/**
 * Derives a BUY/SELL/HOLD signal from the technical bias already computed by
 * generateSummary() (itself based on EMA/RSI/MACD/SMA200), sizes the position
 * via Half-Kelly with a loss/drawdown reduction ladder, and sets a stop via a
 * multi-method stop engine (ATR / trailing EMA / market structure).
 */
export function deriveTradingSignal(
  bias: 'bullish' | 'bearish' | 'neutral',
  confidence: number,
  currentPrice: number,
  candles: CandleLike[],
  priceLevels: PriceLevelLike[]
): TradingSignal {
  const CONFIDENCE_THRESHOLD = 60;

  let action: 'BUY' | 'SELL' | 'HOLD' = 'HOLD';
  if (bias === 'bullish' && confidence >= CONFIDENCE_THRESHOLD) action = 'BUY';
  else if (bias === 'bearish' && confidence >= CONFIDENCE_THRESHOLD) action = 'SELL';

  const atr = calculateATR(candles);
  const positionSizing = calculateHalfKellyPositionSize(candles);
  const positionSizePercent = action === 'HOLD' ? 0 : positionSizing.rawKellyFraction * (positionSizing.reductionApplied ? REDUCTION_FACTOR : 1);

  let stopLoss: number | null = null;
  let takeProfit: number | null = null;
  let riskRewardRatio: number | null = null;
  let stopEngine: StopEngineBreakdown = {
    atrStop: null,
    trailingStop: null,
    structureStop: null,
    appliedStop: null,
    timeStopPeriods: TIME_STOP_PERIODS,
  };

  if (action === 'BUY' || action === 'SELL') {
    stopEngine = buildStopEngine(action, currentPrice, atr, candles, priceLevels);
    stopLoss = stopEngine.appliedStop;

    if (stopLoss !== null) {
      const riskDistance = Math.abs(currentPrice - stopLoss);
      takeProfit = action === 'BUY' ? currentPrice + REWARD_RISK_MULTIPLIER * riskDistance : currentPrice - REWARD_RISK_MULTIPLIER * riskDistance;
      riskRewardRatio = REWARD_RISK_MULTIPLIER;
    }
  }

  return {
    action,
    confidence,
    atr,
    positionSizePercent,
    stopLoss,
    takeProfit,
    riskRewardRatio,
    positionSizing,
    stopEngine,
  };
}
