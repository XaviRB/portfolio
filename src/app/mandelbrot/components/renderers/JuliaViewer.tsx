import { useMemo, useRef, useState } from 'react';
import { useGesture } from '@use-gesture/react';
import type { SpringValue } from '@react-spring/web';
import WebGLCanvas from '../canvas/WebGLCanvas';
import { buildGenericHandlers } from '../../lib/gestures';
import juliaShader from '../../shaders/julia';
import Minimap from '../overlay/Minimap';
import type { ViewerSprings, WebGLUniforms, XYType } from '../../types/viewer';
import type { ViewerApi } from '../../hooks/useViewerSprings';
import { Rgb255ColourToFloat } from '../../lib/math';
import { useSettingsStore } from '../../stores/useSettingsStore';
import styles from '../../mandelbrot.module.scss';

interface JuliaViewerProps {
  springs: ViewerSprings;
  api: ViewerApi;
  /**
   * The Mandelbrot viewer's xy spring, passed by reference.
   * The Julia set's `c` parameter (which Julia set to render) is the
   * Mandelbrot's current center position. Passing the SpringValue directly
   * means the rAF loop reads the live animated value every frame —
   * no React state updates, no re-renders, just a .get() call.
   */
  mandelbrotXY: SpringValue<XYType>;
}

export default function JuliaViewer({ springs, api, mandelbrotXY }: JuliaViewerProps) {
  const settings = useSettingsStore((s) => s.settings);
  const DPR = settings.useDPR ? window.devicePixelRatio : 1;

  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [dragging, setDragging] = useState(false);
  const [fps, setFps] = useState('--');

  const fragShader = useMemo(
    () => juliaShader({ maxI: settings.maxI, AA: settings.useAA ? 2 : 1, B: 64 }),
    [settings.maxI, settings.useAA],
  );

  const miniShader = useMemo(
    () => juliaShader({ maxI: settings.maxI, AA: 2, B: 64 }),
    [settings.maxI],
  );

  // c is the Mandelbrot xy spring — Julia reads it live each frame via .get()
  const uniforms: WebGLUniforms = useMemo(() => ({
    xy: springs.xy,
    zoom: springs.z,
    theta: springs.theta,
    maxI: settings.maxI,
    colour: Rgb255ColourToFloat(settings.colour),
    c: mandelbrotXY,
  }), [springs, mandelbrotXY, settings.maxI, settings.colour]);

  useGesture(
    buildGenericHandlers({ springs, api, canvasRef, setDragging, DPR }),
    { target: canvasRef, eventOptions: { passive: false } },
  );

  return (
    <div className={styles.viewer}>
      <WebGLCanvas
        ref={canvasRef}
        u={uniforms}
        fragShader={fragShader}
        setFPS={settings.showFPS ? setFps : undefined}
        DPR={DPR}
        dragging={dragging}
      />
      {settings.showFPS && (
        <div className={styles.fps}>
          {fps} fps
        </div>
      )}
      {settings.showMinimap && (
        <Minimap
          u={uniforms}
          fragShader={miniShader}
          DPR={DPR}
          label="Julia"
          onResetZoom={() => api.setZoom(1, false)}
          onResetRotation={() => api.setTheta(0, false)}
        />
      )}
    </div>
  );
}
