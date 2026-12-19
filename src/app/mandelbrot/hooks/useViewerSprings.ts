import { useCallback } from 'react';
import { useSpring } from '@react-spring/web';
import type { ViewerLocation, ViewerSprings, XYType, ZoomType, ThetaType } from '../types/viewer';
import type { PrecisionSpecifier } from '../types/viewer';
import { springConfigs } from '../lib/springs';

export interface ViewerApi {
  setXY: (xy: XYType, down: boolean) => void;
  setZoom: (z: ZoomType, down: boolean) => void;
  setTheta: (theta: ThetaType, down: boolean) => void;
}

export interface ViewerControls {
  springs: ViewerSprings;
  api: ViewerApi;
}

/**
 * Creates the three spring systems for a single viewer (xy, zoom, rotation).
 *
 * Why three separate springs instead of one?
 * Each axis has different physics — xy needs tight tracking with slow decay,
 * zoom needs a snappier feel, rotation needs moderate stiffness.
 * Separate springs let us configure each independently.
 *
 * The returned springs are stable SpringValue references — the same objects
 * for the component's lifetime. This means they can be passed as props to
 * child components that read them via .get() in rAF loops without causing
 * re-renders when animated values change.
 */
export function useViewerSprings(
  start: ViewerLocation,
  precision: PrecisionSpecifier,
  onRest?: () => void,
): ViewerControls {
  const conf = springConfigs(precision);

  // onRest is attached at spring creation so it persists as a default across
  // every imperative api.start() call (gestures don't re-pass it). It fires
  // whenever a spring settles — that's our cue to write the URL hash.
  const [xyValues, xyApi] = useSpring(() => ({
    xy: start.xy,
    config: conf.default.xy,
    onRest,
  }));

  const [zoomValues, zoomApi] = useSpring(() => ({
    z: start.z,
    config: conf.default.zoom,
    onRest,
  }));

  const [rotValues, rotApi] = useSpring(() => ({
    theta: start.theta,
    config: conf.default.rot,
    onRest,
  }));

  const springs: ViewerSprings = {
    xy: xyValues.xy,
    z: zoomValues.z,
    theta: rotValues.theta,
  };

  const setXY = useCallback((xy: XYType, down: boolean) => {
    const c = springConfigs(precision);
    xyApi.start({ xy, config: down ? c.user.xy : c.default.xy, immediate: false });
  }, [xyApi, precision]);

  const setZoom = useCallback((z: ZoomType, down: boolean) => {
    const c = springConfigs(precision);
    zoomApi.start({ z, config: down ? c.user.zoom : c.default.zoom, immediate: false });
  }, [zoomApi, precision]);

  const setTheta = useCallback((theta: ThetaType, down: boolean) => {
    const c = springConfigs(precision);
    rotApi.start({ theta, config: down ? c.user.rot : c.default.rot, immediate: false });
  }, [rotApi, precision]);

  return { springs, api: { setXY, setZoom, setTheta } };
}
