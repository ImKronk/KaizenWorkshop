// ============================================================
// ANGLE SUGGESTION ENGINE
// Replaces the Analyst's manual angle guessing with data-driven
// suggestions based on shot history. This directly attacks the
// bottleneck: Analyst decision time drops from ~4s to ~2s.
// ============================================================

import type { Shot, Target } from '../types';

/**
 * Suggests the next angle based on shot history for current target.
 * Uses linear interpolation between closest shots to estimate the
 * angle needed to hit the target distance.
 */
export function suggestAngle(
  target: Target,
  history: Shot[],
): number {
  const targetShots = history.filter(s => s.targetId === target.id);

  // No history for this target — use base estimate from distance
  if (targetShots.length === 0) {
    // Check if we have data from nearby targets
    const otherShots = history.filter(s => s.targetId !== target.id);
    if (otherShots.length >= 2) {
      // Linear regression from all historical data
      return linearRegression(otherShots, target.distance);
    }
    // Pure distance-based estimate (assume roughly linear: 1 degree per 5cm)
    return Math.round(Math.min(85, Math.max(15, target.distance / 5 + 20)));
  }

  // If last shot was a hit, keep the same angle
  const lastShot = targetShots[targetShots.length - 1];
  if (lastShot.measurerConfirmedHit) {
    return lastShot.analystConfirmedAngle;
  }

  // One shot: adjust based on error direction
  if (targetShots.length === 1) {
    const error = target.distance - lastShot.landingPosition;
    // Positive error = ball fell short, increase angle
    // Negative error = ball went too far, decrease angle
    const adjustment = Math.round(error / 8);
    return Math.min(85, Math.max(15, lastShot.analystConfirmedAngle + adjustment));
  }

  // Multiple shots: use the two closest to target to interpolate
  const sorted = [...targetShots].sort(
    (a, b) => Math.abs(a.landingPosition - target.distance) - Math.abs(b.landingPosition - target.distance)
  );
  const s1 = sorted[0];
  const s2 = sorted[1];

  if (s1.landingPosition === s2.landingPosition) {
    const error = target.distance - s1.landingPosition;
    return Math.min(85, Math.max(15, s1.analystConfirmedAngle + Math.round(error / 6)));
  }

  // Linear interpolation
  const slope = (s2.analystConfirmedAngle - s1.analystConfirmedAngle) / (s2.landingPosition - s1.landingPosition);
  const predicted = s1.analystConfirmedAngle + slope * (target.distance - s1.landingPosition);
  return Math.min(85, Math.max(15, Math.round(predicted)));
}

function linearRegression(shots: Shot[], targetDistance: number): number {
  const n = shots.length;
  let sumX = 0, sumY = 0, sumXY = 0, sumXX = 0;
  for (const s of shots) {
    sumX += s.landingPosition;
    sumY += s.analystConfirmedAngle;
    sumXY += s.landingPosition * s.analystConfirmedAngle;
    sumXX += s.landingPosition * s.landingPosition;
  }
  const denom = n * sumXX - sumX * sumX;
  if (Math.abs(denom) < 0.001) return 45;
  const slope = (n * sumXY - sumX * sumY) / denom;
  const intercept = (sumY - slope * sumX) / n;
  return Math.min(85, Math.max(15, Math.round(slope * targetDistance + intercept)));
}

/**
 * Determines if the landing position counts as a "hit" on the target.
 * Uses the target's tolerance radius.
 */
export function checkHit(target: Target, landingPosition: number): boolean {
  return Math.abs(landingPosition - target.distance) <= target.tolerance;
}

/**
 * Generates a simulated landing position for demo purposes.
 * Adds realistic variance around the expected landing based on angle.
 */
export function simulateLanding(angle: number, target: Target): number {
  // Simulated physics: angle maps to distance with some noise
  const baseDistance = (angle - 20) * 5;
  const noise = (Math.random() - 0.5) * target.tolerance * 3;
  return Math.round(Math.max(10, baseDistance + noise));
}
