import { Double } from 'double.js';
import React, { useCallback, useEffect, useLayoutEffect, useRef } from 'react';
import * as twgl from 'twgl.js';
import { deleteProgramAndShaders } from '../../lib/webgl';
import type { XYType } from '../../types/viewer';
import { fullscreenVertexArray } from '../../shaders/vertex';
import { mandelbrotDeepVert } from '../../shaders/mandelbrotDeep';
import type { OrbitRequest, OrbitResponse } from '../../lib/orbit.worker';
import type { WebGLCanvasProps } from './WebGLCanvas';

/**
 * Deep zoom WebGL canvas using perturbation theory.
 *
 * Why perturbation theory is needed:
 * Standard float64 has ~15 significant digits. At zoom 10^13, a single pixel
 * is ~10^-13 wide. The difference between adjacent pixels is smaller than
 * float64 can represent, so everything looks the same (precision collapse).
 *
 * Solution: compute a high-precision "reference orbit" in JS using double.js
 * (~31 digits). The GPU then only computes the small *perturbation* (delta)
 * from that reference — these tiny deltas fit in float32.
 *
 * The reference orbit is packed into a texture and passed to the GPU as orbittex.
 * It is computed in a Web Worker (lib/orbit.worker.ts) so the search never blocks
 * the main thread; the canvas renders against the last orbit until a new one lands.
 */
const WebGLCanvasDeep = React.forwardRef<HTMLCanvasElement, WebGLCanvasProps>(
  ({ u, fragShader, setFPS, DPR, dragging, zoomOverride, id, className, style }, ref) => {
    const canvasRef = ref as React.MutableRefObject<HTMLCanvasElement>;

    const gl = useRef<WebGLRenderingContext | null>(null);
    const rafRef = useRef<number>(0);
    const bufferInfo = useRef<twgl.BufferInfo | null>(null);
    const programInfo = useRef<twgl.ProgramInfo | null>(null);
    // Holds the orbit texture across frames so each frame can free the previous
    // one — without this, createTexture() leaks a GPU texture every single frame.
    const orbitTex = useRef<WebGLTexture | null>(null);
    // Caches the reference orbit's origin + texture dimensions. We only refresh
    // this when the view settles at a new place (see render); the per-frame
    // center/size are derived cheaply from the live view against this origin, so
    // motion never pays the orbit-recompute cost.
    const orbitCache = useRef<{
      key: string;
      texsize: number;
      origin: { x: Double; y: Double };
    } | null>(null);

    // The worker that computes reference orbits, and the one request in flight
    // (if any). Only one runs at a time: when it returns, the next settled frame
    // compares keys and asks again if the view has moved on since.
    const worker = useRef<Worker | null>(null);
    const pending = useRef<{ id: number; key: string } | null>(null);
    const nextJobId = useRef(0);

    const uRef = useRef(u);
    useLayoutEffect(() => { uRef.current = u; });

    useEffect(() => {
      const w = new Worker(new URL('../../lib/orbit.worker.ts', import.meta.url), { type: 'module' });
      worker.current = w;

      w.onmessage = (e: MessageEvent<OrbitResponse>) => {
        const job = pending.current;
        // Ignore anything but the reply to the request we're waiting on
        if (!job || job.id !== e.data.id) return;
        pending.current = null;

        const ctx = gl.current;
        if (!ctx) return;
        const { data, texsize, origin } = e.data;

        // Free the previous texture first: createTexture allocates a fresh one.
        if (orbitTex.current) ctx.deleteTexture(orbitTex.current);
        // width/height are explicit: left to guess, twgl turns a non-square
        // orbit length into an N×1 strip that the shader then misreads.
        //
        // twgl.getContext prefers WebGL2, which rejects an unsized RGBA texture
        // with FLOAT data ("Invalid internal format") — it needs the sized
        // RGBA32F. WebGL1 takes unsized RGBA plus OES_texture_float, which twgl
        // enables. Without this the upload failed and deep zoom drew a flat
        // colour (v1 had the same call). `auto: false` stops twgl generating
        // mipmaps, which float textures don't support and NEAREST doesn't need.
        orbitTex.current = twgl.createTexture(ctx, {
          internalFormat: twgl.isWebGL2(ctx) ? (ctx as WebGL2RenderingContext).RGBA32F : ctx.RGBA,
          format: ctx.RGBA,
          type: ctx.FLOAT,
          minMag: ctx.NEAREST,
          wrap: ctx.CLAMP_TO_EDGE,
          auto: false,
          width: texsize,
          height: texsize,
          src: data,
        });
        orbitCache.current = {
          key: job.key,
          texsize,
          origin: { x: new Double(origin.x), y: new Double(origin.y) },
        };
      };
      w.onerror = (err) => {
        console.error('Reference orbit worker failed', err);
        pending.current = null;
      };

      return () => {
        w.terminate();
        worker.current = null;
        pending.current = null;
      };
    }, []);

    const setupCanvas = useCallback(() => {
      if (gl.current) return;
      gl.current = twgl.getContext(canvasRef.current, { antialias: false, depth: false });
      console.debug('WebGL deep context created');
    }, [canvasRef]);

    // Latest fragment shader source, so a context restore can recompile it
    const fragShaderRef = useRef(fragShader);

    // (Re)build the GPU program for the current shader. Deletes the program it
    // replaces — each settings change used to leave the old one in GPU memory —
    // and builds the quad buffer only when there isn't one yet.
    const compile = useCallback(() => {
      const ctx = gl.current;
      if (!ctx) return;
      if (programInfo.current) deleteProgramAndShaders(ctx, programInfo.current.program);
      // Null during the rebuild so the render loop skips a frame rather than
      // drawing with a deleted program
      programInfo.current = null;
      if (!bufferInfo.current) {
        bufferInfo.current = twgl.createBufferInfoFromArrays(ctx, fullscreenVertexArray);
      }
      programInfo.current = twgl.createProgramInfo(ctx, [mandelbrotDeepVert, fragShaderRef.current]);
      console.debug('Deep fragment shader compiled');
    }, []);

    useEffect(() => {
      setupCanvas();
      const canvas = canvasRef.current;

      // A lost context takes every GPU resource with it. Drop our handles (they
      // can't be deleted any more) so nothing draws until the restore, then
      // rebuild: program and buffer here, and the orbit texture by clearing the
      // cache so the next frame asks the worker for a fresh orbit. Previously the
      // restore only re-fetched the context, so the canvas stayed black.
      const onContextLost = (e: Event) => {
        e.preventDefault();
        console.error('WebGL context lost');
        programInfo.current = null;
        bufferInfo.current = null;
        orbitTex.current = null;
        orbitCache.current = null;
        pending.current = null;
      };
      const onContextRestored = () => {
        console.error('WebGL context restored — reinitialising');
        gl.current = null;
        setupCanvas();
        compile();
      };

      canvas.addEventListener('webglcontextlost', onContextLost);
      canvas.addEventListener('webglcontextrestored', onContextRestored);
      return () => {
        canvas.removeEventListener('webglcontextlost', onContextLost);
        canvas.removeEventListener('webglcontextrestored', onContextRestored);
      };
    }, [canvasRef, setupCanvas, compile]);

    useEffect(() => {
      fragShaderRef.current = fragShader;
      compile();
    }, [fragShader, compile]);

    // The reference-orbit math (calcOrbit / searchOrigin / packOrbit) lives in
    // ../../lib/deepOrbit as pure, unit-tested functions, run by ../../lib/orbit.worker.

    const fpsFrames = useRef(0);
    const fpsElapsed = useRef(0);
    const fpsThen = useRef(0);
    const FPS_INTERVAL = 1000;

    // Draws one frame. Everything it needs comes from stable refs or the current
    // props closure — spring values through uRef — so it never reads React state.
    const render = (time: number) => {
      const ctx = gl.current;
      const prog = programInfo.current;
      const buff = bufferInfo.current;

      // Skip this frame if the context or program isn't ready yet — the loop
      // below schedules the next one either way.
      if (!ctx || !prog || !buff) return;

      twgl.resizeCanvasToDisplaySize(canvasRef.current, DPR);
      ctx.viewport(0, 0, ctx.canvas.width, ctx.canvas.height);

      const { xy, zoom, theta, colour } = uRef.current;
      const [x, y] = xy.get() as XYType;
      const currentZoom = zoomOverride ?? zoom.get();

      const w = ctx.canvas.width, h = ctx.canvas.height;
      const maxI = uRef.current.maxI;

      // Per-frame view geometry — cheap. "size" = units from canvas centre to edge
      // in fractal space; pixelsize feeds the shader's anti-alias offsets.
      const scale = 1 / (currentZoom * h);
      const size: [number, number] = [w * scale, h * scale];
      const [hx, hy] = size;
      const pixelsize = [hy, hy].map((i) => i / w);

      // The reference orbit (the ~thousands of double.js calcs) is only recomputed
      // when the view has SETTLED at a new location, and then in the worker. While
      // a spring is animating — or a new orbit is still being computed — we reuse
      // the cached one and just update `center`/`size` each frame, so panning and
      // zooming stay live. The image renders against the nearby reference during
      // motion and sharpens once the new orbit arrives.
      const key = `${x},${y},${currentZoom},${w},${h},${maxI}`;
      const settled = xy.idle && zoom.idle;

      const cache = orbitCache.current;
      const stale = !cache || !orbitTex.current || (settled && cache.key !== key);

      if (stale && worker.current && !pending.current) {
        const id = ++nextJobId.current;
        pending.current = { id, key };
        const request: OrbitRequest = { id, x: [x, 0], y: [y, 0], hx, hy, maxI };
        worker.current.postMessage(request);
      }

      // Nothing to render against until the first orbit arrives
      if (!cache || !orbitTex.current) return;

      // Delta of the view centre from the cached reference origin — computed every
      // frame in double precision so the image tracks live panning/zooming without
      // recomputing the orbit.
      const center = [
        new Double(x).sub(cache.origin.x).toNumber(),
        new Double(y).sub(cache.origin.y).toNumber(),
      ];

      const uniforms = {
        resolution: [w, h],
        u_zoom: currentZoom,
        u_xy: [x, y],
        u_theta: theta.get(),
        u_colour: colour,
        orbittex: orbitTex.current,
        texsize: cache.texsize,
        size,
        pixelsize,
        center,
      };

      ctx.useProgram(prog.program);
      twgl.setBuffersAndAttributes(ctx, prog, buff);
      twgl.setUniforms(prog, uniforms);
      twgl.drawBufferInfo(ctx, buff);

      if (setFPS !== undefined) {
        fpsFrames.current++;
        fpsElapsed.current += time - fpsThen.current;
        fpsThen.current = time;
        if (fpsElapsed.current >= FPS_INTERVAL) {
          setFPS((fpsFrames.current * (FPS_INTERVAL / fpsElapsed.current)).toFixed(1));
          fpsFrames.current = 0;
          fpsElapsed.current -= FPS_INTERVAL;
        }
      }
    };

    // renderRef mirrors the latest render function so the rAF loop below can be a
    // mount-once effect: each frame calls the current closure, without `render`
    // being a dependency of the loop (which would tear the chain down and restart
    // it on every prop change). Same pattern as uRef above.
    const renderRef = useRef(render);
    useLayoutEffect(() => { renderRef.current = render; });

    useEffect(() => {
      const loop = (time: number) => {
        renderRef.current(time);
        rafRef.current = requestAnimationFrame(loop);
      };
      rafRef.current = requestAnimationFrame(loop);
      return () => {
        cancelAnimationFrame(rafRef.current);
        // Release the orbit texture when the deep canvas unmounts (e.g. toggling
        // deep mode off) so we don't strand GPU memory.
        if (gl.current && orbitTex.current) {
          gl.current.deleteTexture(orbitTex.current);
          orbitTex.current = null;
        }
      };
    }, []);

    return (
      <canvas
        ref={ref}
        id={id}
        className={className}
        style={{ cursor: dragging ? 'grabbing' : 'grab', width: '100%', height: '100%', ...style }}
      />
    );
  },
);

WebGLCanvasDeep.displayName = 'WebGLCanvasDeep';
export default WebGLCanvasDeep;
