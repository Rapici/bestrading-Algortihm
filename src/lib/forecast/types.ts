export interface ForecastPoint {
  time: number;
  expected: number;
  lower80: number;
  upper80: number;
}

export type MarketRegime = 'low-vol' | 'high-vol';

export interface ForecastSummary {
  modelId: string;
  horizon: number;
  pathCount: number;
  probabilityOfGain: number; // 0-100
  range80: { low: number; high: number };
  valueAtRisk95: number; // expected % loss at 95% confidence, positive number
  expectedShortfall95: number; // expected % loss beyond VaR, positive number
  /** Current volatility regime, from the GARCH-filtered 2-state HMM. */
  regime: MarketRegime;
  /** Smoothed probability (0-100) that the current period is high-vol. */
  regimeProbability: number;
  /** VaR95 computed conditional on each regime's own simulated paths. */
  varByRegime: { lowVol: number; highVol: number };
  /** Expected Shortfall95 computed conditional on each regime. */
  expectedShortfallByRegime: { lowVol: number; highVol: number };
  /** Hill tail index (EVT shape parameter) fitted on simulated terminal losses. */
  tailIndex: number;
}

export interface ForecastResult {
  points: ForecastPoint[];
  summary: ForecastSummary;
}

export interface ForecastModel {
  id: string;
  /** closes: full historical close series, oldest first. lastTime/stepSeconds: to place forecast points on the time axis. */
  generate(closes: number[], lastTime: number, stepSeconds: number, horizon?: number): ForecastResult;
}
