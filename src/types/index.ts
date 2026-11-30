// Types for technical analysis data

export interface CandleData {
  time: number | string;
  open: number;
  high: number;
  low: number;
  close: number;
  volume?: number;
}

export interface PriceLevel {
  price: number;
  type: 'support' | 'resistance';
  strength: 'weak' | 'moderate' | 'strong';
  touches: number;
}

export interface TrendLine {
  id: string;
  startTime: number;
  startPrice: number;
  endTime: number;
  endPrice: number;
  type: 'support' | 'resistance' | 'channel';
  color: string;
}

export interface MovingAverage {
  type: 'SMA' | 'EMA';
  period: number;
  data: { time: number | string; value: number }[];
  color: string;
  visible: boolean;
}

export interface Pattern {
  id: string;
  name: string;
  type: 'channel' | 'triangle' | 'wedge' | 'head-shoulders' | 'double-top' | 'double-bottom' | 'flag' | 'pennant' | 'range' | 'breakout';
  startTime: number;
  endTime: number;
  coordinates: { time: number; price: number }[];
  confidence: number;
  description: string;
  bullishBearish: 'bullish' | 'bearish' | 'neutral';
}

export interface RSIData {
  time: number | string;
  value: number;
}

export interface MACDData {
  time: number | string;
  macd: number;
  signal: number;
  histogram: number;
}

export interface VolumeData {
  time: number | string;
  value: number;
  color: string;
}

export interface AnalysisResult {
  candles: CandleData[];
  priceLevels: PriceLevel[];
  trendLines: TrendLine[];
  movingAverages: MovingAverage[];
  patterns: Pattern[];
  rsi?: RSIData[];
  macd?: MACDData[];
  volume?: VolumeData[];
  summary: AnalysisSummary;
  metadata: ChartMetadata;
  forecast?: import('../lib/forecast/types').ForecastResult;
  tradingSignal?: import('../lib/risk/tradingSignal').TradingSignal;
}

export interface AnalysisSummary {
  bias: 'bullish' | 'bearish' | 'neutral';
  confidence: number;
  shortTermOutlook: string;
  keyLevels: {
    immediateSupport: number;
    immediateResistance: number;
    majorSupport: number;
    majorResistance: number;
  };
  signals: Signal[];
  recommendation: string;
}

export interface Signal {
  type: 'buy' | 'sell' | 'hold' | 'warning';
  indicator: string;
  message: string;
  strength: 'weak' | 'moderate' | 'strong';
}

export interface ChartMetadata {
  symbol: string;
  timeframe: string;
  exchange?: string;
  analyzedAt: string;
  candleCount: number;
  priceRange: {
    high: number;
    low: number;
  };
  currentPrice: number;
  previousClose: number;
  change: number;
  changePercent: number;
  currency?: string;
}

export interface IndicatorVisibility {
  supportResistance: boolean;
  trendLines: boolean;
  ema20: boolean;
  ema50: boolean;
  sma200: boolean;
  patterns: boolean;
  rsi: boolean;
  macd: boolean;
  volume: boolean;
}

export interface UploadState {
  status: 'idle' | 'uploading' | 'analyzing' | 'complete' | 'error';
  progress: number;
  error?: string;
}

export interface ChartSettings {
  showGrid: boolean;
  showCrosshair: boolean;
  showPriceScale: boolean;
  showTimeScale: boolean;
  candleUpColor: string;
  candleDownColor: string;
}
