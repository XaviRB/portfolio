'use client';

import Link from 'next/link';
import { LuArrowLeft } from 'react-icons/lu';
import SettingsPanel from './settings/SettingsPanel';
import ViewerStage from './ViewerStage';
import { useWindowSize } from '../hooks/useWindowSize';
import { useSettingsStore } from '../stores/useSettingsStore';
import { defaultPrecision, deepZoomPrecision } from '../lib/precision';
import styles from '../mandelbrot.module.scss';

/**
 * The explorer itself (v2's App). Browser-only: it reads `window` while
 * rendering and drives WebGL, so it is loaded through MandelbrotLoader with
 * server rendering turned off.
 */
export default function MandelbrotApp() {
  const { w, h } = useWindowSize();
  // Portrait orientation → stack viewers vertically
  const vertical = w < h;

  // Deep zoom drives both the renderer and the number precision. ViewerStage is
  // keyed on it so flipping the toggle fully remounts the spring state — see
  // ViewerStage for why a remount (not an in-place switch) is the clean move.
  const deep = useSettingsStore((s) => s.settings.deepZoom);
  const precision = deep ? deepZoomPrecision : defaultPrecision;

  return (
    <div className={`${styles.root} ${vertical ? styles.vertical : ''}`}>
      <Link href="/work/mandelbrot-maps" className={`${styles.cornerButton} ${styles.backLink}`}>
        <LuArrowLeft size={16} aria-hidden />
        Portfolio
      </Link>
      <SettingsPanel />
      <ViewerStage
        key={deep ? 'deep' : 'normal'}
        precision={precision}
        deep={deep}
        vertical={vertical}
      />
    </div>
  );
}
