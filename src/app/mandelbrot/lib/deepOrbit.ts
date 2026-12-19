import { Double } from 'double.js';

/**
 * Pure perturbation-theory math for deep zoom — extracted from WebGLCanvasDeep so
 * it can be unit-tested independently of WebGL/React.
 *
 * Deep zoom works by computing a high-precision "reference orbit" on the CPU with
 * double.js (~31 significant digits). The GPU then renders each pixel as a small
 * perturbation (delta) from that reference, which keeps the per-pixel math within
 * float32 range even at zoom levels where float64 itself collapses (~1e13+).
 *
 * float64 carries ~15–16 significant digits; double-double (double.js) carries
 * ~31, which is what makes the reference orbit accurate deep into a zoom.
 */

/** Escape threshold (radius²) — must match the shader's `square_radius`. */
export const SQUARE_RADIUS = 3e5;

/** A point in the complex plane at double-double precision. */
export interface DoublePoint {
  x: Double;
  y: Double;
}

/** Search window: centre (x, y) and half-extents (hx, hy) in fractal units. */
export interface Aim extends DoublePoint {
  hx: Double;
  hy: Double;
}

/**
 * Computes the reference orbit at point `c` using double.js precision.
 *
 * Iterates z_{n+1} = z_n² + c (and its derivative dz_{n+1} = 2·z_n·dz_n + 1),
 * starting from z_0 = `c0` if given, else z_0 = `c`. Stops when |z|² exceeds
 * `squareRadius` or after `maxI` iterations.
 *
 * @returns `[orbit, iterations]` where `orbit` is a flat array of
 *          `[x, y, dx, dy]` per iteration (only when `returnTexture`), suitable
 *          for packing into the GPU's orbit texture; `iterations` is the escape
 *          count (equals `maxI` for points that never escape).
 */
export function calcOrbit(
  c: DoublePoint,
  maxI: number,
  c0?: DoublePoint,
  returnTexture = true,
  squareRadius = SQUARE_RADIUS,
): [orbit: number[], iterations: number] {
  let x = c0 ? c0.x : c.x;
  let y = c0 ? c0.y : c.y;
  let xx = x.sqr(), yy = y.sqr(), xy = x.mul(y);
  let dx = Double.One, dy = Double.Zero;
  let temp: Double, i: number;

  const orbit = [x.toNumber(), y.toNumber(), dx.toNumber(), dy.toNumber()];

  for (i = 1; i < maxI && xx.add(yy).lt(squareRadius); i++) {
    // Derivative: dx = 2(x·dx - y·dy) + 1, dy = 2(x·dy + y·dx) — uses z_n, dz_n
    temp = x.mul(dx).sub(y.mul(dy)).mul(2).add(1);
    dy = x.mul(dy).add(y.mul(dx)).mul(2);
    dx = temp;
    // Next iteration: x = x² - y² + c.x, y = 2xy + c.y
    x = xx.sub(yy).add(c.x);
    y = xy.add(xy).add(c.y);

    xx = x.sqr(); yy = y.sqr(); xy = x.mul(y);

    if (returnTexture) {
      orbit.push(x.toNumber(), y.toNumber(), dx.toNumber(), dy.toNumber());
    }
  }
  return [orbit, i];
}

/**
 * Logarithmic grid search for the best reference-orbit origin.
 *
 * Repeatedly samples an (n+1)×(n+1) grid across the search window, keeping the
 * point that survives the most iterations (deepest into the set, the best
 * perturbation reference), then zooms the window in around it. Returns early if a
 * point never escapes (reaches `maxI`).
 *
 * This is the CPU-heavy part of deep zoom: repeat × (n+1)² orbit evaluations.
 */
export function searchOrigin(
  aim: Aim,
  maxI: number,
  squareRadius = SQUARE_RADIUS,
): DoublePoint {
  const repeat = 15, n = 12, m = 3;
  const z: DoublePoint = { x: Double.Zero, y: Double.Zero };
  const zbest: DoublePoint = { x: new Double(0), y: new Double(0) };
  const newAim = { ...aim };
  let fbest = -Infinity;

  for (let k = 0; k < repeat; k++) {
    for (let i = 0; i <= n; i++) {
      for (let j = 0; j <= n; j++) {
        z.x = newAim.x.add(newAim.hx.mul((2 * i) / n - 1));
        z.y = newAim.y.add(newAim.hy.mul((2 * j) / n - 1));
        const [, f] = calcOrbit(z, maxI, undefined, false, squareRadius);
        if (f === maxI) return { x: z.x, y: z.y };
        if (f > fbest) {
          zbest.x = z.x; zbest.y = z.y;
          fbest = f;
        }
      }
    }
    // Narrow the window to m grid cells either side of the best point. This was
    // `div(m / n)` (carried over from v1), which *widened* the window 4× per pass
    // — after 15 passes the search could pick a reference far outside the view,
    // and the large `center` delta then swamped float32 precision in the shader.
    newAim.x = zbest.x; newAim.y = zbest.y;
    newAim.hx = newAim.hx.mul(m / n);
    newAim.hy = newAim.hy.mul(m / n);
  }
  return zbest;
}

/**
 * Packs a reference orbit for upload as a square RGBA float texture.
 *
 * The orbit holds one `[x, y, dx, dy]` texel per iteration, but its length is
 * only a perfect square when the reference never escapes. Left to guess, twgl
 * turns any other length into an N×1 strip while the shader indexes a square —
 * so the texture size is made explicit here and the data zero-padded to fill it.
 */
export function packOrbit(orbit: ArrayLike<number>): { data: Float32Array; texsize: number } {
  const texels = Math.max(1, Math.ceil(orbit.length / 4));
  const texsize = Math.ceil(Math.sqrt(texels));
  const data = new Float32Array(texsize * texsize * 4);
  data.set(orbit);
  return { data, texsize };
}
