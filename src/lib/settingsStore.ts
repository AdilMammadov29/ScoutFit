import { create } from 'zustand';

export interface UserSettings {
  theme: 'dark' | 'light';
  voiceFeedback: boolean;
  haptics: boolean;
  livePolyline: boolean;
  offlineSync: boolean;
  /** Android: arka planda adım sayma (foreground service) */
  stepTracking: boolean;
  /** Adım hedefi ve dinlenme sayacı bildirimleri */
  notifications: boolean;
  /** Uyarılarda kısa ses ve titreşim */
  alertSound: boolean;
}

interface SettingsState {
  settings: UserSettings;
  updateSetting: <K extends keyof UserSettings>(key: K, value: UserSettings[K]) => void;
  setTheme: (theme: 'dark' | 'light') => void;
}

const DEFAULT_SETTINGS: UserSettings = {
  theme: 'dark',
  voiceFeedback: true,
  haptics: true,
  livePolyline: true,
  offlineSync: true,
  stepTracking: true,
  notifications: false,
  alertSound: true,
};

function applyDOMTheme(theme: 'dark' | 'light') {
  if (typeof document === 'undefined') return;
  const root = document.documentElement;
  if (theme === 'dark') {
    root.classList.add('dark');
  } else {
    root.classList.remove('dark');
  }
}

export const useSettingsStore = create<SettingsState>((set) => {
  const saved = typeof window !== 'undefined' ? localStorage.getItem('scoutfit_settings') : null;
  let initialSettings = DEFAULT_SETTINGS;

  if (saved) {
    try {
      const parsed = JSON.parse(saved);
      initialSettings = { ...DEFAULT_SETTINGS, ...parsed };
    } catch {
      /* ignore */
    }
  }

  // İlk yüklemede temayı DOM'a hemen uygula
  applyDOMTheme(initialSettings.theme);

  return {
    settings: initialSettings,
    setTheme: (theme) => {
      applyDOMTheme(theme);
      set((state) => {
        const updated = { ...state.settings, theme };
        if (typeof window !== 'undefined') {
          localStorage.setItem('scoutfit_settings', JSON.stringify(updated));
        }
        return { settings: updated };
      });
    },
    updateSetting: (key, value) => {
      if (key === 'theme') {
        applyDOMTheme(value as 'dark' | 'light');
      }
      set((state) => {
        const updated = { ...state.settings, [key]: value };
        if (typeof window !== 'undefined') {
          localStorage.setItem('scoutfit_settings', JSON.stringify(updated));
        }
        return { settings: updated };
      });
    },
  };
});