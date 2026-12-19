import { useState } from 'react';
import { LuExternalLink, LuRotateCcw, LuSettings, LuX } from 'react-icons/lu';
import SettingsToggle from './SettingsToggle';
import SettingsSlider from './SettingsSlider';
import ColorPicker from './ColorPicker';
import { useSettingsStore } from '../../stores/useSettingsStore';
import {
  iterationStep,
  maxIterations,
  minIterations,
  deepIterationLevels,
} from '../../types/settings';
import styles from '../../mandelbrot.module.scss';

/**
 * Further reading, shown at the bottom of the panel. Tan Lei's theorem (the
 * Mandelbrot set looks like its Julia sets near Misiurewicz points) has no
 * article of its own, so it links to her biography; the Misiurewicz point
 * article covers the points themselves.
 */
const learnMoreLinks = [
  {
    title: 'Mandelbrot set',
    description: 'The set this explorer draws, and why its edge never runs out of detail',
    href: 'https://en.wikipedia.org/wiki/Mandelbrot_set',
  },
  {
    title: 'Julia set',
    description: "The right-hand viewer: one Julia set for each point you visit",
    href: 'https://en.wikipedia.org/wiki/Julia_set',
  },
  {
    title: "Tan Lei's theorem",
    description: 'Near Misiurewicz points, the Mandelbrot set looks like the matching Julia set',
    href: 'https://en.wikipedia.org/wiki/Tan_Lei',
  },
  {
    title: 'Misiurewicz points',
    description: 'The points behind the Misiurewicz shading setting',
    href: 'https://en.wikipedia.org/wiki/Misiurewicz_point',
  },
  {
    title: 'Plotting algorithms',
    description: 'Smooth colouring, and the perturbation method behind deep zoom',
    href: 'https://en.wikipedia.org/wiki/Plotting_algorithms_for_the_Mandelbrot_set',
  },
];

/**
 * Settings button + slide-out panel. All settings read and write the persisted
 * settings store directly. Sections match v1's groupings — Display, Rendering,
 * Performance — with a Learn more section of further reading at the bottom.
 */
export default function SettingsPanel() {
  const [open, setOpen] = useState(false);
  const { settings, updateSetting, resetSettings } = useSettingsStore();

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className={`${styles.cornerButton} ${styles.settingsButton}`}
        aria-label="Open settings"
        aria-expanded={open}
      >
        <LuSettings size={18} />
      </button>

      {open && <div className={styles.backdrop} onClick={() => setOpen(false)} />}

      <aside
        className={`${styles.panel} ${open ? styles.open : ''}`}
        aria-label="Settings"
        aria-hidden={!open}
        inert={!open}
      >
        <div className={styles.panelHeader}>
          <span className={styles.panelTitle}>Settings</span>
          <div className={styles.panelActions}>
            <button type="button" onClick={resetSettings} className={styles.resetButton}>
              <LuRotateCcw size={12} />
              Reset
            </button>
            <button
              type="button"
              onClick={() => setOpen(false)}
              className={styles.closeButton}
              aria-label="Close settings"
            >
              <LuX size={16} />
            </button>
          </div>
        </div>

        <div className={styles.panelBody}>
          <Section label="Display">
            <SettingsToggle
              label="Crosshair"
              description="Centre marker on Mandelbrot"
              checked={settings.showCrosshair}
              onChange={(v) => updateSetting('showCrosshair', v)}
            />
            <SettingsToggle
              label="Minimap"
              description="Overview per viewer; click to reset zoom"
              checked={settings.showMinimap}
              onChange={(v) => updateSetting('showMinimap', v)}
            />
            <SettingsToggle
              label="Coordinates"
              description="Show and edit the Mandelbrot position"
              checked={settings.showCoordinates}
              onChange={(v) => updateSetting('showCoordinates', v)}
            />
            <SettingsToggle
              label="FPS counter"
              checked={settings.showFPS}
              onChange={(v) => updateSetting('showFPS', v)}
            />
          </Section>

          <Divider />

          <Section label="Rendering">
            {/* Deep zoom goes up to 8192 iterations, on roughly logarithmic
                steps so the low end stays usable; normal mode is a plain range. */}
            <SettingsSlider
              label="Max iterations"
              description={
                settings.deepZoom
                  ? 'Up to 8192 for deep zoom; higher is slower'
                  : 'Higher = more detail, slower'
              }
              value={settings.maxI}
              {...(settings.deepZoom
                ? { values: deepIterationLevels }
                : { min: minIterations, max: maxIterations, step: iterationStep })}
              onChange={(v) => updateSetting('maxI', v)}
            />
            <SettingsToggle
              label="Anti-aliasing"
              description="2× supersampling, halves FPS"
              checked={settings.useAA}
              onChange={(v) => updateSetting('useAA', v)}
            />
            <SettingsToggle
              label="Misiurewicz shading"
              description={
                settings.deepZoom
                  ? 'Not available in deep zoom'
                  : 'Colour by nearest Misiurewicz point'
              }
              checked={settings.shadeMisiurewiczDomains && !settings.deepZoom}
              disabled={settings.deepZoom}
              onChange={(v) => updateSetting('shadeMisiurewiczDomains', v)}
            />
            <ColorPicker
              label="Colour palette"
              value={settings.colour}
              onChange={(v) => updateSetting('colour', v)}
            />
          </Section>

          <Divider />

          <Section label="Performance">
            <SettingsToggle
              label="Device pixel ratio"
              description="Sharper on HiDPI, uses more GPU"
              checked={settings.useDPR}
              onChange={(v) => updateSetting('useDPR', v)}
            />
            <SettingsToggle
              label="Deep zoom"
              description="Zoom past 10⁵ using perturbation theory"
              checked={settings.deepZoom}
              onChange={(v) => updateSetting('deepZoom', v)}
            />
            {/* "Rotate while zooming" (settings.rotateWhileZooming) is hidden until
                Tan's theorem mode is ported: in v1 it only adds a rotation to that
                mode's final animation, so here it would do nothing. The setting
                stays in the store so a saved value survives until then. */}
          </Section>

          <Divider />

          <Section label="Learn more">
            <p className={styles.learnMoreIntro}>
              Curious about the maths behind what you&apos;re seeing? Learn more on Wikipedia:
            </p>
            <ul className={styles.learnMoreList}>
              {learnMoreLinks.map(({ title, description, href }) => (
                <li key={href}>
                  <a
                    href={href}
                    target="_blank"
                    rel="noopener noreferrer"
                    className={styles.learnMoreLink}
                  >
                    <span className={styles.learnMoreTitle}>
                      {title}
                      <LuExternalLink size={12} aria-label="(opens in a new tab)" />
                    </span>
                    <span className={styles.description}>{description}</span>
                  </a>
                </li>
              ))}
            </ul>
          </Section>
        </div>
      </aside>
    </>
  );
}

function Section({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <section className={styles.section}>
      <p className={styles.sectionLabel}>{label}</p>
      {children}
    </section>
  );
}

function Divider() {
  return <div className={styles.divider} />;
}
