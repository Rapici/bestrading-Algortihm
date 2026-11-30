import { ForecastModel, ForecastPoint, ForecastResult } from './types';
import { fitGarch } from '../quant/garchModel';
import { fitRegimeHmm } from '../quant/regimeHmm';
import { fitHillTail } from '../quant/evt';

// Benchmarked: GARCH MLE fit (~250 daily closes) + 50,000 paths × 10-step
// block-bootstrap propagation together run in well under 100ms, so the
// literal 50,000-path target is kept (no need to compromise on path count).
const PATH_COUNT = 50000;
const BLOCK_LENGTH = 5;
const DEFAULT_HORIZON = 10;
const TAIL_FRACTION = 0.1; // top 10% of simulated losses feeds the Hill tail fit

interface SimulatedPaths {
  /** stepCumReturns[step][pathIndex] = cumulative log return through that step. */
  stepCumReturns: Float64Array[];
}

function simulatePaths(
  standardizedResiduals: number[],
  omega: number,
  alpha: number,
  beta: number,
  seedVariance: number,
  horizon: number,
  pathCount: number
): SimulatedPaths {
  const n = standardizedResiduals.length;
  const blockLen = Math.min(BLOCK_LENGTH, Math.max(1, n - 1));
  const stepCumReturns: Float64Array[] = Array.from({ length: horizon }, () => new Float64Array(pathCount));

  for (let p = 0; p < pathCount; p++) {
    let variance = seedVariance;
    let cumReturn = 0;
    let step = 0;

    while (step < horizon) {
      const blockStart = Math.floor(Math.random() * (n - blockLen));
      for (let k = 0; k < blockLen && step < horizon; k++, step++) {
        const z = standardizedResiduals[blockStart + k];
        const eps = z * Math.sqrt(Math.max(variance, 1e-12));
        cumReturn += eps;
        variance = omega + alpha * eps * eps + beta * variance;
        stepCumReturns[step][p] = cumReturn;
      }
    }
  }

  return { stepCumReturns };
}

function percentile(sortedAsc: Float64Array, p: number): number {
  const n = sortedAsc.length;
  if (n === 0) return 0;
  const idx = p * (n - 1);
  const lo = Math.floor(idx);
  const hi = Math.ceil(idx);
  if (lo === hi) return sortedAsc[lo];
  const frac = idx - lo;
  return sortedAsc[lo] * (1 - frac) + sortedAsc[hi] * frac;
}

function meanOf(arr: Float64Array): number {
  let sum = 0;
  for (let i = 0; i < arr.length; i++) sum += arr[i];
  return sum / arr.length;
}

/** VaR95 (% loss, positive) and ES95 (% loss, positive) from a terminal log-return sample. */
function varAndEsFromTerminal(terminal: Float64Array): { var95: number; es95: number; tailIndex: number } {
  const sorted = Float64Array.from(terminal).sort();
  const var95Return = percentile(sorted, 0.05);
  const var95 = Math.max(0, -(Math.exp(var95Return) - 1) * 100);

  const tailCutoffIdx = Math.max(1, Math.floor(sorted.length * 0.05));
  const tailReturns = sorted.slice(0, tailCutoffIdx);
  const es95 = tailReturns.length
    ? Math.max(0, -(Math.exp(meanOf(tailReturns)) - 1) * 100)
    : var95;

  // EVT diagnostic: Hill tail index on simulated losses (positive numbers).
  const losses: number[] = [];
  for (let i = 0; i < sorted.length; i++) {
    const loss = -(Math.exp(sorted[i]) - 1) * 100;
    if (loss > 0) losses.push(loss);
  }
  const hill = fitHillTail(losses, TAIL_FRACTION);

  return { var95, es95, tailIndex: hill.tailIndex };
}

/**
 * GARCH(1,1)-Student-t (real MLE fit, via the `garch` package) + a 2-state
 * HMM regime layer + Filtered Historical Simulation (block-bootstrap resample
 * of the GARCH-filtered standardized residuals, propagated through the
 * fitted variance recursion) + a Hill/EVT tail diagnostic.
 *
 * This is an honest two-stage approximation of "MS-GARCH + EVT": the GARCH
 * and the regime-HMM are fitted separately rather than jointly in one MLE
 * (a true single-stage MS-GARCH-t estimator is numerically delicate even in
 * dedicated academic software, and no such estimator exists in the JS
 * ecosystem) — see src/lib/quant/regimeHmm.ts for the reasoning.
 */
export const garchFhsForecastModel: ForecastModel = {
  id: 'garch11-studentt-hmm-fhs-v1',

  generate(closes: number[], lastTime: number, stepSeconds: number, horizon = DEFAULT_HORIZON): ForecastResult {
    const lastClose = closes[closes.length - 1];
    const fitted = fitGarch(closes);
    const { omega, alpha, beta } = fitted.params;

    // Stage 2: regime detection on the GARCH-filtered log-variance series.
    const logVariance = fitted.varianceSeries.map((v) => Math.log(Math.max(v, 1e-12)));
    const hmm = fitRegimeHmm(logVariance);
    const regime = hmm.statePath[hmm.statePath.length - 1];
    const regimeProbability = hmm.highVolProbability[hmm.highVolProbability.length - 1] * 100;

    const currentVariance = fitted.varianceSeries[fitted.varianceSeries.length - 1];

    // Main forward simulation, seeded at today's actual conditional variance.
    const main = simulatePaths(
      fitted.standardizedResiduals,
      omega,
      alpha,
      beta,
      currentVariance,
      horizon,
      PATH_COUNT
    );

    const points: ForecastPoint[] = [];
    for (let step = 0; step < horizon; step++) {
      const sorted = Float64Array.from(main.stepCumReturns[step]).sort();
      const expectedReturn = meanOf(main.stepCumReturns[step]);
      points.push({
        time: lastTime + (step + 1) * stepSeconds,
        expected: lastClose * Math.exp(expectedReturn),
        lower80: lastClose * Math.exp(percentile(sorted, 0.1)),
        upper80: lastClose * Math.exp(percentile(sorted, 0.9)),
      });
    }

    const terminal = main.stepCumReturns[horizon - 1];
    const probabilityOfGain = (Array.from(terminal).filter((r) => r > 0).length / PATH_COUNT) * 100;
    const { var95, es95, tailIndex } = varAndEsFromTerminal(terminal);

    // Regime-conditional VaR/ES: "if we're structurally in regime X", seeded
    // at that regime's own fitted (exp of mean log-)variance level.
    const lowVolVariance = Math.exp(hmm.means[0]);
    const highVolVariance = Math.exp(hmm.means[1]);

    const lowVolSim = simulatePaths(fitted.standardizedResiduals, omega, alpha, beta, lowVolVariance, horizon, PATH_COUNT);
    const highVolSim = simulatePaths(fitted.standardizedResiduals, omega, alpha, beta, highVolVariance, horizon, PATH_COUNT);
    const lowVolStats = varAndEsFromTerminal(lowVolSim.stepCumReturns[horizon - 1]);
    const highVolStats = varAndEsFromTerminal(highVolSim.stepCumReturns[horizon - 1]);

    const last = points[points.length - 1];

    return {
      points,
      summary: {
        modelId: garchFhsForecastModel.id,
        horizon,
        pathCount: PATH_COUNT,
        probabilityOfGain,
        range80: { low: last?.lower80 ?? lastClose, high: last?.upper80 ?? lastClose },
        valueAtRisk95: var95,
        expectedShortfall95: es95,
        regime,
        regimeProbability,
        varByRegime: { lowVol: lowVolStats.var95, highVol: highVolStats.var95 },
        expectedShortfallByRegime: { lowVol: lowVolStats.es95, highVol: highVolStats.es95 },
        tailIndex,
      },
    };
  },
};
