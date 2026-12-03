import * as THREE from 'three';

export class SpaceEnvironment {
  constructor(scene) {
    this.scene = scene;
    this.group = new THREE.Group();
    this.scene.add(this.group);

    this.trailPoints = [];
    this.maxTrail = 200;
    this.clouds = [];
    this.gateRings = [];
    this.deployedSat = null;
    this.deployedRover = null;

    this._buildStars();
    this._buildWorkshopTurntable();
    this._buildVolumetricClouds();
    this._buildGateRings();
    this._buildOrbitTargetRing();
    this._buildLandingBeacon();
    this._buildTrajectoryLine();
  }

  _buildStars() {
    const count = 1600;
    const positions = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      const r = 420 + Math.random() * 280;
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.acos(2 * Math.random() - 1);
      positions[i * 3] = r * Math.sin(phi) * Math.cos(theta);
      positions[i * 3 + 1] = r * Math.cos(phi);
      positions[i * 3 + 2] = r * Math.sin(phi) * Math.sin(theta);
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    const mat = new THREE.PointsMaterial({
      color: 0xfffaf0,
      size: 1.6,
      transparent: true,
      opacity: 0.85,
      sizeAttenuation: true
    });
    this.stars = new THREE.Points(geo, mat);
    this.group.add(this.stars);
  }

  _buildVolumetricClouds() {
    this.cloudGroup = new THREE.Group();
    const cloudMat = new THREE.MeshStandardMaterial({
      color: 0xfffdfa,
      transparent: true,
      opacity: 0.72,
      roughness: 0.95
    });
    const puffGeo = new THREE.SphereGeometry(1, 10, 8);
    for (let i = 0; i < 24; i++) {
      const cluster = new THREE.Group();
      const angle = (i / 24) * Math.PI * 2;
      const radius = 34 + (i % 5) * 26;
      const y = 180 + (i % 6) * 190;
      cluster.position.set(Math.cos(angle) * radius, y, Math.sin(angle) * radius);
      for (let p = 0; p < 3; p++) {
        const puff = new THREE.Mesh(puffGeo, cloudMat);
        puff.position.set((p - 1) * 7.5, (p % 2) * 2.5, (p - 1) * 3);
        puff.scale.set(9 + p * 2.5, 4.2, 7 + p * 1.8);
        cluster.add(puff);
      }
      cluster.userData.drift = 0.6 + (i % 4) * 0.25;
      this.cloudGroup.add(cluster);
      this.clouds.push(cluster);
    }
    this.group.add(this.cloudGroup);
  }

  _buildGateRings() {
    // Visual 3D altitude/navigation checkpoints along the ascent corridor
    const heights = [180, 650, 1300];
    const colors = [0xa8c7b5, 0xd6b56d, 0xe77b67];
    heights.forEach((h, idx) => {
      const hoop = new THREE.Mesh(
        new THREE.TorusGeometry(18 + idx * 4, 0.35, 8, 48),
        new THREE.MeshBasicMaterial({ color: colors[idx], transparent: true, opacity: 0.62 })
      );
      hoop.rotation.x = Math.PI / 2;
      hoop.position.set(0, h, 0);
      this.group.add(hoop);
      this.gateRings.push(hoop);
    });
  }

  _buildWorkshopTurntable() {
    this.workshopFloor = new THREE.Group();
    const plate = new THREE.Mesh(
      new THREE.CylinderGeometry(8.5, 9.2, 0.6, 48),
      new THREE.MeshStandardMaterial({ color: 0x414440, roughness: 0.45, metalness: 0.6 })
    );
    plate.position.y = -0.3;
    plate.receiveShadow = true;
    this.workshopFloor.add(plate);

    const ring = new THREE.Mesh(
      new THREE.RingGeometry(7.2, 7.6, 48),
      new THREE.MeshBasicMaterial({ color: 0xe77b67, side: THREE.DoubleSide })
    );
    ring.rotation.x = -Math.PI / 2;
    ring.position.y = 0.02;
    this.workshopFloor.add(ring);

    const innerRing = new THREE.Mesh(
      new THREE.RingGeometry(4.4, 4.55, 48),
      new THREE.MeshBasicMaterial({ color: 0xd6b56d, side: THREE.DoubleSide })
    );
    innerRing.rotation.x = -Math.PI / 2;
    innerRing.position.y = 0.025;
    this.workshopFloor.add(innerRing);

    const grid = new THREE.GridHelper(40, 24, 0x718d79, 0xd8d2c5);
    grid.position.y = -0.6;
    this.workshopFloor.add(grid);

    this.workshopFloor.visible = false;
    this.group.add(this.workshopFloor);
  }

  _buildOrbitTargetRing() {
    this.orbitRing = new THREE.Mesh(
      new THREE.TorusGeometry(65, 0.25, 8, 96),
      new THREE.MeshBasicMaterial({ color: 0xc5b6d8, transparent: true, opacity: 0.55 })
    );
    this.orbitRing.rotation.x = Math.PI / 2;
    this.orbitRing.visible = false;
    this.group.add(this.orbitRing);
  }

  _buildLandingBeacon() {
    this.landingBeacon = new THREE.Group();
    const pad = new THREE.Mesh(
      new THREE.RingGeometry(4.5, 5.4, 36),
      new THREE.MeshBasicMaterial({ color: 0xa8c7b5, side: THREE.DoubleSide })
    );
    pad.rotation.x = -Math.PI / 2;
    pad.position.y = 0.08;
    this.landingBeacon.add(pad);

    const inner = new THREE.Mesh(
      new THREE.RingGeometry(2.0, 2.4, 36),
      new THREE.MeshBasicMaterial({ color: 0xe77b67, side: THREE.DoubleSide })
    );
    inner.rotation.x = -Math.PI / 2;
    inner.position.y = 0.1;
    this.landingBeacon.add(inner);

    this.landingBeacon.visible = false;
    this.group.add(this.landingBeacon);
  }

  _buildTrajectoryLine() {
    const positions = new Float32Array(this.maxTrail * 3);
    this.trailGeo = new THREE.BufferGeometry();
    this.trailGeo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    const mat = new THREE.LineBasicMaterial({ color: 0xd6b56d, transparent: true, opacity: 0.72 });
    this.trailLine = new THREE.Line(this.trailGeo, mat);
    this.trailLine.frustumCulled = false;
    this.trailLine.visible = false;
    this.group.add(this.trailLine);
  }

  spawnDeployedSatellite(worldPos) {
    this.clearPayloads();
    const sat = new THREE.Group();
    sat.position.copy(worldPos).add(new THREE.Vector3(3.5, 5.5, 1.5));

    const goldMat = new THREE.MeshStandardMaterial({ color: 0xd6b56d, metalness: 0.85, roughness: 0.25 });
    const panelMat = new THREE.MeshStandardMaterial({ color: 0x3b4946, metalness: 0.6, roughness: 0.3 });
    const body = new THREE.Mesh(new THREE.OctahedronGeometry(0.95, 1), goldMat);
    sat.add(body);

    const dish = new THREE.Mesh(
      new THREE.SphereGeometry(0.65, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.4),
      new THREE.MeshStandardMaterial({ color: 0xf6f2e9, side: THREE.DoubleSide })
    );
    dish.position.y = 1.05;
    sat.add(dish);

    const wings = [];
    for (const side of [-1, 1]) {
      const wing = new THREE.Mesh(new THREE.BoxGeometry(3.6, 0.06, 1.1), panelMat);
      wing.position.x = side * 2.3;
      wing.scale.x = 0.1;
      sat.add(wing);
      wings.push(wing);
    }
    sat.userData.wings = wings;
    this.group.add(sat);
    this.deployedSat = sat;
  }

  spawnMarsRover(worldPos) {
    this.clearPayloads();
    const rover = new THREE.Group();
    rover.position.set(worldPos.x + 2.4, 0.48, worldPos.z + 1.2);

    const chassisMat = new THREE.MeshStandardMaterial({ color: 0xf4f1ea, roughness: 0.4, metalness: 0.3 });
    const goldMat = new THREE.MeshStandardMaterial({ color: 0xd6b56d, metalness: 0.85, roughness: 0.25 });
    const wheelMat = new THREE.MeshStandardMaterial({ color: 0x292b2a, roughness: 0.7, metalness: 0.4 });

    const deck = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.45, 2.1), chassisMat);
    deck.position.y = 0.45;
    deck.castShadow = true;
    rover.add(deck);

    const solar = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.08, 1.7), goldMat);
    solar.position.y = 0.72;
    rover.add(solar);

    const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.08, 1.0, 8), chassisMat);
    mast.position.set(0, 1.2, 0.75);
    rover.add(mast);

    const camHead = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.24, 0.28), chassisMat);
    camHead.position.set(0, 1.72, 0.75);
    rover.add(camHead);

    const wheels = [];
    const wheelGeo = new THREE.CylinderGeometry(0.28, 0.28, 0.22, 12);
    wheelGeo.rotateZ(Math.PI / 2);
    for (const sx of [-0.95, 0.95]) {
      for (const sz of [-0.8, 0, 0.8]) {
        const w = new THREE.Mesh(wheelGeo, wheelMat);
        w.position.set(sx, 0.16, sz);
        rover.add(w);
        wheels.push(w);
      }
    }
    rover.userData.wheels = wheels;
    rover.userData.camHead = camHead;
    this.group.add(rover);
    this.deployedRover = rover;
  }

  clearPayloads() {
    if (this.deployedSat) {
      this.group.remove(this.deployedSat);
      this.deployedSat = null;
    }
    if (this.deployedRover) {
      this.group.remove(this.deployedRover);
      this.deployedRover = null;
    }
  }

  resetTrail() {
    this.trailPoints = [];
    this.trailGeo.setDrawRange(0, 0);
  }

  configureForMode(mode) {
    this.workshopFloor.visible = mode === 'workshop';
    this.stars.visible = mode !== 'workshop';
    this.trailLine.visible = mode === 'flight';
    this.cloudGroup.visible = mode === 'flight';
    for (const g of this.gateRings) g.visible = mode === 'flight';
    if (mode !== 'flight') {
      this.orbitRing.visible = false;
      this.landingBeacon.visible = false;
      this.resetTrail();
      this.clearPayloads();
    }
  }

  update(dt, flightState = null) {
    if (!flightState) return;
    this.stars.position.copy(flightState.visualPos);
    const altKm = flightState.altitude / 1000;
    this.stars.material.opacity = flightState.activeBody === 'earth'
      ? Math.max(0.08, Math.min(0.95, (altKm - 12) / 48))
      : 0.95;

    this.cloudGroup.visible = flightState.activeBody === 'earth' && flightState.altitude < 2400;
    if (this.cloudGroup.visible) {
      for (const c of this.clouds) {
        c.position.x += c.userData.drift * dt;
        if (c.position.x > 160) c.position.x = -160;
      }
    }

    for (let i = 0; i < this.gateRings.length; i++) {
      const ring = this.gateRings[i];
      ring.visible = flightState.activeBody === 'earth' && flightState.altitude < 2200;
      ring.rotation.z += dt * (0.4 + i * 0.15);
    }

    if (this.deployedSat) {
      this.deployedSat.position.x += dt * 1.4;
      this.deployedSat.position.y += dt * 0.8;
      this.deployedSat.rotation.y += dt * 0.5;
      for (const w of this.deployedSat.userData.wings || []) {
        w.scale.x = THREE.MathUtils.lerp(w.scale.x, 1, dt * 3);
      }
    }

    if (this.deployedRover) {
      this.deployedRover.position.z += dt * 1.3;
      for (const w of this.deployedRover.userData.wheels || []) {
        w.rotation.x += dt * 4.5;
      }
      if (this.deployedRover.userData.camHead) {
        this.deployedRover.userData.camHead.rotation.y = Math.sin(performance.now() * 0.002) * 0.6;
      }
    }

    if (flightState.launched && !flightState.onPad) {
      const p = flightState.visualPos;
      const last = this.trailPoints[this.trailPoints.length - 1];
      if (!last || Math.hypot(p.x - last.x, p.y - last.y, p.z - last.z) > 2.5) {
        this.trailPoints.push({ x: p.x, y: p.y + 3.15, z: p.z });
        if (this.trailPoints.length > this.maxTrail) this.trailPoints.shift();
        const attr = this.trailGeo.attributes.position;
        for (let i = 0; i < this.trailPoints.length; i++) {
          attr.setXYZ(i, this.trailPoints[i].x, this.trailPoints[i].y, this.trailPoints[i].z);
        }
        this.trailGeo.setDrawRange(0, this.trailPoints.length);
        attr.needsUpdate = true;
      }
    }

    this.orbitRing.visible = flightState.missionId >= 3 && altKm > 60;
    if (this.orbitRing.visible) {
      this.orbitRing.position.set(flightState.visualPos.x, flightState.visualPos.y + 8, flightState.visualPos.z);
    }

    this.landingBeacon.visible = (flightState.activeBody === 'mars' || flightState.activeBody === 'moon') && flightState.altitude < 2200;
    if (this.landingBeacon.visible) {
      this.landingBeacon.position.set(0, 0, 0);
      this.landingBeacon.rotation.y += dt * 0.8;
    }
  }
}
