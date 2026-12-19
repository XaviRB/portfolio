import styles from '../../mandelbrot.module.scss';

interface SettingsSliderProps {
  label: string;
  description?: string;
  value: number;
  /** Continuous-mode bounds. Ignored when `values` is given. */
  min?: number;
  max?: number;
  step?: number;
  /**
   * Discrete mode: the only values the slider may take.
   *
   * The range input runs over indices rather than the values themselves, so the
   * thumb always lands exactly on an allowed value and the levels sit evenly
   * along the track (the deep-zoom levels run from 64 to 8192, which would
   * otherwise bunch up at the low end). A `value` that isn't in the list
   * positions at the nearest one.
   */
  values?: number[];
  onChange: (value: number) => void;
  formatValue?: (value: number) => string;
}

/** Index of the entry in `values` closest to `value`. */
const nearestIndex = (values: number[], value: number): number =>
  values.reduce(
    (best, level, i) => (Math.abs(level - value) < Math.abs(values[best] - value) ? i : best),
    0,
  );

export default function SettingsSlider({
  label,
  description,
  value,
  min = 0,
  max = 100,
  step = 1,
  values,
  onChange,
  formatValue,
}: SettingsSliderProps) {
  const discrete = values !== undefined && values.length > 0;
  const index = discrete ? nearestIndex(values, value) : 0;

  return (
    <div className={styles.slider}>
      <div className={styles.sliderHeader}>
        <div className={styles.labelStack}>
          <span className={styles.label}>{label}</span>
          {description && <span className={styles.description}>{description}</span>}
        </div>
        <span className={styles.sliderValue}>{formatValue ? formatValue(value) : value}</span>
      </div>
      <input
        type="range"
        aria-label={label}
        min={discrete ? 0 : min}
        max={discrete ? values.length - 1 : max}
        step={discrete ? 1 : step}
        value={discrete ? index : value}
        onChange={(e) =>
          onChange(discrete ? values[Number(e.target.value)] : Number(e.target.value))
        }
        className={styles.range}
      />
    </div>
  );
}
