import type { RgbColor } from 'react-colorful';

export type SettingsState = {
  showMinimap: boolean;
  showCrosshair: boolean;
  showCoordinates: boolean;
  shadeMisiurewiczDomains: boolean;
  rotateWhileZooming: boolean;
  showFPS: boolean;
  maxI: number;
  useDPR: boolean;
  useAA: boolean;
  colour: RgbColor;
  deepZoom: boolean;
};

export const defaultSettings: SettingsState = {
  showMinimap: true,
  showCrosshair: true,
  showCoordinates: false,
  shadeMisiurewiczDomains: false,
  rotateWhileZooming: false,
  maxI: 256,
  showFPS: false,
  useDPR: false,
  useAA: false,
  colour: { r: 0, g: 180, b: 255 },
  deepZoom: false,
};

/**
 * Normal-mode iteration bounds. The slider moves in steps of `iterationStep`;
 * `iterationLevels` are the labelled waypoints, not snap points.
 */
export const minIterations = 16;
export const maxIterations = 1024;
export const iterationStep = 16;

export const iterationLevels = [16, 250, 500, 750, 1000];

/**
 * The iteration counts deep zoom offers — up to 8192, eight times the old cap.
 *
 * Deep zooms need far more iterations than normal mode: near the boundary at
 * 10⁹, almost every pixel takes more than 1024 to escape, so a 1024 cap drew a
 * near-uniform colour there. The limit is GPU work, not the CPU: the worker's
 * reference-orbit search stays well under a second even at 16384, but pixels
 * inside the set run the shader's full loop (one texture read per step) every
 * frame.
 *
 * These are no longer restricted to perfect squares. That rule (and v1's list
 * of square roots that "aliased anyway") worked around two texture bugs: twgl
 * guessed a 1-pixel-tall strip for non-square orbit lengths, and the shader
 * sampled texel corners with a row index that could round down. packOrbit now
 * pads the orbit into an explicitly sized square texture and the shader samples
 * texel centres, so any count works.
 *
 * The levels are spaced roughly logarithmically so the low end of the slider
 * stays usable.
 */
export const deepIterationLevels = [
  64, 128, 192, 256, 384, 512, 768, 1024, 1536, 2048, 3072, 4096, 6144, 8192,
];

export const maxDeepIterations = deepIterationLevels[deepIterationLevels.length - 1];

/**
 * Snap an iteration count to the nearest value the given mode allows.
 * Deep mode picks the closest deep level; normal mode rounds to the slider
 * step and clamps to the bounds.
 */
export const nearestIterationLevel = (value: number, deep: boolean): number => {
  if (deep) {
    return deepIterationLevels.reduce((best, level) =>
      Math.abs(level - value) < Math.abs(best - value) ? level : best,
    );
  }
  const stepped = Math.round(value / iterationStep) * iterationStep;
  return Math.min(Math.max(stepped, minIterations), maxIterations);
};
