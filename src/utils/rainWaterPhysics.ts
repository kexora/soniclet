/**
 * Pure physics helpers for the 30-minute gradual monsoon water fill and surface wave contour.
 */

export const FULL_SUBMERSION_MS = 30 * 60 * 1000; // 30 minutes
export const INITIAL_PUDDLE_RATIO = 0.028; // Immediate shallow shimmering puddle at bottom (~2.8%)

/**
 * Returns the normalized water fill ratio in [INITIAL_PUDDLE_RATIO, 1.0].
 * Rises smoothly over 30 minutes until the entire screen is submerged.
 */
export function computeWaterFillRatio(elapsedMs: number): number {
  if (!Number.isFinite(elapsedMs) || elapsedMs <= 0) {
    return INITIAL_PUDDLE_RATIO;
  }
  const linear = Math.min(1, elapsedMs / FULL_SUBMERSION_MS);
  // Subtle natural ease-in-out curve that still reaches 100% right at 30 minutes
  const progress = linear * 0.88 + (linear * linear * (3 - 2 * linear)) * 0.12;
  return INITIAL_PUDDLE_RATIO + (1 - INITIAL_PUDDLE_RATIO) * Math.min(1, Math.max(0, progress));
}

/**
 * Computes the undulating water surface Y coordinate at horizontal position `x`.
 * Wave amplitude gently tapers down as the water approaches full 100% screen submersion.
 */
export function sampleWaveSurfaceY(
  x: number,
  baseSurfaceY: number,
  timeSec: number,
  fillRatio: number,
): number {
  const taperTop = fillRatio > 0.94 ? Math.max(0, (1 - fillRatio) / 0.06) : 1;
  const ampScale = (0.55 + Math.min(0.45, fillRatio * 1.4)) * taperTop;
  const w1 = Math.sin(x * 0.0115 + timeSec * 1.85) * 3.4;
  const w2 = Math.sin(x * 0.024 - timeSec * 2.55 + 1.1) * 1.85;
  const w3 = Math.sin(x * 0.0052 + timeSec * 0.85) * 2.1;
  return baseSurfaceY + (w1 + w2 + w3) * ampScale;
}
