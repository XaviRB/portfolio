import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import MandelbrotViewer from './renderers/MandelbrotViewer';
import JuliaViewer from './renderers/JuliaViewer';
import ViewChanger from './overlay/ViewChanger';
import CoordinatesPanel from './overlay/CoordinatesPanel';
import { useSettingsStore } from '../stores/useSettingsStore';
import { useViewerSprings } from '../hooks/useViewerSprings';
import { useHashSync } from '../hooks/useHashSync';
import { defaultMandelbrotStart, defaultJuliaStart } from '../lib/springs';
import { parseViewerStateFromHash } from '../lib/routing';
import { PrecisionFormatterFactory } from '../lib/precision';
import type { PrecisionSpecifier } from '../types/viewer';
import { MAX_ZOOM, MAX_ZOOM_DEEP } from '../types/viewer';

interface ViewerStageProps {
  /** Number precision for the springs + URL hash — differs in deep mode */
  precision: PrecisionSpecifier;
  /** Whether the Mandelbrot viewer renders in deep-zoom mode */
  deep: boolean;
  /** Portrait orientation → stack viewers vertically */
  vertical: boolean;
}

/**
 * Owns the spring state for both viewers and the URL-hash sync.
 *
 * App remounts this component (via a `key` keyed on deep mode) whenever deep
 * zoom toggles. Remounting is deliberate: it recreates the springs with the
 * right precision, rebinds gestures to the freshly-mounted canvas, and swaps
 * the renderer — all atomically. Position is preserved across the remount
 * because useHashSync restores from the current URL hash, which we keep
 * up-to-date on every spring rest.
 */
export default function ViewerStage({ precision, deep, vertical }: ViewerStageProps) {
  const [showMandelbrot, setShowMandelbrot] = useState(true);
  const [showJulia, setShowJulia] = useState(true);
  const showCoordinates = useSettingsStore((s) => s.settings.showCoordinates);

  // Stable onRest forwarded to the latest writeHash via a ref — breaks the
  // chicken-and-egg between springs (need onRest now) and useHashSync (needs
  // the springs). See useHashSync for the two-way sync details.
  const writeHashRef = useRef<() => void>(() => {});
  const onRest = useCallback(() => writeHashRef.current(), []);

  // Seed the springs straight from the URL hash (parsed once at mount). This is
  // what preserves position across a deep-zoom remount: the springs start at the
  // current location, so the first onRest writes it back unchanged instead of
  // clobbering the hash with defaults before useHashSync's restore can run.
  //
  // The Mandelbrot zoom is clamped to this mode's cap: switching deep zoom off at
  // e.g. 1e10 would otherwise restore that zoom into the float32 renderer (blocky)
  // and then snap to MAX_ZOOM on the next scroll.
  const initial = useMemo(() => {
    const parsed = parseViewerStateFromHash();
    const m = parsed['m'] ?? defaultMandelbrotStart;
    return {
      m: { ...m, z: Math.min(m.z, deep ? MAX_ZOOM_DEEP : MAX_ZOOM) },
      // The Julia viewer has no deep mode, so it always takes the normal cap
      j: (() => {
        const j = parsed['j'] ?? defaultJuliaStart;
        return { ...j, z: Math.min(j.z, MAX_ZOOM) };
      })(),
    };
  }, [deep]);

  // Springs live here so both viewers can share the Mandelbrot xy spring:
  // Julia's `c` parameter IS the Mandelbrot's xy spring, so the Julia set
  // updates every frame as you pan the Mandelbrot.
  const mandelbrot = useViewerSprings(initial.m, precision, onRest);
  const julia = useViewerSprings(initial.j, precision, onRest);

  const formatter = useMemo(() => PrecisionFormatterFactory(precision), [precision]);
  const writeHash = useHashSync(mandelbrot.springs, julia.springs, formatter);
  useEffect(() => { writeHashRef.current = writeHash; }, [writeHash]);

  return (
    <>
      {showCoordinates && (
        <CoordinatesPanel
          springs={mandelbrot.springs}
          formatter={formatter}
          maxZoom={deep ? MAX_ZOOM_DEEP : MAX_ZOOM}
        />
      )}

      {showMandelbrot && (
        <MandelbrotViewer
          springs={mandelbrot.springs}
          api={mandelbrot.api}
          deep={deep}
        />
      )}

      <ViewChanger
        vertical={vertical}
        showMandelbrot={showMandelbrot}
        showJulia={showJulia}
        onChangeMandelbrot={setShowMandelbrot}
        onChangeJulia={setShowJulia}
      />

      {showJulia && (
        <JuliaViewer
          springs={julia.springs}
          api={julia.api}
          mandelbrotXY={mandelbrot.springs.xy}
        />
      )}
    </>
  );
}
