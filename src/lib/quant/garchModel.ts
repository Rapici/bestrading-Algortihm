import { Garch, GarchParams, studentTProbit } from 'garch';

export interface FittedGarch {
  params: GarchParams;
  returns: number[];
  varianceSeries: number[];
  /** z_t = ε_t / σ_t — the filtered innovations FHS resamples from. */
  standardizedResiduals: number[];
  converged: boolean;
}

/**
 * Fits a real GARCH(1,1) with Student-t innovations (Maximum Likelihood via
 * multi-start Nelder-Mead) using the `garch` npm package, and extracts the
 * standardized residuals that Filtered Historical Simulation resamples.
 */
export function fitGarch(closes: number[]): FittedGarch {
  const model = new Garch(closes);
  const { params, diagnostics } = model.fit();
  const returns = model.getReturns();
  const varianceSeries = model.getVarianceSeries(params);

  const standardizedResiduals = returns.map((r, i) => r / Math.sqrt(Math.max(varianceSeries[i], 1e-12)));

  return { params, returns, varianceSeries, standardizedResiduals, converged: diagnostics.converged };
}

export { studentTProbit };
