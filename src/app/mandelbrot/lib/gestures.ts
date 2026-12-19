import type { RefObject } from 'react';
import type { XYType, ViewerSprings } from '../types/viewer';
import type { ViewerApi } from '../hooks/useViewerSprings';
import { MIN_ZOOM, MAX_ZOOM } from '../types/viewer';

const clamp = (v: number, min: number, max: number) => Math.min(Math.max(v, min), max);

/** Scale a 2D vector by scalar s */
const vScale = (s: number, [x, y]: XYType): XYType => [x * s, y * s];

/** Add two 2D vectors */
const addV = ([x1, y1]: XYType, [x2, y2]: XYType): XYType => [x1 + x2, y1 + y2];

/**
 * Rotate a 2D vector by angle theta (radians).
 * Used so panning feels natural even when the view is rotated —
 * without this, dragging "right" moves you in screen-right regardless of theta.
 */
const vRotate = (theta: number, [x, y]: XYType): XYType => [
  x * Math.cos(theta) - y * Math.sin(theta),
  x * Math.sin(theta) + y * Math.cos(theta),
];

export const degToRad = (deg: number): number => (deg * Math.PI) / 180;

/** Zoom sensitivity multipliers — asymmetric so zooming out feels natural */
const zoomMult = { in: 3e-3, out: 1e-3 };

/**
 * Zoom after a wheel gesture that has scrolled `my` pixels in total since it began
 * (negative = up = zoom in).
 *
 * Zooming out divides rather than multiplies. The old `z * (1 - my * 1e-3)` hit
 * zero once a single gesture passed 1000px — easy with a trackpad fling or a quick
 * run of wheel notches — and the clamp then snapped straight to MIN_ZOOM. Dividing
 * by `1 + my * 1e-3` is the same for small scrolls but only ever approaches zero.
 */
export const wheelZoom = (z: number, my: number): number =>
  my < 0 ? z * (1 - my * zoomMult.in) : z / (1 + my * zoomMult.out);

/**
 * Builds gesture handlers for normal viewer interaction.
 * Returns a handlers object to pass directly to useGesture().
 *
 * Three gestures:
 * - onDrag: pan (mouse drag or single-finger touch)
 * - onWheel: zoom (scroll) or rotate (shift+scroll)
 * - onPinch: pinch-to-zoom + two-finger rotate (touch)
 *
 * The memo pattern: each handler returns a snapshot of state at gesture-start
 * which is passed back as the `memo` arg on subsequent calls. This prevents
 * cumulative drift — we always compute from the snapshot, not the current value.
 */
export function buildGenericHandlers({
  springs,
  api,
  canvasRef,
  setDragging,
  DPR,
  maxZoom = MAX_ZOOM,
}: {
  springs: ViewerSprings;
  api: ViewerApi;
  canvasRef: RefObject<HTMLCanvasElement | null>;
  setDragging: (d: boolean) => void;
  DPR: number;
  /** Upper zoom bound — raised to MAX_ZOOM_DEEP when the viewer is in deep mode */
  maxZoom?: number;
}) {
  const getCanvasHeight = () => canvasRef.current?.height ?? 100;
  const getRealZoom = (z: number) => getCanvasHeight() * z;

  return {
    onDrag: ({
      event,
      down,
      movement,
      pinching,
      cancel,
      memo = { xy: springs.xy.get(), theta: springs.theta.get() },
    }: {
      event?: Event;
      down: boolean;
      movement: XYType;
      pinching?: boolean;
      cancel: () => void;
      memo?: { xy: XYType; theta: number };
    }) => {
      event?.preventDefault();
      // let onPinch handle movement when both gestures fire simultaneously
      if (pinching) { cancel(); return memo; }

      const realZoom = getRealZoom(springs.z.get());
      const [px, py] = vScale(-2 / realZoom, movement);
      const relMove: XYType = [px, -py]; // flip y: screen y is inverted vs fractal y

      api.setXY(addV(memo.xy, vScale(DPR, vRotate(memo.theta, relMove))), down);
      setDragging(down);
      return memo;
    },

    onWheel: ({
      event,
      movement: [, my],
      active,
      shiftKey,
      memo = { z: springs.z.get(), theta: springs.theta.get() },
    }: {
      event?: Event;
      movement: XYType;
      active: boolean;
      shiftKey: boolean;
      memo?: { z: number; theta: number };
    }) => {
      event?.preventDefault();

      if (shiftKey) {
        // shift+scroll → rotate
        api.setTheta(memo.theta + my * 1.5e-3, active);
      } else {
        // scroll up (negative my) = zoom in
        const newZ = wheelZoom(memo.z, my);
        api.setZoom(clamp(newZ, MIN_ZOOM, maxZoom), active);
      }
      return memo;
    },

    onPinch: ({
      event,
      movement: [md, ma],
      first,
      origin,
      memo = {
        xy: springs.xy.get(),
        z: springs.z.get(),
        theta: springs.theta.get(),
        o: [0, 0] as XYType,
      },
    }: {
      event?: Event;
      movement: [number, number];
      first: boolean;
      origin: XYType;
      down: boolean;
      memo?: { xy: XYType; z: number; theta: number; o: XYType };
    }) => {
      event?.preventDefault();
      if (first) memo.o = origin;

      // Exponential zoom formula — feels natural for pinch gestures
      const newZ = clamp(memo.z + md * 1e-2, MIN_ZOOM, maxZoom) ** (1 + md * 1e-3);
      const newZclamped = clamp(newZ, MIN_ZOOM, maxZoom);
      const realZoom = getRealZoom(newZclamped);

      // Pan based on how much the pinch origin has moved
      const [px, py] = vScale(-2 / realZoom, [
        origin[0] - memo.o[0],
        origin[1] - memo.o[1],
      ]);
      const relMove: XYType = [px, -py];

      // Scale by DPR as onDrag does: realZoom is in canvas (device) pixels, but the
      // pinch origin is in CSS pixels. Without it, pinch-panning lagged behind
      // your fingers by the DPR factor whenever the DPR setting was on.
      api.setXY(addV(memo.xy, vScale(DPR, vRotate(memo.theta, relMove))), true);
      api.setZoom(newZclamped, true);
      api.setTheta(memo.theta + degToRad(ma), true);
      return memo;
    },
  };
}

/**
 * Synchronised zoom — used during Tan's theorem animation.
 * Only zoom is passed through (to the align callback), pan/rotate are blocked.
 */
export function buildSynchronisedHandlers({
  springs,
  align,
}: {
  springs: ViewerSprings;
  align: (z: number) => void;
}) {
  return {
    onDrag: ({ event, memo = { xy: springs.xy.get() } }: { event?: Event; memo?: { xy: XYType } }) => {
      event?.preventDefault();
      return memo;
    },
    onWheel: ({
      event,
      movement: [, my],
      shiftKey,
      memo = { z: springs.z.get() },
    }: {
      event?: Event;
      movement: XYType;
      shiftKey: boolean;
      memo?: { z: number };
    }) => {
      event?.preventDefault();
      if (!shiftKey) {
        const newZ = wheelZoom(memo.z, my);
        align(clamp(newZ, MIN_ZOOM, MAX_ZOOM));
      }
      return memo;
    },
    onPinch: ({
      event,
      movement: [md],
      memo = { z: springs.z.get() },
    }: {
      event?: Event;
      movement: [number, number];
      memo?: { z: number };
    }) => {
      event?.preventDefault();
      const newZ = clamp(clamp(memo.z + md * 1e-2, MIN_ZOOM, MAX_ZOOM) ** (1 + md * 1e-3), MIN_ZOOM, MAX_ZOOM);
      align(newZ);
      return memo;
    },
  };
}

/**
 * Frozen — all gestures blocked. Used during guided animation playback.
 * Still calls preventDefault to stop browser default scroll/zoom behaviour.
 */
export function buildFrozenHandlers(springs: ViewerSprings) {
  return {
    onDrag: ({ event, memo = { xy: springs.xy.get() } }: { event?: Event; memo?: { xy: XYType } }) => {
      event?.preventDefault();
      return memo;
    },
    onWheel: ({ event, memo = { z: springs.z.get() } }: { event?: Event; memo?: { z: number } }) => {
      event?.preventDefault();
      return memo;
    },
    onPinch: ({ event, memo = { z: springs.z.get() } }: { event?: Event; memo?: { z: number } }) => {
      event?.preventDefault();
      return memo;
    },
  };
}
