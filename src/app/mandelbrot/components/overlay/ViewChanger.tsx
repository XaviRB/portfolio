import { LuChevronDown, LuChevronLeft, LuChevronRight, LuChevronUp } from 'react-icons/lu';
import styles from '../../mandelbrot.module.scss';

interface ViewChangerProps {
  vertical: boolean;
  showMandelbrot: boolean;
  showJulia: boolean;
  onChangeMandelbrot: (show: boolean) => void;
  onChangeJulia: (show: boolean) => void;
}

/**
 * Two buttons sitting between the viewers to show/hide each one.
 *
 * Button logic (matches v1):
 * - Top/Right button: always show Mandelbrot, toggle Julia
 * - Bottom/Left button: always show Julia, toggle Mandelbrot
 * At least one viewer is always visible.
 */
export default function ViewChanger({
  vertical,
  showMandelbrot,
  showJulia,
  onChangeMandelbrot,
  onChangeJulia,
}: ViewChangerProps) {
  const mButton = (
    <button
      type="button"
      className={styles.viewChangerButton}
      onClick={() => {
        onChangeMandelbrot(true);
        onChangeJulia(!showMandelbrot);
      }}
      aria-label="Toggle Mandelbrot viewer"
    >
      {vertical ? <LuChevronUp size={16} /> : <LuChevronRight size={16} />}
    </button>
  );

  const jButton = (
    <button
      type="button"
      className={styles.viewChangerButton}
      onClick={() => {
        onChangeJulia(true);
        onChangeMandelbrot(!showJulia);
      }}
      aria-label="Toggle Julia viewer"
    >
      {vertical ? <LuChevronDown size={16} /> : <LuChevronLeft size={16} />}
    </button>
  );

  return (
    <div className={`${styles.viewChanger} ${vertical ? styles.vertical : ''}`}>
      {vertical ? mButton : jButton}
      {vertical ? jButton : mButton}
    </div>
  );
}
