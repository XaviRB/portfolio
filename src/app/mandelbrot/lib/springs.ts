import type { SpringConfig } from '@react-spring/web';
import type { PrecisionSpecifier, ViewerLocation, ViewerSprings } from '../types/viewer';

/**
 * Spring physics configs — two modes:
 *
 * "default": relaxed tension, lets motion decay naturally after user interaction.
 * "user": stiff tension, canvas tracks your finger/mouse with minimal lag.
 *
 * Precision controls how close to zero the velocity must get before the spring
 * is considered "at rest" — critical for URL hash updates (onRest callback).
 * Deep zoom needs a much smaller precision value so the spring doesn't rest early.
 */
export const springConfigs = (p: PrecisionSpecifier): {
  default: { xy: SpringConfig; zoom: SpringConfig; rot: SpringConfig };
  user: { xy: SpringConfig; zoom: SpringConfig; rot: SpringConfig };
} => ({
  default: {
    xy:   { mass: 1, tension: 500,  friction: 75, precision: p.default },
    zoom: { mass: 1, tension: 300,  friction: 40 },
    rot:  { mass: 1, tension: 400,  friction: 75 },
  },
  user: {
    xy:   { mass: 1, tension: 2000, friction: 75, precision: p.default },
    zoom: { mass: 1, tension: 1200, friction: 75 },
    rot:  { mass: 1, tension: 1200, friction: 75 },
  },
});

/**
 * Instantly snaps a viewer to a location without animation.
 * Used when restoring state from the URL hash on page load.
 */
export const warpToPoint = (
  springs: ViewerSprings,
  location: ViewerLocation,
): void => {
  springs.xy.start(location.xy, { immediate: true });
  springs.z.start(location.z, { immediate: true });
  springs.theta.start(location.theta, { immediate: true });
};

/** Default starting positions, used when no URL hash is present */
export const defaultMandelbrotStart: ViewerLocation = {
  xy: [0.2361652, 0.5633767],
  z: 4,
  theta: 0.2,
};

export const defaultJuliaStart: ViewerLocation = {
  xy: [0.4364131, -0.6468786],
  z: 4,
  theta: 2.12,
};
