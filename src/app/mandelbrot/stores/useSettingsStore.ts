import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import {
  defaultSettings,
  nearestIterationLevel,
  type SettingsState,
} from '../types/settings';

/**
 * Keeps maxI valid for the active mode.
 *
 * Deep zoom takes one of the deep levels (up to 8192) and normal mode a
 * multiple of the slider step up to 1024 — see nearestIterationLevel. Running
 * every write through here means flipping deepZoom either way, moving the
 * slider, and rehydrating an old persisted value (including one saved under
 * the old perfect-square deep levels) all converge on a count the active mode
 * offers.
 */
const normaliseSettings = (s: SettingsState): SettingsState => {
  const maxI = nearestIterationLevel(s.maxI, s.deepZoom);
  return maxI === s.maxI ? s : { ...s, maxI };
};

interface SettingsStore {
  settings: SettingsState;
  updateSetting: <K extends keyof SettingsState>(key: K, value: SettingsState[K]) => void;
  resetSettings: () => void;
}

/**
 * Persisted settings store.
 *
 * Zustand's persist middleware serialises state to localStorage automatically.
 * On page load, saved settings are restored — the user's last configuration
 * is preserved across sessions.
 *
 * Components read settings with: const maxI = useSettingsStore(s => s.settings.maxI)
 * Components update settings with: updateSetting('maxI', 512)
 */
export const useSettingsStore = create<SettingsStore>()(
  persist(
    (set) => ({
      settings: defaultSettings,

      updateSetting: (key, value) =>
        set((state) => ({
          settings: normaliseSettings({ ...state.settings, [key]: value }),
        })),

      resetSettings: () => set({ settings: defaultSettings }),
    }),
    {
      name: 'mandelbrot-maps-settings',
      storage: createJSONStorage(() => localStorage),
      // Fold the persisted settings onto the current defaults rather than
      // replacing them: settings added since the value was written get their
      // default, and a stored maxI that predates deep-zoom snapping is fixed
      // up on load instead of reaching the shader.
      merge: (persisted, current) => {
        const stored = (persisted as { settings?: Partial<SettingsState> } | undefined)
          ?.settings;
        return {
          ...current,
          settings: normaliseSettings({ ...defaultSettings, ...stored }),
        };
      },
    },
  ),
);
