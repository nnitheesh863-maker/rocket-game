import * as THREE from 'three';

export class LightingRig {
  constructor(scene) {
    this.scene = scene;

    this.hemiLight = new THREE.HemisphereLight(0xfffaf0, 0x6b6458, 0.85);
    this.scene.add(this.hemiLight);

    this.sunLight = new THREE.DirectionalLight(0xfff5e4, 2.35);
    this.sunLight.position.set(140, 220, 120);
    this.sunLight.castShadow = true;
    this.sunLight.shadow.mapSize.set(1024, 1024);
    this.sunLight.shadow.camera.near = 10;
    this.sunLight.shadow.camera.far = 600;
    const d = 90;
    this.sunLight.shadow.camera.left = -d;
    this.sunLight.shadow.camera.right = d;
    this.sunLight.shadow.camera.top = d;
    this.sunLight.shadow.camera.bottom = -d;
    this.sunLight.shadow.bias = -0.0005;
    this.scene.add(this.sunLight);
    this.scene.add(this.sunLight.target);

    this.rimLight = new THREE.DirectionalLight(0xe6dfd3, 0.65);
    this.rimLight.position.set(-100, 60, -140);
    this.scene.add(this.rimLight);

    this.engineGlow = new THREE.PointLight(0xff8c42, 0, 75, 1.4);
    this.scene.add(this.engineGlow);
  }

  updateForFlight({ rocketWorldPos, throttle, engineIgnited, altitudeKm }) {
    this.sunLight.position.set(
      rocketWorldPos.x + 140,
      rocketWorldPos.y + 220,
      rocketWorldPos.z + 120
    );
    this.sunLight.target.position.copy(rocketWorldPos);

    // Subtle dimming of hemisphere bounce in deep space
    const atmoFactor = Math.max(0.18, 1 - altitudeKm / 85);
    this.hemiLight.intensity = 0.85 * atmoFactor;

    if (engineIgnited && throttle > 0.01) {
      this.engineGlow.position.set(rocketWorldPos.x, rocketWorldPos.y - 4, rocketWorldPos.z);
      this.engineGlow.intensity = 6 + throttle * 16;
    } else {
      this.engineGlow.intensity = 0;
    }
  }
}
