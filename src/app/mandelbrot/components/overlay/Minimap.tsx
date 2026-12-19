import { useRef } from 'react';
import { animated } from '@react-spring/web';
import WebGLCanvas from '../canvas/WebGLCanvas';
import type { WebGLUniforms } from '../../types/viewer';
import styles from '../../mandelbrot.module.scss';

/** Fixed zoom the minimap renders at — just under 1× so the whole set fits */
const MINIMAP_ZOOM = 0.95;

interface MinimapProps {
  /** The parent viewer's uniforms — same position, rotation, colour and c */
  u: WebGLUniforms;
  fragShader: string;
  DPR: number;
  /** Which viewer this belongs to, for the accessible labels */
  label: string;
  onResetZoom: () => void;
  onResetRotation: () => void;
}

/**
 * Overview in the bottom-left corner of a viewer, ported from v1.
 *
 * Renders the viewer's current position and rotation at a fixed zoom of 0.95,
 * so you can see where you are while zoomed in. Clicking it resets the viewer's
 * zoom to 1×. The compass on its corner shows which way is "up" in the complex
 * plane; clicking it resets the rotation.
 *
 * Both follow the springs without re-rendering React: the canvas reads them in
 * its rAF loop, and the compass needle is an `animated` element bound to theta.
 */
export default function Minimap({
  u,
  fragShader,
  DPR,
  label,
  onResetZoom,
  onResetRotation,
}: MinimapProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  return (
    <div className={styles.minimap}>
      <button
        type="button"
        onClick={onResetZoom}
        aria-label={`${label} minimap: reset zoom to 1×`}
        title="Reset zoom to 1×"
        className={styles.minimapButton}
      >
        <WebGLCanvas
          ref={canvasRef}
          u={u}
          fragShader={fragShader}
          DPR={DPR}
          zoomOverride={MINIMAP_ZOOM}
          style={{ cursor: 'pointer', display: 'block' }}
        />
      </button>

      <button
        type="button"
        onClick={onResetRotation}
        aria-label={`${label}: reset rotation`}
        title="Reset rotation"
        className={styles.compass}
      >
        {/* The plane's +y axis appears on screen rotated clockwise by theta */}
        <animated.div
          className={styles.needle}
          style={{ transform: u.theta.to((t) => `rotate(${t}rad)`) }}
        >
          <div className={styles.needleNorth} />
          <div className={styles.needleSouth} />
        </animated.div>
      </button>
    </div>
  );
}
