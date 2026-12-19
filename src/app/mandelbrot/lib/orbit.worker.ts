import { Double } from 'double.js';
import { calcOrbit, packOrbit, searchOrigin } from './deepOrbit';

/**
 * Reference-orbit worker for deep zoom.
 *
 * searchOrigin + calcOrbit can run to thousands of double.js orbit evaluations
 * (repeat × (n+1)² × maxI). Run on the main thread, that froze the page every
 * time the view settled. Here it runs off-thread; the canvas keeps rendering
 * against the previous orbit until the new one arrives.
 *
 * Doubles don't survive structured cloning as Doubles, so they cross the
 * boundary as `[hi, lo]` pairs, which reconstruct exactly.
 */

export interface OrbitRequest {
  id: number;
  /** View centre and half-extents in fractal units, as [hi, lo] pairs */
  x: [number, number];
  y: [number, number];
  hx: number;
  hy: number;
  maxI: number;
}

export interface OrbitResponse {
  id: number;
  data: Float32Array;
  texsize: number;
  origin: { x: [number, number]; y: [number, number] };
}

self.onmessage = (e: MessageEvent<OrbitRequest>) => {
  const { id, x, y, hx, hy, maxI } = e.data;
  const origin = searchOrigin(
    { x: new Double(x), y: new Double(y), hx: new Double(hx), hy: new Double(hy) },
    maxI,
  );
  const [orbit] = calcOrbit(origin, maxI);
  const { data, texsize } = packOrbit(orbit);

  const response: OrbitResponse = {
    id,
    data,
    texsize,
    origin: { x: [origin.x.hi, origin.x.lo], y: [origin.y.hi, origin.y.lo] },
  };
  // Transfer the buffer rather than copying it. (The app's tsconfig uses the DOM
  // lib, where `self` is typed as Window, so narrow it to the worker signature.)
  (self as unknown as { postMessage(msg: OrbitResponse, transfer: Transferable[]): void })
    .postMessage(response, [data.buffer]);
};
