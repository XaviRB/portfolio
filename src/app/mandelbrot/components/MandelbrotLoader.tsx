'use client';

import dynamic from 'next/dynamic';
import styles from '../mandelbrot.module.scss';

/**
 * Loads the explorer in the browser only. It reads `window` while rendering
 * (window size, URL hash, saved settings) and needs WebGL, so there is nothing
 * useful to render on the server. `ssr: false` is only allowed in a Client
 * Component, hence this wrapper around the server-rendered page.
 */
const MandelbrotApp = dynamic(() => import('./MandelbrotApp'), {
  ssr: false,
  loading: () => <div className={styles.loading} aria-busy="true" />,
});

export default function MandelbrotLoader() {
  return <MandelbrotApp />;
}
