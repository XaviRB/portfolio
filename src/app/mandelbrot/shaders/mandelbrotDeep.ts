/**
 * Deep zoom Mandelbrot shaders (vertex + fragment).
 *
 * Adapted by Joao Maio/2021, based on @munrocket/deep-fractal (GNU GPL 3.0).
 *
 * Standard floating-point precision (float64 = ~15 significant digits) fails at
 * zoom levels beyond ~10^13 — individual pixels become larger than the precision
 * can represent. This shader uses perturbation theory to work around that:
 *
 * Instead of computing z = z² + c from scratch per pixel, it computes a
 * "delta" (perturbation) from a high-precision reference orbit calculated
 * in JS using double.js (~31 digits). The GPU only needs to handle the small
 * delta values, which fit comfortably in float32.
 *
 * The reference orbit is passed in as a texture (orbittex).
 */

import type { MandelbrotShaderParams } from './mandelbrot';

/**
 * Deep zoom vertex shader.
 * Computes the per-vertex delta from the reference orbit center,
 * passing it to the fragment shader via a varying.
 */
export const mandelbrotDeepVert = `
precision highp float;

attribute vec2 position;

uniform float u_theta;
vec2 sincosT = vec2(sin(u_theta), cos(u_theta));

uniform vec2 center;
uniform vec2 size;
varying vec2 delta;

uniform vec2  u_xy;
uniform float u_zoom;

void main() {
  vec2 z = size * position;
  delta = center + vec2(z.x * sincosT.y - z.y * sincosT.x, dot(z, sincosT));
  gl_Position = vec4(position, 0., 1.0);
}`;

const mandelbrotShaderDeep = (
  { maxI = 300, AA = 1, B = 64 }: MandelbrotShaderParams,
  showCrosshair = true,
  crosshairShape = { stroke: 2, radius: 100 },
): string => `
// Adapted by Joao Maio/2021, based on @munrocket/deep-fractal (GNU GPL 3.0)

#define false 0
#define true 1

#define AA ${AA}
#define MAXI ${maxI}
#define B ${B.toFixed(1)}

#define show_crosshair ${showCrosshair ? 1 : 0}
#define cross_stroke ${crosshairShape.stroke.toFixed(1)}
#define cross_radius ${crosshairShape.radius.toFixed(1)}

#ifdef GL_FRAGMENT_PRECISION_HIGH
  precision highp float;
#else
  precision mediump float;
#endif

uniform vec2  resolution;
uniform vec2  u_xy;
uniform float u_zoom;
uniform vec3  u_colour;
uniform float u_theta;
vec2 sincosT = vec2(sin(u_theta), cos(u_theta));

bool crosshair(float x, float y) {
  float abs_x = abs(2.0*x - resolution.x);
  float abs_y = abs(2.0*y - resolution.y);
  return
    (abs_x <= cross_stroke || abs_y <= cross_stroke) &&
    (abs_x <= cross_radius && abs_y <= cross_radius);
}

#define square_radius ${3e5}.
#define color_scheme ${0}
#define is_julia ${0}
const float logLogRR = log2(log2(square_radius));

varying vec2 delta;

uniform vec2      size;
uniform vec2      pixelsize;
uniform float     texsize;
uniform sampler2D orbittex;

// Index into the orbit texture (reference orbit data passed from JS).
// Two details keep the lookup exact. The row is floor((i + 0.5) / texsize), not
// floor(i / texsize): the float divide can land just under a whole number (e.g.
// 36/6 → 5.9999), which picked the previous row. And the sample is taken at the
// texel centre (+0.5), not its corner, so NEAREST filtering can't round to a
// neighbour. Without these, some texture sizes misread the orbit — the "roots that
// alias" v1 found by trial and error.
vec4 unpackOrbit(int i) {
  float fi = float(i);
  float row = floor((fi + 0.5) / texsize);
  float col = fi - row * texsize;
  vec2 texcoord = (vec2(col, row) + 0.5) / texsize;
  return texture2D(orbittex, texcoord);
}

float interpolate(float s, float s1, float s2, float s3, float d) {
  float d2 = d * d, d3 = d * d2;
  return 0.5 * (s * (d3 - d2) + s1 * (d + 4.*d2 - 3.*d3) + s2 * (2. - 5.*d2 + 3.*d3) + s3 * (-d + 2.*d2 - d3));
}

struct result {
  float time;
  float zz;
  float dzdz;
  float stripe;
  float argZ;
};

// Perturbation theory calculator — iterates the delta from the reference orbit
result calculator(vec2 AAfloat) {
  float u = delta.x + AAfloat.x, v = delta.y + AAfloat.y;
  float zz, time, temp, du = 0., dv = 0.;
  float stripe, s1, s2, s3;
  vec2 z, dz, O, dO;

  for (int i = 0; i < MAXI; i++) {
    vec4 values = unpackOrbit(i);
    O = values.xy;
    dO = values.zw;
    z = O + vec2(u, v);
    dz = dO + vec2(du, dv);
    zz = dot(z, z);

    temp = 2. * (dO.x * u - dO.y * v + z.x * du - z.y * dv);
    dv =   2. * (dO.x * v + dO.y * u + z.x * dv + z.y * du);
    du = temp;

    temp = u * u - v * v + 2. * (u * O.x - v * O.y);
    v =    u * v + u * v + 2. * (v * O.x + u * O.y);
    u = temp;
    #if (!is_julia)
      u += delta.x;
      v += delta.y;
    #endif

    #if (color_scheme == 0)
      stripe += z.x * z.y / zz * step(0.0, time);
      s3 = s2; s2 = s1; s1 = stripe;
    #endif

    time += 1.;
    if (zz > square_radius) { break; }
  }

  time += clamp(1.0 + logLogRR - log2(log2(zz)), 0., 1.);
  #if (color_scheme == 0)
    stripe = interpolate(stripe, s1, s2, s3, fract(time));
  #endif
  return result(time, zz, dot(dz,dz), stripe, atan(z.y, z.x));
}

void main() {
  result R = calculator(vec2(0));

  float dem = sqrt(R.zz / R.dzdz) * log2(R.zz);
  float dem_weight = 800. / min(size.x, size.y);

  #if (AA == 2 && color_scheme != 1)
    if (-log2(dem * dem_weight) > 0.5) {
      R.time /= 5.; R.zz /= 5.; R.dzdz /= 5.; R.stripe /= 5.;
      for (int i = 0; i < 4; i++) {
        vec2 offset = pixelsize * vec2(vec4(-1., 3., 3., 1.)[i], vec4(-3., -1., 1., 3.)[i]) / 4.;
        offset = vec2(offset.x * sincosT.y - offset.y * sincosT.x, dot(offset, sincosT));
        result RI = calculator(offset);
        R.time += RI.time / 5.; R.zz += RI.zz / 5.;
        R.dzdz += RI.dzdz / 5.; R.stripe += RI.stripe / 5.;
      }
    }
  #endif

  vec3 color;
  #if (color_scheme == 0)
    color = 0.5 + 0.5 * cos(3.0 + u_colour + 50.0 * R.time / float(MAXI));
  #endif

  #if show_crosshair
    if (crosshair(gl_FragCoord.x, gl_FragCoord.y)) {
      color = 1. - color;
    }
  #endif

  gl_FragColor = vec4(color, 1.);
}`;

export default mandelbrotShaderDeep;
