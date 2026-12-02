import * as THREE from 'three';

export class SpaceEnvironment {
  constructor(scene) {
    this.scene = scene;
    this.group = new THREE.Group();
    this.scene.add(this.group);

    this.trailPoints = [];
    this.maxTrail = 180;
    this._buildStars();
    this._buildWorkshopTurntable();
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

  resetTrail() {
    this.trailPoints = [];
    this.trailGeo.setDrawRange(0, 0);
  }

  configureForMode(mode) {
    this.workshopFloor.visible = mode === 'workshop';
    this.stars.visible = mode !== 'workshop';
    this.trailLine.visible = mode === 'flight';
    if (mode !== 'flight') {
      this.orbitRing.visible = false;
      this.landingBeacon.visible = false;
      this.resetTrail();
    }
  }

  update(dt, flightState = null) {
    if (!flightState) return;
    this.stars.position.copy(flightState.visualPos);
    const altKm = flightState.altitude / 1000;
    this.stars.material.opacity = flightState.activeBody === 'earth'
      ? Math.max(0.08, Math.min(0.95, (altKm - 12) / 48))
      : 0.95;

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
