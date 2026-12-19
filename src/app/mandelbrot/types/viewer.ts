import type { SpringValue } from '@react-spring/web';

export type XYType = [number, number];
export type ZoomType = number;
export type ThetaType = number;

/** An RGB colour in the range [0, 255], mapped to [0, 1] for the shader */
export type RgbFloatColour = [number, number, number];

/**
 * Controls how numbers are formatted for display and URL encoding.
 * Two modes: normal zoom and deep zoom (more decimal places).
 */
export interface PrecisionSpecifier {
  /** react-spring's internal precision — smallest velocity before spring "rests" */
  default: number;
  /** decimal places for x, y coordinates */
  floatFixed: number;
  /** decimal places for zoom and theta */
  shortFloatFixed: number;
}

export interface PrecisionFormatter {
  toFloatDisplay: (n: number) => number;
  toFloatDisplayFixed: (n: number) => string;
  toFloatDisplayShort: (n: number) => string;
}

/** A viewer's position in the complex plane */
export interface ViewerLocation {
  xy: XYType;
  z: ZoomType;
  theta: ThetaType;
}

/**
 * The live animated values for a single viewer.
 * SpringValue<T> exposes a .get() method that returns the current
 * animated value — readable outside React's render cycle (e.g. in rAF loops).
 */
export interface ViewerSprings {
  xy: SpringValue<XYType>;
  z: SpringValue<ZoomType>;
  theta: SpringValue<ThetaType>;
}

/** Zoom bounds — constants rather than springs since they never change */
export const MIN_ZOOM = 0.5;
/**
 * Normal-mode max zoom. The standard shader computes z² + c per pixel in float32
 * (~7 digits), which collapses into blocky artifacts past ~1e5 — hence this cap.
 */
export const MAX_ZOOM = 100_000;
/**
 * Deep-zoom max. Perturbation theory uses a double.js reference orbit (~31 digits),
 * so the view stays sharp far past where float64 (~1e13) and float32 (~1e5) fail.
 */
export const MAX_ZOOM_DEEP = 1e13;

/**
 * The uniforms passed to WebGL shaders each frame.
 * xy, zoom, theta are SpringValues so the rAF loop can call .get() on them directly.
 * c is the Julia set parameter — the Mandelbrot viewer's xy spring passed by reference.
 */
export interface WebGLUniforms {
  xy: SpringValue<XYType>;
  zoom: SpringValue<ZoomType>;
  theta: SpringValue<ThetaType>;
  maxI: number;
  colour: RgbFloatColour;
  c?: SpringValue<XYType>;
}
