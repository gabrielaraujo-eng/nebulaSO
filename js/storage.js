const SETTINGS_KEY = 'nebula.settings.v1';
const DESKTOP_KEY = 'nebula.desktop.v1';
const FS_KEY = 'nebula.filesystem.v1';

const DEFAULT_SETTINGS = Object.freeze({
  theme: 'dark',
  wallpaper: 'aurora',
  accent: 'blue',
  volume: 28,
  startupBehavior: 'desktop',
  iconSize: 'medium',
  reduceMotion: false,
  soundEnabled: true
});

const DEFAULT_DESKTOP = Object.freeze({ iconOrder: [], iconOverrides: {}, recentApps: [], quickToggles: { wifi: true, bluetooth: true, focus: false } });

function safeRead(key, fallback) {
  try {
    const value = localStorage.getItem(key);
    return value ? JSON.parse(value) : structuredClone(fallback);
  } catch (error) {
    console.warn(`Dados locais inválidos em ${key}; usando valores iniciais.`, error);
    return structuredClone(fallback);
  }
}

function safeWrite(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
    return true;
  } catch (error) {
    console.error(`Não foi possível salvar ${key}.`, error);
    return false;
  }
}

export const storage = {
  defaults: DEFAULT_SETTINGS,
  loadSettings() {
    const loaded = safeRead(SETTINGS_KEY, DEFAULT_SETTINGS);
    return { ...DEFAULT_SETTINGS, ...(loaded && typeof loaded === 'object' ? loaded : {}) };
  },
  saveSettings(settings) {
    return safeWrite(SETTINGS_KEY, { ...DEFAULT_SETTINGS, ...settings });
  },
  loadDesktop() {
    const loaded = safeRead(DESKTOP_KEY, DEFAULT_DESKTOP);
    return { ...DEFAULT_DESKTOP, ...(loaded && typeof loaded === 'object' ? loaded : {}), quickToggles: { ...DEFAULT_DESKTOP.quickToggles, ...(loaded?.quickToggles || {}) } };
  },
  saveDesktop(desktop) {
    return safeWrite(DESKTOP_KEY, { ...DEFAULT_DESKTOP, ...desktop });
  },
  loadFileSystem() {
    return safeRead(FS_KEY, null);
  },
  saveFileSystem(fileSystem) {
    return safeWrite(FS_KEY, fileSystem);
  },
  clearAll() {
    [SETTINGS_KEY, DESKTOP_KEY, FS_KEY].forEach(key => localStorage.removeItem(key));
  }
};
