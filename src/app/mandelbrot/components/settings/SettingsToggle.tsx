import styles from '../../mandelbrot.module.scss';

interface SettingsToggleProps {
  label: string;
  description?: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
  /** Greys the row out and ignores clicks (the stored value is left as is) */
  disabled?: boolean;
}

/**
 * Accessible toggle switch — a real <button role="switch"> for keyboard and
 * screen reader support, with the track and thumb drawn in CSS.
 */
export default function SettingsToggle({
  label,
  description,
  checked,
  onChange,
  disabled = false,
}: SettingsToggleProps) {
  return (
    <div className={`${styles.toggleRow} ${disabled ? styles.disabled : ''}`}>
      <div className={styles.labelStack}>
        <span className={styles.label}>{label}</span>
        {description && <span className={styles.description}>{description}</span>}
      </div>
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        aria-label={label}
        disabled={disabled}
        onClick={() => onChange(!checked)}
        className={`${styles.switch} ${checked ? styles.checked : ''}`}
      >
        <span className={styles.thumb} />
      </button>
    </div>
  );
}
