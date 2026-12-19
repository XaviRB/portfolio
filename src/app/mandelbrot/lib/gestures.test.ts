import { describe, it, expect } from 'vitest';
import { wheelZoom } from './gestures';

describe('wheelZoom', () => {
  it('leaves zoom unchanged with no movement', () => {
    expect(wheelZoom(4, 0)).toBe(4);
  });

  it('zooms in when scrolling up and out when scrolling down', () => {
    expect(wheelZoom(4, -100)).toBeGreaterThan(4);
    expect(wheelZoom(4, 100)).toBeLessThan(4);
  });

  it('matches the old linear zoom-out for a small scroll', () => {
    const old = 4 * (1 - 50 * 1e-3);
    expect(wheelZoom(4, 50)).toBeCloseTo(old, 1);
  });

  it('never reaches zero however far a single gesture scrolls out', () => {
    // The old formula hit zero at 1000px and went negative past it.
    for (const my of [1000, 2000, 10_000, 1e6]) {
      expect(wheelZoom(4, my)).toBeGreaterThan(0);
    }
  });

  it('keeps zooming out smoothly past the old 1000px cliff', () => {
    expect(wheelZoom(1000, 999)).toBeGreaterThan(wheelZoom(1000, 1001));
    expect(wheelZoom(1000, 1001)).toBeGreaterThan(wheelZoom(1000, 2000));
    expect(wheelZoom(1000, 2000)).toBeCloseTo(1000 / 3, 6);
  });
});
