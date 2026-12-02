import * as THREE from 'three';
import { assets } from '../core/asset-manager.js';

export class EarthSystem {
  constructor(scene) {
    this.scene = scene;
    this.group = new THREE.Group();
    this.scene.add(this.group);

    const earthMaps = assets.getEarthTextureSet(1024, 512);
    const earthGeo = new THREE.SphereGeometry(42, 64, 48);
    const earthMat = new THREE.MeshStandardMaterial({
      map: earthMaps.map,
      bumpMap: earthMaps.bumpMap,
      bumpScale: 0.45,
      roughnessMap: earthMaps.roughnessMap,
      roughness: 0.9,
      metalness: 0.08,
      emissive: new THREE.Color(0xffcf87),
      emissiveMap: earthMaps.emissiveMap,
      emissiveIntensity: 0.42
    });
    this.earthMesh = new THREE.Mesh(earthGeo, earthMat);
    this.earthMesh.receiveShadow = true;
    this.group.add(this.earthMesh);

    // Cloud layer
    const cloudGeo = new THREE.SphereGeometry(42.55, 64, 48);
    const cloudMat = new THREE.MeshStandardMaterial({
      map: assets.getCloudTexture(1024, 512),
      transparent: true,
      opacity: 0.85,
      depthWrite: false,
      roughness: 0.9
    });
    this.cloudMesh = new THREE.Mesh(cloudGeo, cloudMat);
    this.group.add(this.cloudMesh);

    // Fresnel atmospheric scattering halo
    const atmoGeo = new THREE.SphereGeometry(44.2, 48, 36);
    const atmoMat = new THREE.ShaderMaterial({
      uniforms: {
        glowColor: { value: new THREE.Color(0x9bc4cb) }
      },
      vertexShader: `
        varying vec3 vNormal;
        varying vec3 vViewPosition;
        void main() {
          vNormal = normalize(normalMatrix * normal);
          vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
          vViewPosition = -mvPos.xyz;
          gl_Position = projectionMatrix * mvPos;
        }
      `,
      fragmentShader: `
        uniform vec3 glowColor;
        varying vec3 vNormal;
        varying vec3 vViewPosition;
        void main() {
          float fresnel = pow(1.0 - max(0.0, dot(vNormal, normalize(vViewPosition))), 3.2);
          gl_FragColor = vec4(glowColor, fresnel * 0.72);
        }
      `,
      side: THREE.BackSide,
      transparent: true,
      blending: THREE.AdditiveBlending,
      depthWrite: false
    });
    this.atmoMesh = new THREE.Mesh(atmoGeo, atmoMat);
    this.group.add(this.atmoMesh);

    // Orbital satellites + hero Research Space Station in LEO
    this.satellites = [];
    const satGeo = new THREE.BoxGeometry(0.45, 0.35, 0.45);
    const panelGeo = new THREE.BoxGeometry(1.8, 0.04, 0.55);
    const satMat = new THREE.MeshStandardMaterial({ color: 0xd6b56d, metalness: 0.8, roughness: 0.25 });
    const panelMat = new THREE.MeshStandardMaterial({ color: 0x3b4946, metalness: 0.6, roughness: 0.3 });

    for (let i = 0; i < 4; i++) {
      const sat = new THREE.Group();
      sat.add(new THREE.Mesh(satGeo, satMat));
      sat.add(new THREE.Mesh(panelGeo, panelMat));
      const orbitRadius = 47 + i * 2.4;
      const speed = 0.22 - i * 0.035;
      const incl = (i - 1.5) * 0.32;
      sat.userData = { orbitRadius, speed, angle: i * 1.6, incl };
      this.group.add(sat);
      this.satellites.push(sat);
    }

    this.station = this._buildOrbitalStation(satMat, panelMat);
    this.station.userData = { orbitRadius: 48.5, speed: 0.14, angle: 0.7, incl: 0.25 };
    this.group.add(this.station);
    this.satellites.push(this.station);

    // Moon & Mars planetary spheres + surface landing planes
    const moonTex = assets.getPlanetTexture('moon', 512, 256);
    this.moonMesh = new THREE.Mesh(
      new THREE.SphereGeometry(14, 48, 32),
      new THREE.MeshStandardMaterial({ map: moonTex, bumpMap: moonTex, bumpScale: 0.45, roughness: 0.92 })
    );
    this.moonMesh.visible = false;
    this.scene.add(this.moonMesh);

    const marsTex = assets.getPlanetTexture('mars', 512, 256);
    this.marsMesh = new THREE.Mesh(
      new THREE.SphereGeometry(22, 48, 32),
      new THREE.MeshStandardMaterial({ map: marsTex, bumpMap: marsTex, bumpScale: 0.55, roughness: 0.88 })
    );
    this.marsMesh.visible = false;
    this.scene.add(this.marsMesh);

    // Mars & Moon closeup surface terrain planes for landing levels
    this.targetSurface = this._buildSurfaceTerrain(marsTex, moonTex);
    this.targetSurface.visible = false;
    this.scene.add(this.targetSurface);
  }

  _buildOrbitalStation(goldMat, solarMat) {
    const st = new THREE.Group();
    const hullMat = new THREE.MeshStandardMaterial({ color: 0xf4f1ea, roughness: 0.35, metalness: 0.5 });
    const truss = new THREE.Mesh(new THREE.BoxGeometry(5.2, 0.22, 0.22), hullMat);
    st.add(truss);

    const core = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 2.2, 14), hullMat);
    core.rotation.x = Math.PI / 2;
    st.add(core);

    const ring = new THREE.Mesh(new THREE.TorusGeometry(1.1, 0.12, 10, 28), goldMat);
    st.add(ring);
    st.userData.ring = ring;

    for (const sx of [-2.2, 2.2]) {
      for (const sz of [-1.2, 1.2]) {
        const wing = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.03, 1.8), solarMat);
        wing.position.set(sx, 0, sz);
        st.add(wing);
      }
    }
    return st;
  }

  _buildSurfaceTerrain(marsTex, moonTex) {
    const grp = new THREE.Group();
    this.marsSurfaceMat = new THREE.MeshStandardMaterial({
      map: marsTex,
      bumpMap: marsTex,
      bumpScale: 1.4,
      color: 0xd98a64,
      roughness: 0.94
    });
    this.moonSurfaceMat = new THREE.MeshStandardMaterial({
      map: moonTex,
      bumpMap: moonTex,
      bumpScale: 1.2,
      color: 0xc2c0ba,
      roughness: 0.96
    });
    this.surfaceDisc = new THREE.Mesh(new THREE.CylinderGeometry(280, 280, 2, 48), this.marsSurfaceMat);
    this.surfaceDisc.position.y = -1;
    this.surfaceDisc.receiveShadow = true;
    grp.add(this.surfaceDisc);

    // Scattered crater rims & boulders
    const rockGeo = new THREE.DodecahedronGeometry(1.1, 0);
    const rockMat = new THREE.MeshStandardMaterial({ color: 0x7a5b4b, roughness: 0.92 });
    for (let i = 0; i < 26; i++) {
      const a = (i / 26) * Math.PI * 2 + (i % 3) * 0.2;
      const r = 18 + (i % 7) * 14;
      const rock = new THREE.Mesh(rockGeo, rockMat);
      rock.position.set(Math.cos(a) * r, 0.25, Math.sin(a) * r);
      rock.scale.set(0.8 + (i % 4) * 0.5, 0.5 + (i % 3) * 0.35, 0.8 + (i % 5) * 0.4);
      rock.rotation.set(i, i * 0.7, 0);
      grp.add(rock);
    }
    return grp;
  }

  configureForMode(mode) {
    this.targetSurface.visible = false;
    if (mode === 'menu') {
      this.group.visible = true;
      this.group.position.set(22, -16, -54);
      this.group.scale.setScalar(1);
      this.moonMesh.visible = false;
      this.marsMesh.visible = false;
    } else if (mode === 'workshop') {
      this.group.visible = false;
      this.moonMesh.visible = false;
      this.marsMesh.visible = false;
    } else {
      this.group.visible = true;
      this.group.position.set(0, -140, 0);
      this.group.scale.setScalar(3.2);
    }
  }

  update(dt, flightState = null) {
    this.earthMesh.rotation.y += dt * 0.028;
    this.cloudMesh.rotation.y += dt * 0.038;
    if (this.station?.userData?.ring) {
      this.station.userData.ring.rotation.z += dt * 0.55;
    }

    for (const sat of this.satellites) {
      sat.userData.angle += dt * sat.userData.speed;
      const a = sat.userData.angle;
      const r = sat.userData.orbitRadius;
      const inc = sat.userData.incl;
      sat.position.set(
        Math.cos(a) * r,
        Math.sin(a) * r * Math.sin(inc),
        Math.sin(a) * r * Math.cos(inc)
      );
      sat.lookAt(0, 0, 0);
    }

    if (flightState) {
      const altKm = flightState.altitude / 1000;
      const body = flightState.activeBody || 'earth';
      if (body === 'earth') {
        const drop = 135 + Math.min(260, altKm * 0.85);
        this.group.position.set(
          flightState.visualPos.x * 0.85,
          -drop,
          flightState.visualPos.z * 0.85
        );
        this.group.visible = true;
        this.targetSurface.visible = false;
      } else {
        this.group.visible = false;
        this.targetSurface.visible = flightState.altitude < 2200;
        if (this.targetSurface.visible) {
          this.surfaceDisc.material = body === 'mars' ? this.marsSurfaceMat : this.moonSurfaceMat;
        }
      }

      if (flightState.missionId === 4 || body === 'moon') {
        this.moonMesh.visible = !(body === 'moon' && flightState.altitude < 2200);
        const distScale = body === 'moon' ? -32 - Math.min(180, altKm * 0.45) : 180;
        this.moonMesh.position.set(
          flightState.visualPos.x,
          body === 'moon' ? flightState.visualPos.y + distScale : flightState.visualPos.y + 120,
          flightState.visualPos.z - (body === 'moon' ? 0 : 120)
        );
        this.moonMesh.rotation.y += dt * 0.02;
      } else {
        this.moonMesh.visible = false;
      }

      if (flightState.missionId === 5 || body === 'mars') {
        this.marsMesh.visible = !(body === 'mars' && flightState.altitude < 2200);
        const drop = body === 'mars' ? -38 - Math.min(200, altKm * 0.45) : 190;
        this.marsMesh.position.set(
          flightState.visualPos.x,
          body === 'mars' ? drop : flightState.visualPos.y + 140,
          flightState.visualPos.z - (body === 'mars' ? 0 : 150)
        );
        this.marsMesh.rotation.y += dt * 0.024;
      } else {
        this.marsMesh.visible = false;
      }
    }
  }
}
