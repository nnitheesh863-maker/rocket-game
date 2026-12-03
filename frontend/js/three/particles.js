import * as THREE from 'three';
import { assets } from '../core/asset-manager.js';

export class ParticleSystem {
  constructor(scene) {
    this.scene = scene;
    this.maxParticles = 420;
    this.particles = [];
    this._buildBuffer();
  }

  setQuality(quality = 'medium', performanceMode = false) {
    if (performanceMode || quality === 'low') this.maxParticles = 140;
    else if (quality === 'medium') this.maxParticles = 320;
    else this.maxParticles = 520;
  }

  _buildBuffer() {
    const cap = 520;
    this.positions = new Float32Array(cap * 3);
    this.colors = new Float32Array(cap * 3);
    this.sizes = new Float32Array(cap);

    this.geo = new THREE.BufferGeometry();
    this.geo.setAttribute('position', new THREE.BufferAttribute(this.positions, 3));
    this.geo.setAttribute('color', new THREE.BufferAttribute(this.colors, 3));

    const mat = new THREE.PointsMaterial({
      size: 2.2,
      map: assets.getSoftParticleTexture(),
      vertexColors: true,
      transparent: true,
      opacity: 0.85,
      depthWrite: false,
      blending: THREE.NormalBlending
    });

    this.points = new THREE.Points(this.geo, mat);
    this.points.frustumCulled = false;
    this.scene.add(this.points);
  }

  spawn(pos, vel, colorHex, life = 1.0, drag = 0.96) {
    if (this.particles.length >= this.maxParticles) return;
    const c = new THREE.Color(colorHex);
    this.particles.push({
      x: pos.x, y: pos.y, z: pos.z,
      vx: vel.x, vy: vel.y, vz: vel.z,
      r: c.r, g: c.g, b: c.b,
      life,
      maxLife: life,
      drag
    });
  }

  emitExhaust(nozzlePos, downDir, throttle, altitudeMeters) {
    if (throttle <= 0.01) return;
    const count = Math.max(1, Math.round(throttle * (this.maxParticles > 200 ? 5 : 2)));
    for (let i = 0; i < count; i++) {
      const spread = 1.4;
      const vx = downDir.x * (18 + throttle * 14) + (Math.random() - 0.5) * spread;
      const vy = downDir.y * (18 + throttle * 14) + (Math.random() - 0.5) * spread;
      const vz = downDir.z * (18 + throttle * 14) + (Math.random() - 0.5) * spread;

      // Flame core
      this.spawn(
        { x: nozzlePos.x + (Math.random() - 0.5) * 0.4, y: nozzlePos.y, z: nozzlePos.z + (Math.random() - 0.5) * 0.4 },
        { x: vx, y: vy, z: vz },
        Math.random() > 0.35 ? 0xff9a3c : 0xfff1c9,
        0.24 + Math.random() * 0.14,
        0.92
      );

      // Launchpad / atmospheric smoke
      if (altitudeMeters < 1800 && Math.random() > 0.35) {
        const onGround = altitudeMeters < 35;
        this.spawn(
          { x: nozzlePos.x + (Math.random() - 0.5) * 1.1, y: Math.max(0.6, nozzlePos.y - 0.4), z: nozzlePos.z + (Math.random() - 0.5) * 1.1 },
          {
            x: (Math.random() - 0.5) * (onGround ? 14 : 3.5),
            y: onGround ? 1.5 + Math.random() * 2.5 : vy * 0.25,
            z: (Math.random() - 0.5) * (onGround ? 14 : 3.5)
          },
          0xded9ce,
          onGround ? 1.5 : 0.75,
          0.95
        );
      }
    }
  }

  emitExplosion(center) {
    const count = Math.min(95, Math.floor(this.maxParticles * 0.35));
    for (let i = 0; i < count; i++) {
      const speed = 6 + Math.random() * 24;
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.acos(2 * Math.random() - 1);
      this.spawn(
        center,
        {
          x: Math.sin(phi) * Math.cos(theta) * speed,
          y: Math.abs(Math.cos(phi)) * speed + 2,
          z: Math.sin(phi) * Math.sin(theta) * speed
        },
        i % 3 === 0 ? 0x292b2a : i % 2 === 0 ? 0xe77b67 : 0xffaa44,
        1.2 + Math.random() * 1.1,
        0.97
      );
    }
  }

  emitSeparation(pos) {
    for (let i = 0; i < 18; i++) {
      const a = (i / 18) * Math.PI * 2;
      this.spawn(
        pos,
        { x: Math.cos(a) * 6, y: (Math.random() - 0.5) * 3, z: Math.sin(a) * 6 },
        0xf6f2e9,
        0.65,
        0.92
      );
    }
  }

  emitCryoVent(pos) {
    if (Math.random() > 0.35) return;
    this.spawn(
      pos,
      { x: 1.4 + Math.random() * 1.2, y: -0.4 + Math.random() * 0.8, z: (Math.random() - 0.5) * 0.8 },
      0xf6f2e9,
      1.2,
      0.95
    );
  }

  emitRcsPuff(pos, dir) {
    if (Math.random() > 0.55) return;
    this.spawn(
      pos,
      { x: dir.x * 7 + (Math.random() - 0.5), y: dir.y * 7, z: dir.z * 7 + (Math.random() - 0.5) },
      0xf6f2e9,
      0.26,
      0.9
    );
  }

  update(dt) {
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.life -= dt;
      if (p.life <= 0) {
        this.particles.splice(i, 1);
        continue;
      }
      p.vx *= p.drag;
      p.vy *= p.drag;
      p.vz *= p.drag;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.z += p.vz * dt;
      if (p.y < 0.25) {
        p.y = 0.25;
        p.vy = Math.abs(p.vy) * 0.2;
      }
    }

    const total = this.particles.length;
    for (let i = 0; i < total; i++) {
      const p = this.particles[i];
      const fade = p.life / p.maxLife;
      this.positions[i * 3] = p.x;
      this.positions[i * 3 + 1] = p.y;
      this.positions[i * 3 + 2] = p.z;
      this.colors[i * 3] = p.r * fade;
      this.colors[i * 3 + 1] = p.g * fade;
      this.colors[i * 3 + 2] = p.b * fade;
    }
    this.geo.setDrawRange(0, total);
    this.geo.attributes.position.needsUpdate = true;
    this.geo.attributes.color.needsUpdate = true;
  }

  clear() {
    this.particles = [];
    this.geo.setDrawRange(0, 0);
  }
}
