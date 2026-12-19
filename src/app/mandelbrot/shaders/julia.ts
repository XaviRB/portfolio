/**
 * Julia set fragment shader.
 *
 * The Julia set is a close relative of the Mandelbrot set.
 * The key difference: in Mandelbrot, c varies per pixel and z starts at 0.
 * In Julia, z varies per pixel and c is a fixed parameter (u_c) — the
 * Mandelbrot viewer's current center position, passed in as a uniform.
 *
 * This is what creates the live coupling between the two viewers:
 * as you pan the Mandelbrot, u_c changes and the Julia set morphs in real time.
 */

import type { MandelbrotShaderParams } from './mandelbrot';

const juliaShader = ({ maxI = 300, AA = 1, B = 64 }: MandelbrotShaderParams): string => `

#define AA ${AA}
#define MAXI ${maxI}
#define B ${B.toFixed(1)}

#ifdef GL_FRAGMENT_PRECISION_HIGH
  precision highp float;
#else
  precision mediump float;
#endif

uniform vec2  resolution;
uniform int   u_maxI;
uniform vec2  u_xy;
uniform vec2  u_c;
uniform float u_zoom;
uniform float u_theta;
uniform vec3  u_colour;

float julia(vec2 z, vec2 c) {
  float l = 0.0;
  for (int i = 0; i < MAXI; i++) {
    z = vec2(z.x*z.x - z.y*z.y, 2.0*z.x*z.y) + c;
    if (dot(z,z) > (B*B)) break;
    l += 1.0;
  }

  if (l > float(MAXI)-1.0) return 0.0;

  // Same smooth iteration count formula as Mandelbrot
  l = l - log2(log2(dot(z,z))) + 4.0;
  return l;
}

void main() {
  vec3 col = vec3(0.0);

  #if AA>1
  for (int m = 0; m < AA; m++)
  for (int n = 0; n < AA; n++) {
    vec2 p = (2.0*(gl_FragCoord.xy + vec2(float(m), float(n)) / float(AA)) - resolution.xy) / resolution.y;
    float w = float(AA*m+n);
  #else
    vec2 p = (2.0*gl_FragCoord.xy - resolution.xy) / resolution.y;
  #endif

  vec2 c = u_c;

  float sinT = sin(u_theta);
  float cosT = cos(u_theta);
  vec2 xy = vec2(p.x*cosT - p.y*sinT, p.x*sinT + p.y*cosT);
  vec2 z = u_xy + xy / u_zoom;

  float l = julia(z, c);
  col += 0.5 + 0.5*cos(3.0 + l*0.15 + u_colour);

  #if AA>1
  }
  col /= float(AA*AA);
  #endif

  gl_FragColor = vec4(col, 1.0);
}
`;

export default juliaShader;
