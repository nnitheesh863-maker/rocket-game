const PROGRESS_KEY = 'rocket_engineer_g0184_progress_v1';
const SETTINGS_KEY = 'rocket_engineer_g0184_settings_v1';
const ROCKETS_KEY = 'rocket_engineer_g0184_rockets_v1';
const HISTORY_KEY = 'rocket_engineer_g0184_history_v1';

export const DEFAULT_PROGRESS = {
  username: 'Guest Engineer',
  selectedCrewId: 'vance',
  level: 1,
  unlockedMission: 1,
  completedMissions: [],
  credits: 1500,
  totalScore: 0,
  totalMissions: 0,
  successfulMissions: 0,
  failedLaunches: 0,
  highestAltitude: 0,
  longestDistance: 0,
  upgrades: {
    engine_efficiency: 0,
    cryo_tanks: 0,
    composite_airframe: 0,
    thermal_coatings: 0,
    avionics_pid: 0
  },
  achievements: []
};

export const DEFAULT_SETTINGS = {
  quality: 'medium',
  resolutionScale: 1.0,
  performanceMode: false,
  masterVolume: 0.7,
  musicVolume: 0.45,
  sfxVolume: 0.8,
  muted: false,
  cameraSensitivity: 1.0,
  controlSensitivity: 1.0,
  invertCamera: false,
  keyboardEnabled: true,
  forceMobileControls: false
};

export class SaveManager {
  loadProgress() {
    try {
      const raw = localStorage.getItem(PROGRESS_KEY);
      if (!raw) return structuredClone(DEFAULT_PROGRESS);
      return { ...structuredClone(DEFAULT_PROGRESS), ...JSON.parse(raw) };
    } catch {
      return structuredClone(DEFAULT_PROGRESS);
    }
  }

  saveProgress(progress) {
    try {
      localStorage.setItem(PROGRESS_KEY, JSON.stringify(progress));
    } catch { /* ignore storage quota errors */ }
  }

  loadSettings() {
    try {
      const raw = localStorage.getItem(SETTINGS_KEY);
      if (!raw) return structuredClone(DEFAULT_SETTINGS);
      return { ...structuredClone(DEFAULT_SETTINGS), ...JSON.parse(raw) };
    } catch {
      return structuredClone(DEFAULT_SETTINGS);
    }
  }

  saveSettings(settings) {
    try {
      localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
    } catch { /* ignore */ }
  }

  loadSavedRockets() {
    try {
      const raw = localStorage.getItem(ROCKETS_KEY);
      return raw ? JSON.parse(raw) : [];
    } catch {
      return [];
    }
  }

  saveRockets(rockets) {
    try {
      localStorage.setItem(ROCKETS_KEY, JSON.stringify(rockets));
    } catch { /* ignore */ }
  }

  loadHistory() {
    try {
      const raw = localStorage.getItem(HISTORY_KEY);
      return raw ? JSON.parse(raw) : [];
    } catch {
      return [];
    }
  }

  saveHistory(history) {
    try {
      localStorage.setItem(HISTORY_KEY, JSON.stringify(history.slice(0, 40)));
    } catch { /* ignore */ }
  }

  resetAll() {
    localStorage.removeItem(PROGRESS_KEY);
    localStorage.removeItem(ROCKETS_KEY);
    localStorage.removeItem(HISTORY_KEY);
    return structuredClone(DEFAULT_PROGRESS);
  }
}

export const saveManager = new SaveManager();
