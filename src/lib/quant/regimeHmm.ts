// 2-state Gaussian Hidden Markov Model, fitted via Baum-Welch (EM) on the
// log conditional-variance series from a GARCH fit. This is a legitimate,
// well-understood algorithm for probabilistic regime detection — NOT a joint
// single-stage MS-GARCH MLE (that is numerically delicate even in dedicated
// academic software, and no such estimator exists in the JS ecosystem). It
// is run as a second stage on top of the GARCH fit, which is an honest and
// common two-stage approximation of the same idea.

export type RegimeState = 'low-vol' | 'high-vol';

export interface HmmResult {
  // Per-timestep smoothed posterior P(state=high-vol | all observations).
  highVolProbability: number[];
  // Viterbi-decoded most likely state path.
  statePath: RegimeState[];
  // Fitted emission parameters per state (on the log-variance scale).
  means: [number, number]; // [lowVol, highVol]
  variances: [number, number];
  transitionMatrix: [[number, number], [number, number]]; // [from][to]
  logLikelihood: number;
  converged: boolean;
  iterations: number;
}

const MAX_ITER = 100;
const TOLERANCE = 1e-5;

function gaussianPdf(x: number, mean: number, variance: number): number {
  const v = Math.max(variance, 1e-10);
  return Math.exp(-((x - mean) ** 2) / (2 * v)) / Math.sqrt(2 * Math.PI * v);
}

/**
 * Fits a 2-state Gaussian HMM to `observations` (typically log conditional
 * variance) via Baum-Welch. Uses scaled forward-backward for numerical
 * stability (renormalizing at each step rather than working in log-space —
 * sufficient for the short series this app deals with).
 */
export function fitRegimeHmm(observations: number[]): HmmResult {
  const T = observations.length;
  if (T < 20) {
    // Too little data to fit meaningfully; report a single flat "low-vol" regime.
    return {
      highVolProbability: observations.map(() => 0),
      statePath: observations.map(() => 'low-vol'),
      means: [mean(observations), mean(observations)],
      variances: [1, 1],
      transitionMatrix: [[1, 0], [0, 1]],
      logLikelihood: 0,
      converged: false,
      iterations: 0,
    };
  }

  // Initialization: split the sorted series in half to seed two distinct states.
  const sorted = [...observations].sort((a, b) => a - b);
  let means: [number, number] = [mean(sorted.slice(0, Math.floor(T / 2))), mean(sorted.slice(Math.floor(T / 2)))];
  const overallVar = variance(observations, mean(observations));
  let variances: [number, number] = [overallVar, overallVar];
  // Sticky transition prior: volatility regimes persist.
  let A: [[number, number], [number, number]] = [
    [0.95, 0.05],
    [0.05, 0.95],
  ];
  let pi: [number, number] = [0.5, 0.5];

  let prevLogLik = -Infinity;
  let converged = false;
  let iterations = 0;

  let gamma: number[][] = [];

  for (let iter = 0; iter < MAX_ITER; iter++) {
    iterations = iter + 1;

    // Emission likelihoods B[t][state]
    const B: number[][] = observations.map((x) => [
      gaussianPdf(x, means[0], variances[0]),
      gaussianPdf(x, means[1], variances[1]),
    ]);

    // Forward pass with per-step scaling (c[t] = sum of unnormalized alpha)
    const alpha: number[][] = Array.from({ length: T }, () => [0, 0]);
    const c: number[] = new Array(T).fill(0);

    alpha[0] = [pi[0] * B[0][0], pi[1] * B[0][1]];
    c[0] = alpha[0][0] + alpha[0][1] || 1e-300;
    alpha[0] = [alpha[0][0] / c[0], alpha[0][1] / c[0]];

    for (let t = 1; t < T; t++) {
      for (let j = 0; j < 2; j++) {
        alpha[t][j] = (alpha[t - 1][0] * A[0][j] + alpha[t - 1][1] * A[1][j]) * B[t][j];
      }
      c[t] = alpha[t][0] + alpha[t][1] || 1e-300;
      alpha[t] = [alpha[t][0] / c[t], alpha[t][1] / c[t]];
    }

    // Backward pass, scaled by the same c[t]
    const beta: number[][] = Array.from({ length: T }, () => [1, 1]);
    for (let t = T - 2; t >= 0; t--) {
      for (let i = 0; i < 2; i++) {
        beta[t][i] =
          (A[i][0] * B[t + 1][0] * beta[t + 1][0] + A[i][1] * B[t + 1][1] * beta[t + 1][1]) / c[t + 1];
      }
    }

    // Posteriors
    gamma = alpha.map((a, t) => {
      const unnorm = [a[0] * beta[t][0], a[1] * beta[t][1]];
      const sum = unnorm[0] + unnorm[1] || 1e-300;
      return [unnorm[0] / sum, unnorm[1] / sum];
    });

    const xiSum: [[number, number], [number, number]] = [
      [0, 0],
      [0, 0],
    ];
    for (let t = 0; t < T - 1; t++) {
      for (let i = 0; i < 2; i++) {
        for (let j = 0; j < 2; j++) {
          xiSum[i][j] += (alpha[t][i] * A[i][j] * B[t + 1][j] * beta[t + 1][j]) / c[t + 1];
        }
      }
    }

    // M-step
    const newPi: [number, number] = [gamma[0][0], gamma[0][1]];
    const newA: [[number, number], [number, number]] = [[0, 0], [0, 0]];
    for (let i = 0; i < 2; i++) {
      const denom = xiSum[i][0] + xiSum[i][1] || 1e-300;
      newA[i][0] = xiSum[i][0] / denom;
      newA[i][1] = xiSum[i][1] / denom;
    }

    const newMeans: [number, number] = [0, 0];
    const newVariances: [number, number] = [0, 0];
    for (let k = 0; k < 2; k++) {
      let wSum = 0;
      let wxSum = 0;
      for (let t = 0; t < T; t++) {
        wSum += gamma[t][k];
        wxSum += gamma[t][k] * observations[t];
      }
      newMeans[k] = wSum > 1e-10 ? wxSum / wSum : means[k];

      let wvSum = 0;
      for (let t = 0; t < T; t++) {
        wvSum += gamma[t][k] * (observations[t] - newMeans[k]) ** 2;
      }
      newVariances[k] = wSum > 1e-10 ? Math.max(wvSum / wSum, 1e-6) : variances[k];
    }

    means = newMeans;
    variances = newVariances;
    A = newA;
    pi = newPi;

    // Ensure state 0 = low-vol, state 1 = high-vol (avoid label switching).
    if (means[0] > means[1]) {
      means = [means[1], means[0]];
      variances = [variances[1], variances[0]];
      pi = [pi[1], pi[0]];
      A = [
        [A[1][1], A[1][0]],
        [A[0][1], A[0][0]],
      ];
    }

    const logLik = c.reduce((sum, ct) => sum + Math.log(Math.max(ct, 1e-300)), 0);
    if (Math.abs(logLik - prevLogLik) < TOLERANCE) {
      converged = true;
      prevLogLik = logLik;
      break;
    }
    prevLogLik = logLik;
  }

  // Viterbi decoding for the most likely state path (uses the final fitted params).
  const statePath = viterbi(observations, means, variances, A, pi);

  return {
    highVolProbability: gamma.map((g) => g[1]),
    statePath,
    means,
    variances,
    transitionMatrix: A,
    logLikelihood: prevLogLik,
    converged,
    iterations,
  };
}

function viterbi(
  observations: number[],
  means: [number, number],
  variances: [number, number],
  A: [[number, number], [number, number]],
  pi: [number, number]
): RegimeState[] {
  const T = observations.length;
  const delta: number[][] = Array.from({ length: T }, () => [0, 0]);
  const psi: number[][] = Array.from({ length: T }, () => [0, 0]);

  const logB = (t: number, k: number) =>
    Math.log(Math.max(gaussianPdf(observations[t], means[k], variances[k]), 1e-300));

  delta[0] = [Math.log(Math.max(pi[0], 1e-300)) + logB(0, 0), Math.log(Math.max(pi[1], 1e-300)) + logB(0, 1)];

  for (let t = 1; t < T; t++) {
    for (let j = 0; j < 2; j++) {
      const fromLow = delta[t - 1][0] + Math.log(Math.max(A[0][j], 1e-300));
      const fromHigh = delta[t - 1][1] + Math.log(Math.max(A[1][j], 1e-300));
      if (fromLow >= fromHigh) {
        delta[t][j] = fromLow + logB(t, j);
        psi[t][j] = 0;
      } else {
        delta[t][j] = fromHigh + logB(t, j);
        psi[t][j] = 1;
      }
    }
  }

  const path: number[] = new Array(T);
  path[T - 1] = delta[T - 1][0] >= delta[T - 1][1] ? 0 : 1;
  for (let t = T - 2; t >= 0; t--) {
    path[t] = psi[t + 1][path[t + 1]];
  }

  return path.map((s) => (s === 0 ? 'low-vol' : 'high-vol'));
}

function mean(values: number[]): number {
  return values.length ? values.reduce((a, b) => a + b, 0) / values.length : 0;
}

function variance(values: number[], m: number): number {
  return values.length ? values.reduce((sum, v) => sum + (v - m) ** 2, 0) / values.length : 1;
}
