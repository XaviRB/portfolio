import { useMemo, useRef, useState } from 'react';
import { useGesture } from '@use-gesture/react';
import WebGLCanvas from '../canvas/WebGLCanvas';
import WebGLCanvasDeep from '../canvas/WebGLCanvasDeep';
import { buildGenericHandlers } from '../../lib/gestures';
import mandelbrotShader from '../../shaders/mandelbrot';
import mandelbrotShaderDeep from '../../shaders/mandelbrotDeep';
import misiurewiczDomainsShader from '../../shaders/misiurewiczDomains';
import Minimap from '../overlay/Minimap';
import type { ViewerSprings, WebGLUniforms } from '../../types/viewer';
import { MAX_ZOOM, MAX_ZOOM_DEEP } from '../../types/viewer';
import type { ViewerApi } from '../../hooks/useViewerSprings';
import { Rgb255ColourToFloat } from '../../lib/math';
import { useSettingsStore } from '../../stores/useSettingsStore';
import styles from '../../mandelbrot.module.scss';

interface MandelbrotViewerProps {
  springs: ViewerSprings;
  api: ViewerApi;
  /**
   * Deep-zoom mode. When true we render WebGLCanvasDeep (perturbation theory,
   * CPU reference orbit) and lift the zoom clamp to MAX_ZOOM_DEEP. This prop is
   * stable for the component's lifetime — App remounts the viewer when it flips,
   * so the canvas/gesture binding/precision all swap together cleanly.
   */
  deep?: boolean;
}

export default function MandelbrotViewer({ springs, api, deep = false }: MandelbrotViewerProps) {
  const settings = useSettingsStore((s) => s.settings);
  const DPR = settings.useDPR ? window.devicePixelRatio : 1;

  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [dragging, setDragging] = useState(false);
  const [fps, setFps] = useState('--');

  const Canvas = deep ? WebGLCanvasDeep : WebGLCanvas;

  // Domain shading has no deep-zoom version, so deep mode ignores it (the
  // settings panel disables the toggle there too).
  const domains = settings.shadeMisiurewiczDomains && !deep;

  const fragShader = useMemo(() => {
    const shader = deep
      ? mandelbrotShaderDeep
      : domains
        ? misiurewiczDomainsShader
        : mandelbrotShader;
    return shader(
      { maxI: settings.maxI, AA: settings.useAA ? 2 : 1, B: 64 },
      settings.showCrosshair,
    );
  }, [deep, domains, settings.maxI, settings.useAA, settings.showCrosshair]);

  // The minimap always uses the float32 shader: at its fixed 0.95 zoom there's
  // nothing for deep mode to add. It mirrors domain shading so the two match.
  const miniShader = useMemo(
    () => (domains ? misiurewiczDomainsShader : mandelbrotShader)(
      { maxI: settings.maxI, AA: 2, B: 64 },
      settings.showCrosshair,
      { stroke: 1, radius: 30 },
    ),
    [domains, settings.maxI, settings.showCrosshair],
  );

  const uniforms: WebGLUniforms = useMemo(() => ({
    xy: springs.xy,
    zoom: springs.z,
    theta: springs.theta,
    maxI: settings.maxI,
    colour: Rgb255ColourToFloat(settings.colour),
  }), [springs, settings.maxI, settings.colour]);

  useGesture(
    buildGenericHandlers({
      springs, api, canvasRef, setDragging, DPR,
      maxZoom: deep ? MAX_ZOOM_DEEP : MAX_ZOOM,
    }),
    { target: canvasRef, eventOptions: { passive: false } },
  );

  return (
    <div className={styles.viewer}>
      <Canvas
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
          label="Mandelbrot"
          onResetZoom={() => api.setZoom(1, false)}
          onResetRotation={() => api.setTheta(0, false)}
        />
      )}
    </div>
  );
}
