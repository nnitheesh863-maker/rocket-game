import * as THREE from 'three';

export class SceneManager {
  constructor() {
    this.scene = new THREE.Scene();
    this.dayColor = new THREE.Color(0xece6d8);
    this.midAtmoColor = new THREE.Color(0x9a8f82);
    this.spaceColor = new THREE.Color(0x141514);
    this.marsAtmoColor = new THREE.Color(0xc98b6b);

    this.scene.background = this.dayColor.clone();
    this.scene.fog = new THREE.FogExp2(0xece6d8, 0.00065);
    this.mode = 'menu';
  }

  setMode(mode) {
    this.mode = mode;
    if (mode === 'menu') {
      this.scene.background.setHex(0x181918);
      this.scene.fog = null;
    } else if (mode === 'workshop') {
      this.scene.background.setHex(0xf1ece0);
      this.scene.fog = new THREE.FogExp2(0xf1ece0, 0.0022);
    } else {
      this.scene.background.copy(this.dayColor);
      this.scene.fog = new THREE.FogExp2(0xece6d8, 0.00055);
    }
  }

  updateAtmosphere(altitudeMeters, bodyId = 'earth') {
    if (this.mode !== 'flight') return;

    if (bodyId === 'moon') {
      this.scene.background.copy(this.spaceColor);
      if (this.scene.fog) this.scene.fog.density = 0;
      return;
    }

    if (bodyId === 'mars') {
      const t = Math.min(1, Math.max(0, altitudeMeters / 45000));
      this.scene.background.copy(this.marsAtmoColor).lerp(this.spaceColor, t);
      if (this.scene.fog) {
        this.scene.fog.color.copy(this.scene.background);
        this.scene.fog.density = 0.00045 * (1 - t);
      }
      return;
    }

    const altKm = Math.max(0, altitudeMeters / 1000);
    if (altKm < 28) {
      const t = altKm / 28;
      this.scene.background.copy(this.dayColor).lerp(this.midAtmoColor, t);
    } else {
      const t = Math.min(1, (altKm - 28) / 55);
      this.scene.background.copy(this.midAtmoColor).lerp(this.spaceColor, t);
    }
    if (this.scene.fog) {
      this.scene.fog.color.copy(this.scene.background);
      this.scene.fog.density = Math.max(0, 0.00055 * (1 - Math.min(1, altKm / 45)));
    }
  }
}
