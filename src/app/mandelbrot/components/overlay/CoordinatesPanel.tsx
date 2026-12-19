import { useState, type FormEvent } from 'react';
import { animated } from '@react-spring/web';
import type { PrecisionFormatter, ViewerSprings } from '../../types/viewer';
import { MIN_ZOOM } from '../../types/viewer';
import { warpToPoint } from '../../lib/springs';
import styles from '../../mandelbrot.module.scss';

interface CoordinatesPanelProps {
  /** The Mandelbrot viewer's springs — v1 showed and edited the Mandelbrot only */
  springs: ViewerSprings;
  formatter: PrecisionFormatter;
  /** The zoom cap for the current mode (normal or deep) */
  maxZoom: number;
}

type Fields = { x: string; y: string; z: string; theta: string };

/** Zoom gets long in deep mode (1e13 → "10000000000000.00"), so switch notation */
const formatZoom = (z: number, fmt: PrecisionFormatter): string =>
  z < 1e5 ? fmt.toFloatDisplayShort(z) : z.toExponential(3);

const parse = (s: string): number => (s.trim() === '' ? NaN : Number(s));

/**
 * Live readout of the Mandelbrot position, plus a form to jump to one.
 * Ported from v1's CoordinatesCard + ChangeCoordinatesCard.
 *
 * The readout is `animated` text bound to the springs, so it updates every frame
 * without re-rendering React. The form starts from the position at the moment the
 * panel opened; "Use current" refills it. "Go" warps there instantly, and the
 * springs' onRest then writes the new position to the URL hash as usual.
 */
export default function CoordinatesPanel({ springs, formatter, maxZoom }: CoordinatesPanelProps) {
  const current = (): Fields => {
    const [x, y] = springs.xy.get();
    return {
      x: formatter.toFloatDisplayFixed(x),
      y: formatter.toFloatDisplayFixed(y),
      z: formatZoom(springs.z.get(), formatter),
      theta: formatter.toFloatDisplayShort(springs.theta.get()),
    };
  };

  const [fields, setFields] = useState<Fields>(current);

  const values = {
    x: parse(fields.x),
    y: parse(fields.y),
    z: parse(fields.z),
    theta: parse(fields.theta),
  };
  const valid = {
    x: Number.isFinite(values.x),
    y: Number.isFinite(values.y),
    z: Number.isFinite(values.z) && values.z > 0,
    theta: Number.isFinite(values.theta),
  };
  const allValid = valid.x && valid.y && valid.z && valid.theta;

  const onSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!allValid) return;
    warpToPoint(springs, {
      xy: [values.x, values.y],
      z: Math.min(Math.max(values.z, MIN_ZOOM), maxZoom),
      theta: values.theta,
    });
  };

  const field = (key: keyof Fields, label: string) => (
    <label className={styles.field}>
      <span className={styles.fieldLabel}>{label}</span>
      <input
        type="text"
        inputMode="decimal"
        spellCheck={false}
        value={fields[key]}
        onChange={(e) => setFields((f) => ({ ...f, [key]: e.target.value }))}
        aria-invalid={!valid[key]}
        aria-label={label === 'θ' ? 'theta' : label}
        className={`${styles.fieldInput} ${valid[key] ? '' : styles.invalid}`}
      />
    </label>
  );

  return (
    <div className={styles.coordinates}>
      <p className={styles.coordinatesHeading}>
        Mandelbrot
      </p>

      <dl className={styles.readout}>
        <dt>x</dt>
        <animated.dd>
          {springs.xy.to((x) => formatter.toFloatDisplayFixed(x))}
        </animated.dd>
        <dt>y</dt>
        <animated.dd>
          {springs.xy.to((_, y) => formatter.toFloatDisplayFixed(y))}
        </animated.dd>
        <dt>zoom</dt>
        <animated.dd>
          {springs.z.to((z) => formatZoom(z, formatter))}
        </animated.dd>
        <dt>θ</dt>
        <animated.dd>
          {springs.theta.to((t) => formatter.toFloatDisplayShort(t))}
        </animated.dd>
      </dl>

      <form onSubmit={onSubmit} className={styles.warpForm}>
        {field('x', 'x')}
        {field('y', 'y')}
        {field('z', 'z')}
        {field('theta', 'θ')}
        <div className={styles.warpActions}>
          <button
            type="button"
            onClick={() => setFields(current())}
            className={styles.warpButton}
          >
            Use current
          </button>
          <button
            type="submit"
            disabled={!allValid}
            className={styles.goButton}
          >
            Go
          </button>
        </div>
      </form>
    </div>
  );
}
