import { describe, it, expect } from 'vitest';
import { Double } from 'double.js';
import { calcOrbit, packOrbit, searchOrigin, type DoublePoint, type Aim } from './deepOrbit';

/** Helper: build a DoublePoint from plain numbers. */
const pt = (x: number, y: number): DoublePoint => ({ x: new Double(x), y: new Double(y) });

describe('calcOrbit — membership (escape count)', () => {
  const maxI = 100;

  it('c = (0,0) never escapes (origin is in the set)', () => {
    const [, iterations] = calcOrbit(pt(0, 0), maxI);
    expect(iterations).toBe(maxI);
  });

  it('c = (-1,0) never escapes (period-2 point, in the set)', () => {
    // z cycles 0 → -1 → 0 → -1 … and never leaves the bailout radius.
    const [, iterations] = calcOrbit(pt(-1, 0), maxI);
    expect(iterations).toBe(maxI);
  });

  it('c = (1,0) escapes quickly (outside the set)', () => {
    // z: 1 → 2 → 5 → 26 → 677 → |z|²=458329 > 3e5, bail.
    const [, iterations] = calcOrbit(pt(1, 0), maxI);
    expect(iterations).toBe(5);
    expect(iterations).toBeLessThan(maxI);
  });

  it('a clearly-outside point escapes on the first checked iteration', () => {
    const [, iterations] = calcOrbit(pt(600, 600), maxI); // |z|² already > 3e5
    expect(iterations).toBe(1);
  });
});

describe('calcOrbit — packed orbit array', () => {
  const maxI = 50;

  it('packs 4 floats [x, y, dx, dy] per stored point', () => {
    const [orbit, iterations] = calcOrbit(pt(1, 0), maxI);
    // One stored point per counted iteration → length is exactly 4·iterations.
    expect(orbit.length).toBe(4 * iterations);
    expect(orbit.length % 4).toBe(0);
  });

  it('first stored point is the seed z₀ with derivative (1, 0)', () => {
    const [orbit] = calcOrbit(pt(0.3, -0.2), maxI);
    expect(orbit[0]).toBeCloseTo(0.3, 12); // x₀
    expect(orbit[1]).toBeCloseTo(-0.2, 12); // y₀
    expect(orbit[2]).toBe(1); // dx₀
    expect(orbit[3]).toBe(0); // dy₀
  });

  it('returnTexture = false yields only the escape count, no array growth', () => {
    const [orbit, iterations] = calcOrbit(pt(0, 0), maxI, undefined, false);
    expect(iterations).toBe(maxI);
    expect(orbit.length).toBe(4); // just the seed, never pushed
  });
});

describe('calcOrbit — derivative recurrence', () => {
  it('for c = (0,0) the derivative stays (1, 0) every iteration', () => {
    // dz = 2·z·dz + 1 with z ≡ 0 ⇒ dz ≡ 1 (real), 0 (imag).
    const [orbit] = calcOrbit(pt(0, 0), 10);
    for (let k = 0; k < orbit.length; k += 4) {
      expect(orbit[k + 2]).toBe(1); // dx
      expect(orbit[k + 3]).toBe(0); // dy
    }
  });

  it('matches a hand-computed derivative for c = (1,0)', () => {
    // z:    1, 2, 5, 26, …   dz_{n+1} = 2·z_n·dz_n + 1
    // dz:   1 → 2·1·1+1=3 → 2·2·3+1=13 → 2·5·13+1=131
    const [orbit] = calcOrbit(pt(1, 0), 100);
    const dxs = [orbit[2], orbit[6], orbit[10], orbit[14]];
    expect(dxs).toEqual([1, 3, 13, 131]);
  });
});

describe('searchOrigin — picks a deep reference point', () => {
  const maxI = 100;

  it('returns a never-escaping origin when the window straddles the set', () => {
    // Window centred on (0,0): the grid samples (0,0) itself, which is in the set,
    // so searchOrigin should short-circuit to a maxI-surviving reference.
    const aim: Aim = { x: new Double(0), y: new Double(0), hx: new Double(0.5), hy: new Double(0.5) };
    const origin = searchOrigin(aim, maxI);
    const [, iterations] = calcOrbit({ x: origin.x, y: origin.y }, maxI, undefined, false);
    expect(iterations).toBe(maxI);
  });

  it('returns a finite Double point for a window entirely outside the set', () => {
    const aim: Aim = { x: new Double(5), y: new Double(5), hx: new Double(0.1), hy: new Double(0.1) };
    const origin = searchOrigin(aim, maxI);
    expect(Number.isFinite(origin.x.toNumber())).toBe(true);
    expect(Number.isFinite(origin.y.toNumber())).toBe(true);
  });
});

describe('searchOrigin — stays near the view', () => {
  // The window narrows to m/n = 1/4 of its size each pass, so every sample sits
  // within the original half-extent × (1 + 1/4 + 1/16 + …) = 4/3 of the centre.
  // (It used to widen 4× per pass and could wander arbitrarily far away.)
  const within = (origin: DoublePoint, aim: Aim) => {
    const dx = Math.abs(origin.x.sub(aim.x).toNumber());
    const dy = Math.abs(origin.y.sub(aim.y).toNumber());
    return dx <= aim.hx.toNumber() * (4 / 3) && dy <= aim.hy.toNumber() * (4 / 3);
  };

  it('keeps the reference inside the window when no sample is in the set', () => {
    // Just outside the main cardioid's cusp at (0.25, 0): every sample escapes,
    // so the search runs all 15 passes.
    const aim: Aim = { x: new Double(0.3), y: new Double(0), hx: new Double(0.01), hy: new Double(0.01) };
    const origin = searchOrigin(aim, 200);
    expect(within(origin, aim)).toBe(true);
  });

  it('keeps the reference inside a deep-zoom-sized window', () => {
    const h = 1e-12;
    const aim: Aim = {
      x: new Double(-0.7436438870371587),
      y: new Double(0.1318259042053119),
      hx: new Double(h),
      hy: new Double(h),
    };
    const origin = searchOrigin(aim, 256);
    expect(within(origin, aim)).toBe(true);
  });
});

describe('packOrbit — square texture packing', () => {
  it('leaves a perfect-square orbit unpadded', () => {
    const orbit = new Array(4 * 256).fill(1);
    const { data, texsize } = packOrbit(orbit);
    expect(texsize).toBe(16);
    expect(data.length).toBe(4 * 256);
  });

  it('pads a non-square orbit (an escaping reference) up to a full square', () => {
    const [orbit, iterations] = calcOrbit(pt(1, 0), 100); // escapes after 5
    expect(iterations).toBe(5);
    const { data, texsize } = packOrbit(orbit);
    expect(texsize).toBe(3); // ceil(sqrt(5))
    expect(data.length).toBe(4 * 9);
    // the orbit is copied unchanged, the rest is zero
    expect(Array.from(data.subarray(0, orbit.length))).toEqual(orbit.map(Math.fround));
    expect(Array.from(data.subarray(orbit.length)).every((v) => v === 0)).toBe(true);
  });

  it('handles an empty orbit without a zero-sized texture', () => {
    const { data, texsize } = packOrbit([]);
    expect(texsize).toBe(1);
    expect(data.length).toBe(4);
  });
});

describe('double-double precision — why deep zoom needs double.js', () => {
  it('preserves a 17th significant digit that float64 rounds away', () => {
    const literal = '1.0000000000000001';
    // float64 has ~15–16 significant digits, so parsing this rounds it to exactly
    // 1 and the subtraction collapses to 0. (Written via Number() rather than as a
    // bare literal, which would itself be a lossy constant.)
    expect(Number(literal) - 1).toBe(0);
    // double.js (~31 digits) keeps the difference from the same string — this is
    // what makes a deep reference orbit accurate where float64 loses all detail.
    const delta = new Double(literal).sub(new Double('1')).toNumber();
    expect(delta).toBeGreaterThan(0);
    expect(delta).toBeCloseTo(1e-16, 17);
  });

  it('separates two points that collapse to the same float64 value', () => {
    // 1e-17 is below the float64 ulp near 1.0 (~2.2e-16), so adding it vanishes
    // in float64 — exactly the regime a deep reference orbit operates in.
    const eps = new Double('1e-17');
    const a = new Double('1').add(eps);
    const b = new Double('1').add(eps).add(eps);
    expect(a.toNumber()).toBe(1); // both indistinguishable from 1.0 as float64
    expect(b.toNumber()).toBe(1);
    expect(b.sub(a).toNumber()).toBeGreaterThan(0); // but distinct in double-double
  });
});
