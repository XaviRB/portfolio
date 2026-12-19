import { describe, it, expect } from 'vitest';
import {
  deepIterationLevels,
  iterationStep,
  maxDeepIterations,
  maxIterations,
  minIterations,
  nearestIterationLevel,
} from './settings';

describe('deepIterationLevels', () => {
  it('is sorted ascending with no duplicates', () => {
    const sorted = [...new Set(deepIterationLevels)].sort((a, b) => a - b);
    expect(deepIterationLevels).toEqual(sorted);
  });

  it('goes well past the old 1024 cap, up to 8192', () => {
    expect(maxDeepIterations).toBe(8192);
    expect(deepIterationLevels).toContain(1024);
  });

  it('is not limited to perfect squares any more', () => {
    // The texture is now padded and sampled at texel centres, so e.g. 192 and 768 are fine
    expect(deepIterationLevels.some((l) => !Number.isInteger(Math.sqrt(l)))).toBe(true);
  });

  it('only holds whole, positive counts', () => {
    for (const level of deepIterationLevels) {
      expect(Number.isInteger(level) && level > 0).toBe(true);
    }
  });
});

describe('nearestIterationLevel — deep mode', () => {
  it('leaves an allowed level untouched', () => {
    for (const level of deepIterationLevels) {
      expect(nearestIterationLevel(level, true)).toBe(level);
    }
  });

  it('always returns a value from the allowed list', () => {
    for (let v = 0; v <= 10_000; v += 37) {
      expect(deepIterationLevels).toContain(nearestIterationLevel(v, true));
    }
  });

  it('picks the closest level', () => {
    expect(nearestIterationLevel(500, true)).toBe(512);
    expect(nearestIterationLevel(700, true)).toBe(768);
    expect(nearestIterationLevel(5000, true)).toBe(4096);
    expect(nearestIterationLevel(5200, true)).toBe(6144);
  });

  it('clamps beyond the ends of the list', () => {
    expect(nearestIterationLevel(0, true)).toBe(64);
    expect(nearestIterationLevel(-100, true)).toBe(64);
    expect(nearestIterationLevel(99_999, true)).toBe(8192);
  });

  it('keeps the default maxI, which is already a valid level', () => {
    expect(nearestIterationLevel(256, true)).toBe(256);
  });

  it('keeps a value saved under the old perfect-square levels close', () => {
    // e.g. 484 (22²) from v2's list moves to the nearest new level
    expect(nearestIterationLevel(484, true)).toBe(512);
  });
});

describe('nearestIterationLevel — normal mode', () => {
  it('rounds to the slider step', () => {
    expect(nearestIterationLevel(250, false)).toBe(256);
    expect(nearestIterationLevel(257, false)).toBe(256);
    expect(nearestIterationLevel(264, false)).toBe(272);
  });

  it('returns a multiple of the step', () => {
    for (let v = minIterations; v <= maxIterations; v += 13) {
      expect(nearestIterationLevel(v, false) % iterationStep).toBe(0);
    }
  });

  it('clamps to the bounds', () => {
    expect(nearestIterationLevel(0, false)).toBe(minIterations);
    expect(nearestIterationLevel(99999, false)).toBe(maxIterations);
  });

  it('brings a deep-mode count back under the normal cap', () => {
    expect(nearestIterationLevel(8192, false)).toBe(maxIterations);
  });
});
