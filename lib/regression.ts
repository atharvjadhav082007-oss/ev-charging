/**
 * Pure Ordinary Least Squares (OLS) linear regression for calibrating EV charging
 * cost coefficients (cost = beta0 + beta1 * kWh) from the user's completed sessions.
 */
import type { Booking } from '../data/dummyData';

export interface CostRegressionModel {
  beta0Cost: number;
  beta1Cost: number;
  isCalibrated: boolean;
  sampleCount: number;
}

const DEFAULT_COST_MODEL: CostRegressionModel = {
  beta0Cost: 20,
  beta1Cost: 15,
  isCalibrated: false,
  sampleCount: 0,
};

/**
 * Fits OLS linear regression (y = beta0 + beta1 * x) on completed sessions
 * when at least 3 valid sessions (kwhUsed > 0, cost > 0) are available.
 */
export function fitCostRegressionOLS(bookings: Booking[]): CostRegressionModel {
  const samples = bookings
    .filter((b) => b.status === 'Completed' && b.kwhUsed > 0 && b.cost > 0)
    .map((b) => ({ x: b.kwhUsed, y: b.cost }));

  if (samples.length < 3) {
    return { ...DEFAULT_COST_MODEL, sampleCount: samples.length };
  }

  const n = samples.length;
  const meanX = samples.reduce((s, p) => s + p.x, 0) / n;
  const meanY = samples.reduce((s, p) => s + p.y, 0) / n;

  let num = 0;
  let den = 0;
  for (const p of samples) {
    const dx = p.x - meanX;
    num += dx * (p.y - meanY);
    den += dx * dx;
  }

  if (den <= 1e-6) {
    // Identical kWh across sessions: preserve default slope and adjust intercept
    const avgRate = Math.max(8, Math.min(35, meanY / meanX));
    return {
      beta0Cost: 0,
      beta1Cost: Number(avgRate.toFixed(2)),
      isCalibrated: true,
      sampleCount: n,
    };
  }

  const rawBeta1 = num / den;
  const beta1Cost = Number(Math.max(5, Math.min(40, rawBeta1)).toFixed(2));
  const rawBeta0 = meanY - beta1Cost * meanX;
  const beta0Cost = Number(Math.max(0, Math.min(100, rawBeta0)).toFixed(2));

  return {
    beta0Cost,
    beta1Cost,
    isCalibrated: true,
    sampleCount: n,
  };
}
