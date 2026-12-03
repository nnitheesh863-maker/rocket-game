import { events } from './core/event-manager.js';
import { saveManager } from './systems/save-manager.js';
import { createDefaultRocketConfig, calculateRocketSpecs } from './systems/rocket-builder.js';
import { computeUpgradeModifiers } from './systems/upgrade-manager.js';
import { getCrewMember } from './systems/crew-roster.js';

class GameStateStore {
  constructor() {
    this.progress = saveManager.loadProgress();
    this.settings = saveManager.loadSettings();
    this.savedRockets = saveManager.loadSavedRockets();
    this.history = saveManager.loadHistory();
    this.user = null;
    this.token = localStorage.getItem('rocket_engineer_jwt') || null;
    this.currentMissionId = Math.min(5, this.progress.unlockedMission || 1);
    this.rocketConfig = createDefaultRocketConfig(this.currentMissionId);
    this.lastReport = null;
    this.socketConnected = false;
  }

  getUpgradeModifiers() {
    const base = computeUpgradeModifiers(this.progress.upgrades);
    const crew = getCrewMember(this.progress.selectedCrewId);
    return {
      ...base,
      thrustMultiplier: base.thrustMultiplier + (crew.modifiers.thrustBonus || 0),
      thermalMultiplier: base.thermalMultiplier + (crew.modifiers.thermalBonus || 0),
      guidanceMultiplier: base.guidanceMultiplier + (crew.modifiers.guidanceBonus || 0),
      landingMultiplier: 1 + (crew.modifiers.landingBonus || 0)
    };
  }

  getRocketSpecs() {
    return calculateRocketSpecs(this.rocketConfig, this.getUpgradeModifiers());
  }

  setMission(missionId) {
    this.currentMissionId = missionId;
    events.emit('state:missionChanged', missionId);
  }

  setRocketConfig(nextConfig) {
    this.rocketConfig = nextConfig;
    events.emit('state:rocketChanged', {
      config: this.rocketConfig,
      specs: this.getRocketSpecs()
    });
  }

  updateComponent(slot, component) {
    this.rocketConfig = {
      ...this.rocketConfig,
      [slot]: component
    };
    events.emit('state:rocketChanged', {
      config: this.rocketConfig,
      specs: this.getRocketSpecs()
    });
  }

  updateProgress(partial) {
    this.progress = { ...this.progress, ...partial };
    saveManager.saveProgress(this.progress);
    events.emit('state:progressChanged', this.progress);
  }

  updateSettings(partial) {
    this.settings = { ...this.settings, ...partial };
    saveManager.saveSettings(this.settings);
    events.emit('state:settingsChanged', this.settings);
  }

  recordMissionHistory(entry) {
    this.history = [entry, ...this.history].slice(0, 40);
    saveManager.saveHistory(this.history);
    events.emit('state:historyChanged', this.history);
  }

  saveCurrentRocket() {
    const specs = this.getRocketSpecs();
    const record = {
      id: `local_${Date.now()}`,
      name: this.rocketConfig.name || 'Custom Rocket',
      config: structuredClone(this.rocketConfig),
      specs,
      updatedAt: new Date().toISOString()
    };
    this.savedRockets = [record, ...this.savedRockets.filter((r) => r.name !== record.name)].slice(0, 20);
    saveManager.saveRockets(this.savedRockets);
    events.emit('state:rocketsSaved', this.savedRockets);
    return record;
  }

  setAuth(user, token) {
    this.user = user;
    this.token = token;
    if (token) localStorage.setItem('rocket_engineer_jwt', token);
    else localStorage.removeItem('rocket_engineer_jwt');
    if (user?.username) {
      this.updateProgress({ username: user.username });
    }
    events.emit('state:authChanged', { user: this.user, token: this.token });
  }
}

export const gameState = new GameStateStore();
