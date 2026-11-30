// Extreme Value Theory (EVT) tail modeling via the Hill (1975) estimator —
// a simple, robust, widely-used alternative to full GPD maximum-likelihood
// fitting for the tail index. Standard GPD MLE needs its own numerical
// optimizer and is sensitive to threshold choice; the Hill estimator is the
// textbook EVT tool for exactly this job (extrapolating VaR/ES beyond what
// the empirical sample directly supports) and is what we use here.

export interface EvtTailFit {
  /** The k-th largest loss used as the Hill threshold (Y_(n-k) in the usual notation). */
  threshold: number;
  /** Hill estimator of the tail index (shape parameter ξ). Larger = fatter tail. */
  tailIndex: number;
  exceedanceCount: number;
  sampleSize: number;
}

/**
 * Fits the Hill tail index to the upper tail of `losses` (positive numbers —
 * pass -returns to model the loss/left tail of a return series).
 * `tailFraction` controls how many of the largest losses are used (the
 * classic Hill bias/variance trade-off — smaller k is less biased but
 * noisier; 10% is a common default for a few hundred observations).
 */
export function fitHillTail(losses: number[], tailFraction = 0.1): EvtTailFit {
  const positive = losses.filter((v) => v > 0);
  const sorted = [...positive].sort((a, b) => a - b); // ascending
  const n = sorted.length;
  const k = Math.max(5, Math.min(n - 1, Math.floor(n * tailFraction)));

  if (n < 20 || k < 5) {
    // Not enough tail observations for a meaningful Hill fit.
    const fallbackThreshold = sorted[Math.max(0, n - 1)] ?? 0;
    return { threshold: fallbackThreshold, tailIndex: 0.3, exceedanceCount: 0, sampleSize: n };
  }

  // k largest losses, ascending; orderStats[0] is the threshold Y_(n-k).
  const orderStats = sorted.slice(n - k);
  const threshold = Math.max(orderStats[0], 1e-10);

  let sumLog = 0;
  for (let i = 1; i < orderStats.length; i++) {
    sumLog += Math.log(Math.max(orderStats[i], 1e-10) / threshold);
  }
  const tailIndex = orderStats.length > 1 ? sumLog / (orderStats.length - 1) : 0.3;

  return { threshold, tailIndex: Math.max(0.05, tailIndex), exceedanceCount: k, sampleSize: n };
}

/**
 * Weissman (1978) extrapolated tail quantile: the loss level exceeded with
 * probability `exceedanceProbability` (e.g. 0.05 for a 95% VaR, 0.01 for 99%).
 * Lets the tail index extrapolate beyond what the sample directly observes —
 * the whole point of EVT over a plain empirical quantile.
 */
export function hillTailQuantile(fit: EvtTailFit, exceedanceProbability: number): number {
  if (fit.exceedanceCount === 0) return fit.threshold;
  const p = Math.max(1e-6, exceedanceProbability);
  return fit.threshold * Math.pow(fit.exceedanceCount / (fit.sampleSize * p), fit.tailIndex);
}

/**
 * Closed-form Expected Shortfall for a Pareto-type tail with index ξ < 1:
 * ES_p = VaR_p / (1 - ξ). For ξ ≥ 1 the theoretical mean is infinite; we fall
 * back to a fixed multiplier rather than returning Infinity.
 */
export function hillExpectedShortfall(varQuantile: number, tailIndex: number): number {
  if (tailIndex >= 0.99) return varQuantile * 1.5;
  return varQuantile / (1 - tailIndex);
}
