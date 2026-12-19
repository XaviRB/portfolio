import { useCallback, useRef } from 'react';
import type { ViewerSprings, PrecisionFormatter } from '../types/viewer';
import { ViewerURLManager, replaceHash } from '../lib/routing';

/**
 * Two-way sync between the viewers and the URL hash (#/m@x,y,z,θ/j@x,y,z,θ).
 *
 *  - Reading: ViewerStage seeds the springs from the hash at mount (clamping the
 *    zoom to the current mode's cap), so there is nothing to restore here. This
 *    hook used to also warp both viewers to the raw hash after mount, which
 *    undid that clamp.
 *  - Writing: on every spring rest, read the live spring values and rewrite the
 *    full hash.
 *
 * The returned `writeHash` is a stable callback. It's wired into each viewer's
 * spring `onRest` (via App → useViewerSprings) so a settled pan/zoom/rotate
 * persists to the address bar. Spring values are read with .get() — this hook
 * never puts them in React state, so it doesn't re-render at 60fps.
 */
export function useHashSync(
  mandelbrot: ViewerSprings,
  julia: ViewerSprings,
  formatter: PrecisionFormatter,
): () => void {
  // One manager for the component's lifetime; writeHash overwrites both of its
  // viewers from the live springs before every write.
  const managerRef = useRef<ViewerURLManager | null>(null);
  if (managerRef.current === null) managerRef.current = new ViewerURLManager();

  // Read live spring values and rewrite the whole hash. Always writes both
  // segments so the URL is a complete snapshot regardless of which viewer moved.
  const writeHash = useCallback(() => {
    const mgr = managerRef.current!;
    mgr.updateFromViewers(
      { xy: mandelbrot.xy.get(), z: mandelbrot.z.get(), theta: mandelbrot.theta.get() },
      { xy: julia.xy.get(), z: julia.z.get(), theta: julia.theta.get() },
      formatter,
    );
    replaceHash(mgr.asFullHashURL());
  }, [mandelbrot, julia, formatter]);

  return writeHash;
}
