import * as THREE from 'three';
import gsap from 'gsap';
import { assets } from '../core/asset-manager.js';

export class RocketModel {
  constructor(scene) {
    this.scene = scene;
    this.root = new THREE.Group();
    this.scene.add(this.root);

    this.stageGroups = [];
    this.detachedStages = [];
    this.engineNozzlePivots = [];
    this.engineGlowMeshes = [];
    this.plumeGroups = [];
    this.landingLegPivots = [];
    this.parachuteGroup = null;
    this.reentryPlasma = null;
    this.machCone = null;
    this.navStrobe = null;
    this.partMap = new Map();
    this.exploded = false;
    this.explodeTargets = new Map();
    this.selectedSlot = null;

    const panelMaps = assets.getRocketPanelMaps();

    this.materials = {
      hullWhite: new THREE.MeshStandardMaterial({
        color: 0xf4f1ea,
        bumpMap: panelMaps.bumpMap,
        bumpScale: 0.035,
        roughness: 0.32,
        metalness: 0.28
      }),
      hullCharcoal: new THREE.MeshStandardMaterial({
        color: 0x353835,
        bumpMap: panelMaps.bumpMap,
        bumpScale: 0.025,
        roughness: 0.38,
        metalness: 0.62
      }),
      titanium: new THREE.MeshStandardMaterial({ color: 0x9fa6a0, roughness: 0.25, metalness: 0.88 }),
      goldFoil: new THREE.MeshStandardMaterial({ color: 0xd6b56d, roughness: 0.28, metalness: 0.85 }),
      coralAccent: new THREE.MeshStandardMaterial({ color: 0xe77b67, roughness: 0.42, metalness: 0.3 }),
      heatShield: new THREE.MeshStandardMaterial({ color: 0x413b36, roughness: 0.85, metalness: 0.14 }),
      chute: new THREE.MeshStandardMaterial({ color: 0xe77b67, side: THREE.DoubleSide, roughness: 0.72 })
    };
  }

  _createExhaustPlume(scale = 1) {
    const grp = new THREE.Group();
    grp.visible = false;

    // Outer coral-amber supersonic plume
    const outerGeo = new THREE.ConeGeometry(0.46 * scale, 3.8 * scale, 18, 1, true);
    outerGeo.translate(0, -1.9 * scale, 0);
    const outerMat = new THREE.MeshBasicMaterial({
      color: 0xff8542,
      transparent: true,
      opacity: 0.52,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      depthWrite: false
    });
    const outerCone = new THREE.Mesh(outerGeo, outerMat);
    grp.add(outerCone);

    // Incandescent white-gold core
    const innerGeo = new THREE.ConeGeometry(0.24 * scale, 2.3 * scale, 16, 1, true);
    innerGeo.translate(0, -1.15 * scale, 0);
    const innerMat = new THREE.MeshBasicMaterial({
      color: 0xfff6d6,
      transparent: true,
      opacity: 0.88,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      depthWrite: false
    });
    const innerCone = new THREE.Mesh(innerGeo, innerMat);
    grp.add(innerCone);

    // Mach shock diamonds
    const diamonds = [];
    const dGeo = new THREE.OctahedronGeometry(0.16 * scale, 0);
    const dMat = new THREE.MeshBasicMaterial({
      color: 0xfffaeb,
      transparent: true,
      opacity: 0.8,
      blending: THREE.AdditiveBlending,
      depthWrite: false
    });
    for (let i = 0; i < 3; i++) {
      const dm = new THREE.Mesh(dGeo, dMat);
      dm.position.y = -(0.55 + i * 0.65) * scale;
      dm.scale.set(1, 1.8, 1);
      grp.add(dm);
      diamonds.push(dm);
    }

    grp.userData = { outerMat, innerMat, diamonds, baseScale: scale };
    this.plumeGroups.push(grp);
    return grp;
  }

  _createEngineBell(scale = 1, stageIndex = 0) {
    const pts = [
      new THREE.Vector2(0.16 * scale, 0.55 * scale),
      new THREE.Vector2(0.12 * scale, 0.42 * scale),
      new THREE.Vector2(0.28 * scale, 0.20 * scale),
      new THREE.Vector2(0.42 * scale, 0.0)
    ];
    const geo = new THREE.LatheGeometry(pts, 24);
    const bell = new THREE.Mesh(geo, this.materials.titanium);
    bell.castShadow = true;

    // Cooling ribs along bell exterior
    const rib = new THREE.Mesh(
      new THREE.TorusGeometry(0.32 * scale, 0.025 * scale, 8, 22),
      this.materials.hullCharcoal
    );
    rib.rotation.x = Math.PI / 2;
    rib.position.y = 0.14 * scale;
    bell.add(rib);

    const throat = new THREE.Mesh(
      new THREE.CylinderGeometry(0.12 * scale, 0.36 * scale, 0.45 * scale, 16),
      new THREE.MeshBasicMaterial({ color: 0xff8c42, transparent: true, opacity: 0 })
    );
    throat.position.y = 0.24 * scale;
    bell.add(throat);

    const pivot = new THREE.Group();
    pivot.add(bell);

    const plume = this._createExhaustPlume(scale);
    plume.userData.stageIndex = stageIndex;
    pivot.add(plume);

    this.engineNozzlePivots.push(pivot);
    this.engineGlowMeshes.push(throat);
    return pivot;
  }

  _createNoseCone(radius = 1.0, height = 2.8) {
    const pts = [];
    const steps = 16;
    for (let i = 0; i <= steps; i++) {
      const t = i / steps;
      const y = t * height;
      const r = radius * Math.pow(1 - t, 0.68);
      pts.push(new THREE.Vector2(Math.max(0.02, r), y));
    }
    const mesh = new THREE.Mesh(new THREE.LatheGeometry(pts, 28), this.materials.hullWhite);
    mesh.castShadow = true;
    return mesh;
  }

  rebuild(config, animateSwap = false) {
    this.clearDetached();
    while (this.root.children.length > 0) {
      this.root.remove(this.root.children[0]);
    }
    this.stageGroups = [];
    this.engineNozzlePivots = [];
    this.engineGlowMeshes = [];
    this.plumeGroups = [];
    this.landingLegPivots = [];
    this.partMap.clear();
    this.explodeTargets.clear();

    let cursorY = 0.85;

    // Stage 1
    const stage1 = new THREE.Group();
    stage1.userData.stageIndex = 0;

    const engineGroup = new THREE.Group();
    engineGroup.userData.slot = 'mainEngine';
    const nozzleCount = config.mainEngine?.nozzles || 1;
    if (nozzleCount === 1) {
      const bell = this._createEngineBell(1.1, 0);
      bell.position.y = 0.2;
      engineGroup.add(bell);
    } else {
      for (let i = 0; i < nozzleCount; i++) {
        const a = (i / nozzleCount) * Math.PI * 2;
        const bell = this._createEngineBell(0.68, 0);
        bell.position.set(Math.cos(a) * 0.55, 0.25, Math.sin(a) * 0.55);
        engineGroup.add(bell);
      }
    }
    const thrustStructure = new THREE.Mesh(
      new THREE.CylinderGeometry(1.02, 1.08, 0.7, 24),
      this.materials.hullCharcoal
    );
    thrustStructure.position.y = cursorY + 0.15;
    thrustStructure.castShadow = true;
    engineGroup.add(thrustStructure);
    stage1.add(engineGroup);
    this.partMap.set('mainEngine', engineGroup);
    cursorY += 0.5;

    const tankHeight = Math.max(3.2, Math.min(7.5, (config.fuelTank?.fuelCapacity || 4500) / 1400));
    const tankRadius = 1.05;
    const tankGroup = new THREE.Group();
    tankGroup.userData.slot = 'fuelTank';
    const tankMesh = new THREE.Mesh(
      new THREE.CylinderGeometry(tankRadius, tankRadius, tankHeight, 28),
      this.materials.hullWhite
    );
    tankMesh.position.y = cursorY + tankHeight / 2;
    tankMesh.castShadow = true;
    tankGroup.add(tankMesh);

    for (const ry of [cursorY + 0.25, cursorY + tankHeight - 0.25]) {
      const ring = new THREE.Mesh(new THREE.TorusGeometry(tankRadius + 0.02, 0.05, 10, 28), this.materials.hullCharcoal);
      ring.rotation.x = Math.PI / 2;
      ring.position.y = ry;
      tankGroup.add(ring);
    }
    const stripe = new THREE.Mesh(
      new THREE.CylinderGeometry(tankRadius + 0.01, tankRadius + 0.01, 0.5, 28),
      this.materials.coralAccent
    );
    stripe.position.y = cursorY + tankHeight * 0.72;
    tankGroup.add(stripe);

    const raceway = new THREE.Mesh(new THREE.BoxGeometry(0.14, tankHeight * 0.92, 0.16), this.materials.titanium);
    raceway.position.set(tankRadius + 0.04, cursorY + tankHeight / 2, 0);
    tankGroup.add(raceway);

    stage1.add(tankGroup);
    this.partMap.set('fuelTank', tankGroup);

    if (config.stabilizers && config.stabilizers.id !== 'stab-none') {
      const finGroup = new THREE.Group();
      finGroup.userData.slot = 'stabilizers';
      const finCount = config.stabilizers.finCount || 4;
      const finShape = new THREE.Shape();
      finShape.moveTo(0, 0);
      finShape.lineTo(0.85, 0);
      finShape.lineTo(0.25, 1.45);
      finShape.lineTo(0, 1.45);
      finShape.closePath();
      const finGeo = new THREE.ExtrudeGeometry(finShape, { depth: 0.07, bevelEnabled: true, bevelThickness: 0.02, bevelSize: 0.02 });
      for (let i = 0; i < finCount; i++) {
        const fin = new THREE.Mesh(finGeo, this.materials.hullCharcoal);
        const angle = (i / finCount) * Math.PI * 2;
        fin.position.set(Math.cos(angle) * tankRadius, cursorY + 0.1, Math.sin(angle) * tankRadius);
        fin.rotation.y = -angle;
        fin.castShadow = true;
        finGroup.add(fin);
      }
      stage1.add(finGroup);
      this.partMap.set('stabilizers', finGroup);
    }

    const addSideBoosters = (slotName, boosterData, matBody) => {
      if (!boosterData || boosterData.maxThrust <= 0) return;
      const bGroup = new THREE.Group();
      bGroup.userData.slot = slotName;
      const bH = tankHeight * 0.78;
      const bR = 0.42;
      for (const side of [-1, 1]) {
        const x = side * (tankRadius + bR + 0.18);
        const cyl = new THREE.Mesh(new THREE.CylinderGeometry(bR, bR, bH, 18), matBody);
        cyl.position.set(x, cursorY + bH / 2 - 0.1, 0);
        cyl.castShadow = true;
        bGroup.add(cyl);

        const cap = this._createNoseCone(bR, 0.95);
        cap.position.set(x, cursorY + bH - 0.1, 0);
        bGroup.add(cap);

        const strut = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.18, 0.22), this.materials.titanium);
        strut.position.set(side * (tankRadius + 0.12), cursorY + bH * 0.65, 0);
        bGroup.add(strut);

        const nozzle = this._createEngineBell(0.55, 0);
        nozzle.position.set(x, 0.35, 0);
        bGroup.add(nozzle);
      }
      stage1.add(bGroup);
      this.partMap.set(slotName, bGroup);
    };

    if (config.solidBoosters) addSideBoosters('solidBoosters', config.solidBoosters, this.materials.hullWhite);
    if (config.liquidBoosters) addSideBoosters('liquidBoosters', config.liquidBoosters, this.materials.titanium);

    this.root.add(stage1);
    this.stageGroups.push(stage1);
    cursorY += tankHeight;

    // Stage 2
    const stage2 = new THREE.Group();
    stage2.userData.stageIndex = 1;

    const interstage = new THREE.Mesh(
      new THREE.CylinderGeometry(1.0, 1.05, 0.75, 24),
      this.materials.hullCharcoal
    );
    interstage.position.y = cursorY + 0.37;
    interstage.castShadow = true;
    stage2.add(interstage);
    cursorY += 0.75;

    const upperEngine = this._createEngineBell(0.75, 1);
    upperEngine.position.y = cursorY - 0.4;
    stage2.add(upperEngine);

    const bodyGroup = new THREE.Group();
    bodyGroup.userData.slot = 'rocketBody';
    const bodyHeight = 2.4;
    const bodyMesh = new THREE.Mesh(
      new THREE.CylinderGeometry(0.95, 1.0, bodyHeight, 24),
      this.materials.hullWhite
    );
    bodyMesh.position.y = cursorY + bodyHeight / 2;
    bodyMesh.castShadow = true;
    bodyGroup.add(bodyMesh);
    stage2.add(bodyGroup);
    this.partMap.set('rocketBody', bodyGroup);
    cursorY += bodyHeight;

    if (config.heatShield && config.heatShield.id !== 'hs-none') {
      const hsGroup = new THREE.Group();
      hsGroup.userData.slot = 'heatShield';
      const hs = new THREE.Mesh(
        new THREE.CylinderGeometry(0.98, 1.06, 0.32, 24),
        this.materials.heatShield
      );
      hs.position.y = cursorY + 0.16;
      hsGroup.add(hs);
      stage2.add(hsGroup);
      this.partMap.set('heatShield', hsGroup);
      cursorY += 0.32;
    }

    if (config.landingLegs && config.landingLegs.id !== 'legs-none') {
      const legsGroup = new THREE.Group();
      legsGroup.userData.slot = 'landingLegs';
      for (let i = 0; i < 4; i++) {
        const a = (i / 4) * Math.PI * 2 + Math.PI / 4;
        const pivot = new THREE.Group();
        pivot.position.set(Math.cos(a) * 0.94, cursorY - 0.25, Math.sin(a) * 0.94);
        pivot.rotation.y = -a;
        const leg = new THREE.Mesh(new THREE.BoxGeometry(0.12, 1.5, 0.14), this.materials.hullCharcoal);
        leg.position.set(0.06, 0.75, 0);
        pivot.add(leg);
        legsGroup.add(pivot);
        this.landingLegPivots.push(pivot);
      }
      stage2.add(legsGroup);
      this.partMap.set('landingLegs', legsGroup);
    }

    if (config.guidanceModule) {
      const gGroup = new THREE.Group();
      gGroup.userData.slot = 'guidanceModule';
      const gMesh = new THREE.Mesh(
        new THREE.CylinderGeometry(0.92, 0.95, 0.55, 24),
        this.materials.goldFoil
      );
      gMesh.position.y = cursorY + 0.275;
      gGroup.add(gMesh);
      stage2.add(gGroup);
      this.partMap.set('guidanceModule', gGroup);
      cursorY += 0.55;
    }

    if (config.payload) {
      const pGroup = new THREE.Group();
      pGroup.userData.slot = 'payload';
      const pMesh = new THREE.Mesh(
        new THREE.CylinderGeometry(0.9, 0.92, 1.4, 24),
        this.materials.hullWhite
      );
      pMesh.position.y = cursorY + 0.7;
      pMesh.castShadow = true;
      pGroup.add(pMesh);
      const band = new THREE.Mesh(
        new THREE.CylinderGeometry(0.91, 0.91, 0.22, 24),
        this.materials.coralAccent
      );
      band.position.y = cursorY + 0.7;
      pGroup.add(band);
      stage2.add(pGroup);
      this.partMap.set('payload', pGroup);
      cursorY += 1.4;
    }

    if (config.parachutes && config.parachutes.id !== 'para-none') {
      const paraSlot = new THREE.Group();
      paraSlot.userData.slot = 'parachutes';
      const pack = new THREE.Mesh(
        new THREE.CylinderGeometry(0.75, 0.88, 0.35, 20),
        this.materials.coralAccent
      );
      pack.position.y = cursorY + 0.18;
      paraSlot.add(pack);

      this.parachuteGroup = new THREE.Group();
      this.parachuteGroup.position.y = cursorY + 4.2;
      this.parachuteGroup.visible = false;
      const canopy = new THREE.Mesh(
        new THREE.SphereGeometry(3.2, 20, 12, 0, Math.PI * 2, 0, Math.PI * 0.52),
        this.materials.chute
      );
      this.parachuteGroup.add(canopy);
      const riserGeo = new THREE.CylinderGeometry(0.02, 0.02, 4.0, 6);
      for (let i = 0; i < 4; i++) {
        const a = (i / 4) * Math.PI * 2;
        const riser = new THREE.Mesh(riserGeo, this.materials.hullCharcoal);
        riser.position.set(Math.cos(a) * 1.1, -1.9, Math.sin(a) * 1.1);
        riser.rotation.z = Math.cos(a) * 0.35;
        riser.rotation.x = -Math.sin(a) * 0.35;
        this.parachuteGroup.add(riser);
      }
      paraSlot.add(this.parachuteGroup);
      stage2.add(paraSlot);
      this.partMap.set('parachutes', paraSlot);
      cursorY += 0.35;
    } else {
      this.parachuteGroup = null;
    }

    const noseGroup = new THREE.Group();
    noseGroup.userData.slot = 'noseCone';
    const noseMesh = this._createNoseCone(0.88, 2.3);
    noseMesh.position.y = cursorY;
    noseGroup.add(noseMesh);
    stage2.add(noseGroup);
    this.partMap.set('noseCone', noseGroup);

    // Reentry plasma sheath for atmospheric entry heating
    const plasmaGeo = new THREE.SphereGeometry(1.45, 20, 16, 0, Math.PI * 2, 0, Math.PI * 0.65);
    const plasmaMat = new THREE.MeshBasicMaterial({
      color: 0xff7b3d,
      transparent: true,
      opacity: 0,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
      depthWrite: false
    });
    this.reentryPlasma = new THREE.Mesh(plasmaGeo, plasmaMat);
    this.reentryPlasma.position.y = cursorY + 1.2;
    stage2.add(this.reentryPlasma);

    // Transonic Prandtl-Glauert Mach condensation vapor cone
    const machGeo = new THREE.ConeGeometry(2.8, 3.6, 24, 1, true);
    const machMat = new THREE.MeshBasicMaterial({
      color: 0xfffdfa,
      transparent: true,
      opacity: 0,
      side: THREE.DoubleSide,
      depthWrite: false
    });
    this.machCone = new THREE.Mesh(machGeo, machMat);
    this.machCone.position.y = cursorY - 2.4;
    this.machCone.visible = false;
    stage2.add(this.machCone);

    // Upper-stage navigation strobe beacon
    this.navStrobe = new THREE.Mesh(
      new THREE.SphereGeometry(0.11, 8, 8),
      new THREE.MeshBasicMaterial({ color: 0xe77b67 })
    );
    this.navStrobe.position.set(0.95, cursorY - 0.8, 0);
    stage2.add(this.navStrobe);

    this.root.add(stage2);
    this.stageGroups.push(stage2);
    this.totalHeight = cursorY + 2.3;

    this.applyExplodedView(this.exploded);

    if (animateSwap && typeof window !== 'undefined' && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      gsap.fromTo(this.root.scale, { x: 0.96, y: 0.96, z: 0.96 }, { x: 1, y: 1, z: 1, duration: 0.24, ease: 'power2.out' });
    }
  }

  applyExplodedView(exploded) {
    this.exploded = exploded;
    const offsets = {
      mainEngine: -1.4,
      fuelTank: -0.5,
      solidBoosters: -0.5,
      liquidBoosters: -0.5,
      stabilizers: -0.5,
      rocketBody: 0.7,
      heatShield: 1.4,
      landingLegs: 1.6,
      guidanceModule: 2.0,
      payload: 2.6,
      parachutes: 3.2,
      noseCone: 3.9
    };
    for (const slot of this.partMap.keys()) {
      this.explodeTargets.set(slot, exploded ? (offsets[slot] || 0) : 0);
    }
  }

  updateWorkshop(dt) {
    for (const [slot, group] of this.partMap.entries()) {
      const targetY = this.explodeTargets.get(slot) || 0;
      group.position.y = THREE.MathUtils.lerp(group.position.y, targetY, Math.min(1, dt * 8));
    }
  }

  highlightSlot(slotName) {
    this.selectedSlot = slotName;
    for (const [slot, group] of this.partMap.entries()) {
      const target = slot === slotName ? 1.04 : 1.0;
      group.scale.setScalar(target);
    }
  }

  detachStage(stageIndex) {
    const stageGroup = this.stageGroups[stageIndex];
    if (!stageGroup || !stageGroup.parent) return;

    const worldPos = new THREE.Vector3();
    const worldQuat = new THREE.Quaternion();
    stageGroup.getWorldPosition(worldPos);
    stageGroup.getWorldQuaternion(worldQuat);

    stageGroup.parent.remove(stageGroup);
    stageGroup.position.copy(worldPos);
    stageGroup.quaternion.copy(worldQuat);
    this.scene.add(stageGroup);

    // Turn off plumes on detached stage
    for (const p of this.plumeGroups) {
      if (p.userData.stageIndex === stageIndex) p.visible = false;
    }

    this.detachedStages.push({
      mesh: stageGroup,
      vel: new THREE.Vector3((Math.random() - 0.5) * 4, -8, (Math.random() - 0.5) * 4),
      rotVel: new THREE.Vector3(0.45, 0.25, 0.55),
      age: 0
    });
  }

  updateEffects({ throttle, engineIgnited, currentStage = 1, altitude = 0, speed = 0, bodyId = 'earth', shieldTempC = 20, pitchInput, yawInput, legsDeployed, parachuteDeployed, dt }) {
    const now = performance.now() * 0.001;
    const activeStageIdx = currentStage - 1;
    const glowOpacity = engineIgnited ? Math.min(0.95, 0.2 + throttle * 0.75) : 0;

    for (const mesh of this.engineGlowMeshes) {
      mesh.material.opacity = glowOpacity;
    }

    const vacuumExpansion = 1 + Math.min(0.85, altitude / 90000);
    const flicker = 0.92 + Math.sin(now * 48) * 0.08;

    for (const p of this.plumeGroups) {
      const isActive = engineIgnited && throttle > 0.02 && p.userData.stageIndex === activeStageIdx;
      p.visible = isActive;
      if (isActive) {
        const len = (0.45 + throttle * 0.95) * flicker;
        p.scale.set(vacuumExpansion, len, vacuumExpansion);
        p.userData.outerMat.opacity = 0.28 + throttle * 0.34;
        p.userData.innerMat.opacity = 0.55 + throttle * 0.38;
        p.userData.diamonds.forEach((dm, idx) => {
          dm.scale.setScalar(0.8 + Math.sin(now * 40 + idx) * 0.22);
        });
      }
    }

    for (const pivot of this.engineNozzlePivots) {
      pivot.rotation.x = THREE.MathUtils.lerp(pivot.rotation.x, (pitchInput || 0) * 0.14, 0.2);
      pivot.rotation.z = THREE.MathUtils.lerp(pivot.rotation.z, -(yawInput || 0) * 0.14, 0.2);
    }

    const targetLegAngle = legsDeployed ? -2.25 : 0;
    for (const leg of this.landingLegPivots) {
      leg.rotation.z = THREE.MathUtils.lerp(leg.rotation.z, targetLegAngle, 0.14);
    }

    if (this.parachuteGroup) {
      this.parachuteGroup.visible = Boolean(parachuteDeployed);
      if (parachuteDeployed) {
        this.parachuteGroup.rotation.z = Math.sin(now * 2.1) * 0.06;
        this.parachuteGroup.rotation.x = Math.cos(now * 1.7) * 0.04;
      }
    }

    if (this.reentryPlasma) {
      const heatAlpha = Math.max(0, Math.min(0.75, (shieldTempC - 220) / 1400));
      this.reentryPlasma.material.opacity = heatAlpha * (0.85 + Math.sin(now * 24) * 0.15);
      this.reentryPlasma.visible = heatAlpha > 0.02;
    }

    if (this.machCone) {
      const inTransonic = bodyId === 'earth' && altitude < 22000 && speed >= 305 && speed <= 460;
      this.machCone.visible = inTransonic;
      if (inTransonic) {
        const bell = 1 - Math.abs(speed - 365) / 95;
        this.machCone.material.opacity = Math.max(0, Math.min(0.46, bell * 0.46));
        const s = 0.92 + Math.sin(now * 35) * 0.08;
        this.machCone.scale.set(s, 1, s);
      }
    }

    if (this.navStrobe) {
      const blink = Math.sin(now * 6) > 0.45;
      this.navStrobe.visible = blink;
    }

    for (let i = this.detachedStages.length - 1; i >= 0; i--) {
      const ds = this.detachedStages[i];
      ds.age += dt;
      ds.vel.y -= 9.81 * dt;
      ds.mesh.position.addScaledVector(ds.vel, dt);
      ds.mesh.rotation.x += ds.rotVel.x * dt;
      ds.mesh.rotation.z += ds.rotVel.z * dt;
      if (ds.age > 14 || ds.mesh.position.y < -15) {
        this.scene.remove(ds.mesh);
        this.detachedStages.splice(i, 1);
      }
    }
  }

  clearDetached() {
    for (const ds of this.detachedStages) {
      this.scene.remove(ds.mesh);
    }
    this.detachedStages = [];
  }

  getSelectableSlotFromObject(obj) {
    let cur = obj;
    while (cur && cur !== this.root) {
      if (cur.userData?.slot) return cur.userData.slot;
      cur = cur.parent;
    }
    return null;
  }
}
