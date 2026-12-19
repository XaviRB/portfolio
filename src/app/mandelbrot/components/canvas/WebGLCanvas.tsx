import React, { useCallback, useEffect, useLayoutEffect, useRef } from 'react';
import * as twgl from 'twgl.js';
import { deleteProgramAndShaders } from '../../lib/webgl';
import type { WebGLUniforms } from '../../types/viewer';
import { fullscreenVertexArray, fullVertexShader } from '../../shaders/vertex';

export interface WebGLCanvasProps {
  /** Live spring values — read via .get() each frame, never trigger re-renders */
  u: WebGLUniforms;
  /** GLSL fragment shader source. Changing this triggers a GPU recompile. */
  fragShader: string;
  /** FPS setter — optional, only wired up on the main viewer, not minimaps */
  setFPS?: React.Dispatch<React.SetStateAction<string>>;
  /** Device pixel ratio — multiplied into canvas resolution */
  DPR: number;
  /** Changes cursor to grabbing when true */
  dragging?: boolean;
  /** Fixed zoom override — used by MinimapCanvas to stay at zoom 0.95 */
  zoomOverride?: number;
  id?: string;
  className?: string;
  style?: React.CSSProperties;
}

/**
 * Core WebGL rendering component.
 *
 * Architecture note — why this component doesn't cause re-renders at 60fps:
 *
 * The rAF loop reads spring values via u.xy.get(), u.zoom.get() etc. directly
 * inside the loop callback. These are reads on stable SpringValue objects —
 * they bypass React entirely. React only gets involved when:
 *   - fragShader changes (shader recompile via useEffect)
 *   - DPR changes (resize behaviour changes)
 *   - The component mounts/unmounts
 *
 * The uRef pattern below ensures the render loop always has the latest uniforms
 * without needing u in its dependency array (which would restart the loop on
 * every parent render).
 */
const WebGLCanvas = React.forwardRef<HTMLCanvasElement, WebGLCanvasProps>(
  ({ u, fragShader, setFPS, DPR, dragging, zoomOverride, id, className, style }, ref) => {
    const canvasRef = ref as React.MutableRefObject<HTMLCanvasElement>;

    const gl = useRef<WebGLRenderingContext | null>(null);
    const rafRef = useRef<number>(0);
    const bufferInfo = useRef<twgl.BufferInfo | null>(null);
    const programInfo = useRef<twgl.ProgramInfo | null>(null);

    // uRef: always points to the latest uniforms without making render() depend on u.
    // useLayoutEffect updates it synchronously before the browser paints.
    const uRef = useRef(u);
    useLayoutEffect(() => { uRef.current = u; });

    const setupCanvas = useCallback(() => {
      // Guard: React 18 strict mode invokes effects twice in development.
      // Without this guard, the second call gets a null context (already taken).
      if (gl.current) return;
      gl.current = canvasRef.current.getContext('webgl');
      console.debug('WebGL context created');
    }, [canvasRef]);

    // Latest fragment shader source, so a context restore can recompile it
    const fragShaderRef = useRef(fragShader);

    // (Re)build the GPU program for the current shader. This happens when maxI,
    // AA, the crosshair or domain shading change — intentionally expensive, but
    // once per settings change, not per frame. Deletes the program it replaces
    // (each change used to leave the old one in GPU memory) and builds the quad
    // buffer only when there isn't one yet.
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
      programInfo.current = twgl.createProgramInfo(ctx, [fullVertexShader, fragShaderRef.current]);
      console.debug('Fragment shader compiled');
    }, []);

    useEffect(() => {
      setupCanvas();
      const canvas = canvasRef.current;

      // A lost context takes the program and buffer with it. Drop the handles
      // (they can't be deleted any more) so nothing draws until the restore, then
      // rebuild both. Previously the restore only re-fetched the context, so the
      // canvas stayed black.
      const onContextLost = (e: Event) => {
        e.preventDefault();
        console.error('WebGL context lost');
        programInfo.current = null;
        bufferInfo.current = null;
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

    // Recompile whenever the fragment shader source changes
    useEffect(() => {
      fragShaderRef.current = fragShader;
      compile();
    }, [fragShader, compile]);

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
      ctx.viewport(0, 0, canvasRef.current.width, canvasRef.current.height);

      const { xy, zoom, theta, maxI, colour, c } = uRef.current;

      const uniforms = {
        resolution: [canvasRef.current.width, canvasRef.current.height],
        u_zoom: zoomOverride ?? zoom.get(),
        u_xy: xy.get(),
        u_theta: theta.get(),
        u_maxI: maxI,
        u_colour: colour,
        u_c: c ? c.get() : [0, 0],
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
      return () => cancelAnimationFrame(rafRef.current);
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

WebGLCanvas.displayName = 'WebGLCanvas';
export default WebGLCanvas;
