/**
 * Misiurewicz-domain Mandelbrot shader.
 *
 * Ported from v1 (misiurewiczDomainsMandelbrotShader). Instead of the smooth
 * escape-time colouring, each escaping point is coloured by the iteration at
 * which its orbit moved the least (the smallest |z_{n+1} - z_n|). Points near the
 * same Misiurewicz point share that iteration, so the set breaks up into
 * domains around them — in v1 this was the "select using domains" view for
 * Tan's theorem mode. Points that never escape are left black.
 *
 * Normal (float32) mode only: there is no deep-zoom version.
 */

import type { MandelbrotShaderParams } from './mandelbrot';

const misiurewiczDomainsShader = (
  { maxI = 300, AA = 1, B = 64 }: MandelbrotShaderParams,
  showCrosshair = true,
  crosshairShape = { stroke: 2, radius: 100 },
): string => `
// Adapted by Joao Maio/2019, based on work by inigo quilez - iq/2013
// License Creative Commons Attribution-NonCommercial-ShareAlike 3.0 Unported License.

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
uniform float u_theta;
uniform vec3  u_colour;

bool crosshair(float x, float y) {
  float abs_x = abs(2.0*x - resolution.x);
  float abs_y = abs(2.0*y - resolution.y);
  return
    (abs_x <= cross_stroke || abs_y <= cross_stroke) &&
    (abs_x <= cross_radius && abs_y <= cross_radius);
}

// Returns the iteration with the smallest step |z_{n+1} - z_n| for escaping
// points, or 0 for points that stay bounded.
float domain(in vec2 c) {
  float minMag = 1e9;
  int minI = 0;
  vec2 z = vec2(0.0);
  for (int i = 0; i < MAXI; i++) {
    vec2 z0 = z;
    z = vec2(z.x*z.x - z.y*z.y, 2.0*z.x*z.y) + c;
    float dist = distance(z0, z);
    if (i > 0 && dist < minMag) {
      minI = i;
      minMag = dist;
    }
    if (dot(z,z) > (B*B)) return float(minI);
  }
  return 0.0;
}

void main() {
  vec3 col = vec3(0.0);

  #if AA>1
  for (int m = 0; m < AA; m++)
  for (int n = 0; n < AA; n++) {
    vec2 p = (2.0*(gl_FragCoord.xy + vec2(float(m), float(n)) / float(AA)) - resolution.xy) / resolution.y;
  #else
    vec2 p = (2.0*gl_FragCoord.xy - resolution.xy) / resolution.y;
  #endif

  float sinT = sin(u_theta);
  float cosT = cos(u_theta);
  vec2 xy = vec2(p.x*cosT - p.y*sinT, p.x*sinT + p.y*cosT);
  vec2 c = u_xy + xy / u_zoom;

  float l = domain(c);
  // v1 used a fixed palette offset here; u_colour keeps the colour picker working
  col += 0.5 + 0.5*cos(3.0 + l*0.15 + u_colour);

  #if AA>1
  }
  col /= float(AA*AA);
  #endif

  #if show_crosshair
  if (crosshair(gl_FragCoord.x, gl_FragCoord.y)) {
    col = 1. - col;
  }
  #endif

  gl_FragColor = vec4(col, 1.0);
}
`;

export default misiurewiczDomainsShader;
