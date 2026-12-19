/**
 * Type declarations for double.js — a double-double precision arithmetic library.
 * Used in WebGLCanvasDeep for the perturbation theory reference orbit calculation,
 * which requires ~31 significant digits (vs the 15-16 of standard float64).
 */
declare module 'double.js' {
  // The ESM build exposes Double as a *named* export — the default export is a
  // { Double } wrapper object, NOT the constructor. So this is exported named,
  // and consumers must `import { Double }`. (The old default-export shim hid a
  // real "Double is not a constructor" runtime bug.)
  export class Double {
    /** A `[hi, lo]` pair rebuilds a Double exactly — used to pass one across a worker boundary. */
    constructor(value: number | string | Double | [hi: number, lo: number]);

    /** The two float64 halves of the double-double value (value = hi + lo). */
    hi: number;
    lo: number;

    static readonly Zero: Double;
    static readonly One: Double;

    add(other: number | Double): Double;
    sub(other: number | Double): Double;
    mul(other: number | Double): Double;
    div(other: number | Double): Double;
    sqr(): Double;
    abs(): Double;
    lt(other: number | Double): boolean;
    gt(other: number | Double): boolean;
    toNumber(): number;
    toString(): string;
  }
}
