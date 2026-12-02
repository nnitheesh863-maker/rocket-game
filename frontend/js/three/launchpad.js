import * as THREE from 'three';

export class Launchpad {
  constructor(scene) {
    this.scene = scene;
    this.group = new THREE.Group();
    this.scene.add(this.group);

    this.warningLights = [];
    this.swingArms = [];
    this.clamps = [];
    this.radarDish = null;
    this.trenchGlow = null;
    this._build();
  }

  _build() {
    const concreteMat = new THREE.MeshStandardMaterial({ color: 0xc9c3b6, roughness: 0.9, metalness: 0.05 });
    const darkSteelMat = new THREE.MeshStandardMaterial({ color: 0x414440, roughness: 0.45, metalness: 0.72 });
    const lightSteelMat = new THREE.MeshStandardMaterial({ color: 0xd8d3c8, roughness: 0.4, metalness: 0.55 });
    const coralMat = new THREE.MeshStandardMaterial({ color: 0xe77b67, roughness: 0.5, metalness: 0.35 });
    const pipeMat = new THREE.MeshStandardMaterial({ color: 0xa8c7b5, roughness: 0.35, metalness: 0.65 });

    const ground = new THREE.Mesh(
      new THREE.CylinderGeometry(280, 280, 2, 48),
      new THREE.MeshStandardMaterial({ color: 0xc5bfae, roughness: 0.95 })
    );
    ground.position.y = -1;
    ground.receiveShadow = true;
    this.group.add(ground);

    const apron = new THREE.Mesh(new THREE.BoxGeometry(36, 1.2, 36), concreteMat);
    apron.position.y = 0.2;
    apron.receiveShadow = true;
    this.group.add(apron);

    const mountLeft = new THREE.Mesh(new THREE.BoxGeometry(3.2, 2.2, 10), concreteMat);
    mountLeft.position.set(-4.2, 1.8, 0);
    mountLeft.castShadow = true;
    mountLeft.receiveShadow = true;
    this.group.add(mountLeft);

    const mountRight = mountLeft.clone();
    mountRight.position.x = 4.2;
    this.group.add(mountRight);

    const blastDeck = new THREE.Mesh(new THREE.BoxGeometry(12, 0.7, 10), darkSteelMat);
    blastDeck.position.set(0, 2.8, 0);
    blastDeck.receiveShadow = true;
    this.group.add(blastDeck);

    const deflector = new THREE.Mesh(new THREE.ConeGeometry(3.2, 2.4, 4), darkSteelMat);
    deflector.rotation.y = Math.PI / 4;
    deflector.position.set(0, 1.1, 0);
    this.group.add(deflector);

    // Flame trench illuminated plane during ignition
    this.trenchGlow = new THREE.Mesh(
      new THREE.PlaneGeometry(8, 12),
      new THREE.MeshBasicMaterial({ color: 0xff8c42, transparent: true, opacity: 0, side: THREE.DoubleSide })
    );
    this.trenchGlow.rotation.x = -Math.PI / 2;
    this.trenchGlow.position.set(0, 0.85, 0);
    this.group.add(this.trenchGlow);

    // 4 animated hold-down clamps around the rocket skirt
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * Math.PI * 2 + Math.PI / 4;
      const pivot = new THREE.Group();
      pivot.position.set(Math.cos(a) * 1.9, 3.15, Math.sin(a) * 1.9);
      pivot.rotation.y = -a;
      const arm = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.45, 0.35), coralMat);
      arm.position.set(-0.45, 0.45, 0);
      pivot.add(arm);
      this.group.add(pivot);
      this.clamps.push(pivot);
    }

    // Umbilical launch tower
    const towerGroup = new THREE.Group();
    towerGroup.position.set(-8.5, 0.8, 0);
    const colGeo = new THREE.CylinderGeometry(0.28, 0.34, 34, 8);
    for (const [ox, oz] of [[-1.8, -1.8], [1.8, -1.8], [-1.8, 1.8], [1.8, 1.8]]) {
      const col = new THREE.Mesh(colGeo, darkSteelMat);
      col.position.set(ox, 17, oz);
      col.castShadow = true;
      towerGroup.add(col);
    }

    for (let lvl = 1; lvl <= 7; lvl++) {
      const plat = new THREE.Mesh(new THREE.BoxGeometry(4.1, 0.25, 4.1), lightSteelMat);
      plat.position.y = lvl * 4.5;
      plat.castShadow = true;
      towerGroup.add(plat);
    }

    const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.18, 6, 8), coralMat);
    mast.position.set(0, 36.5, 0);
    towerGroup.add(mast);

    for (const armY of [11, 20, 27]) {
      const armPivot = new THREE.Group();
      armPivot.position.set(1.8, armY, 0);
      const armBeam = new THREE.Mesh(new THREE.BoxGeometry(5.6, 0.38, 0.55), coralMat);
      armBeam.position.x = 2.8;
      armBeam.castShadow = true;
      armPivot.add(armBeam);
      towerGroup.add(armPivot);
      this.swingArms.push(armPivot);
    }
    this.group.add(towerGroup);

    // Tracking radar bunker
    const bunker = new THREE.Mesh(new THREE.BoxGeometry(4.5, 2.2, 4.5), concreteMat);
    bunker.position.set(-19, 1.6, 13);
    this.group.add(bunker);

    this.radarDish = new THREE.Group();
    this.radarDish.position.set(-19, 3.3, 13);
    const dish = new THREE.Mesh(
      new THREE.SphereGeometry(1.5, 16, 10, 0, Math.PI * 2, 0, Math.PI * 0.35),
      lightSteelMat
    );
    dish.rotation.x = Math.PI * 0.7;
    this.radarDish.add(dish);
    this.group.add(this.radarDish);

    // Cryogenic storage spheres & fuel pipelines
    for (let i = 0; i < 2; i++) {
      const tank = new THREE.Mesh(new THREE.SphereGeometry(2.6, 20, 16), lightSteelMat);
      tank.position.set(15, 3.6, -7 + i * 10);
      tank.castShadow = true;
      this.group.add(tank);

      const pipe = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 12, 8), pipeMat);
      pipe.rotation.z = Math.PI / 2;
      pipe.position.set(8.5, 1.3, -7 + i * 10);
      this.group.add(pipe);
    }

    for (const side of [-1, 1]) {
      const vent = new THREE.Mesh(new THREE.BoxGeometry(2.4, 1.5, 3.2), darkSteelMat);
      vent.position.set(side * 9.5, 1.3, 8);
      this.group.add(vent);
    }

    const beaconGeo = new THREE.SphereGeometry(0.28, 10, 10);
    for (const [bx, bz] of [[-14, -14], [14, -14], [-14, 14], [14, 14]]) {
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.1, 2.2, 8), darkSteelMat);
      pole.position.set(bx, 1.9, bz);
      this.group.add(pole);

      const bulbMat = new THREE.MeshBasicMaterial({ color: 0xe9a65c });
      const bulb = new THREE.Mesh(beaconGeo, bulbMat);
      bulb.position.set(bx, 3.1, bz);
      this.group.add(bulb);
      this.warningLights.push(bulb);
    }
  }

  setVisible(visible) {
    this.group.visible = visible;
  }

  update(timeSec, altitudeMeters = 0, ignited = false, throttle = 0) {
    const pulse = Math.sin(timeSec * 4.5) > 0 ? 0xe77b67 : 0xe9a65c;
    for (const bulb of this.warningLights) {
      bulb.material.color.setHex(pulse);
    }

    const retract = ignited || altitudeMeters > 2;
    const targetRotY = retract ? -Math.PI * 0.45 : 0;
    for (const arm of this.swingArms) {
      arm.rotation.y += (targetRotY - arm.rotation.y) * 0.12;
    }

    const clampAngle = retract ? -0.95 : 0;
    for (const c of this.clamps) {
      c.rotation.z += (clampAngle - c.rotation.z) * 0.18;
    }

    if (this.radarDish) {
      this.radarDish.rotation.y = timeSec * 0.55;
    }

    if (this.trenchGlow) {
      const glow = ignited && altitudeMeters < 180 ? (0.35 + throttle * 0.45) * (1 - altitudeMeters / 180) : 0;
      this.trenchGlow.material.opacity = Math.max(0, glow);
    }
  }
}
