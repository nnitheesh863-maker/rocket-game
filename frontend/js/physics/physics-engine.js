import * as THREE from 'three';
import { getBody, computeGravity } from './gravity.js';
import { computeAerodynamics } from './aerodynamics.js';
import { computePropulsion } from './propulsion.js';
import { consumeFuel, getFuelSummary } from './fuel-system.js';
import { updateThermalSystem } from './thermal-system.js';
import { computeOrbitalElements } from './orbital-mechanics.js';
import { createStageState, performStageSeparation, computeCurrentMass } from './staging.js';
import { evaluateParachuteDeployment, evaluateSurfaceContact } from './landing-physics.js';

export class AerospacePhysicsEngine {
  constructor() {
    this.reset(null, null);
  }

  reset(rocketConfig, rocketSpecs, mission = null) {
    this.rocketConfig = rocketConfig;
    this.rocketSpecs = rocketSpecs;
    this.mission = mission;
    this.bodyId = mission?.startBody || 'earth';
    const body = getBody(this.bodyId);

    this.stageState = rocketConfig && rocketSpecs
      ? createStageState(rocketConfig, rocketSpecs)
      : null;

    // Planet-centered SI coordinates: launchpad sits at (0, R, 0)
    this.rVec = { x: 0, y: body.radius, z: 0 };
    this.vVec = { x: 0, y: 0, z: 0 };
    this.accVec = { x: 0, y: 0, z: 0 };

    // Orientation quaternion: identity points rocket nose along +Y (local zenith)
    this.quaternion = new THREE.Quaternion();
    this.angularVel = { pitch: 0, yaw: 0, roll: 0 };

    this.engineIgnited = false;
    this.throttle = 0;
    this.launched = false;
    this.onPad = true;
    this.crashed = false;
    this.crashReason = '';
    this.timeWarp = 1;
    this.sasEnabled = true;

    this.parachuteDeployed = false;
    this.legsDeployed = false;
    this.payloadDeployed = false;

    this.engineTempK = 293.15;
    this.shieldTempK = 293.15;
    this.elapsedSec = 0;
    this.maxAltitude = 0;
    this.maxSpeed = 0;
    this.maxQ = 0;
    this.travelDistance = 0;
    this.overheatTimer = 0;
    this.maxQTimer = 0;

    // Interplanetary transfer state for Levels 4 & 5
    this.transferPhase = 'earth_ascent'; // earth_ascent | parking_orbit | transfer_burn | transit | target_approach | target_orbit | entry | landed
    this.transferProgress = 0;
  }

  ignite() {
    if (this.crashed) return;
    this.engineIgnited = true;
    if (this.throttle < 0.25) this.throttle = 1.0;
  }

  shutdown() {
    this.engineIgnited = false;
    this.throttle = 0;
  }

  setThrottle(val) {
    this.throttle = Math.max(0, Math.min(1, val));
  }

  toggleSas() {
    this.sasEnabled = !this.sasEnabled;
    return this.sasEnabled;
  }

  cycleTimeWarp() {
    if (this.getCurrentAltitude() < 35000) {
      this.timeWarp = 1;
      return { timeWarp: 1, capped: true };
    }
    this.timeWarp = this.timeWarp === 1 ? 2 : this.timeWarp === 2 ? 4 : 1;
    return { timeWarp: this.timeWarp, capped: false };
  }

  separateStage() {
    if (!this.stageState) return { separated: false };
    return performStageSeparation(this.stageState);
  }

  deployParachute(altitudeMeters, dynamicPressure) {
    const check = evaluateParachuteDeployment({
      hasParachute: (this.rocketConfig?.parachutes?.chuteCdArea || 0) > 0,
      alreadyDeployed: this.parachuteDeployed,
      altitudeMeters,
      dynamicPressure,
      bodyId: this.bodyId
    });
    if (check.ok) {
      this.parachuteDeployed = true;
    }
    return check;
  }

  toggleLandingLegs() {
    if ((this.rocketConfig?.landingLegs?.maxLandingVel || 0) <= 4) {
      return { ok: false, reason: 'No deployable landing legs installed' };
    }
    this.legsDeployed = !this.legsDeployed;
    return { ok: true, deployed: this.legsDeployed };
  }

  transitionToBody(newBodyId, startAltitudeMeters, initialSpeedHorizontal, initialSpeedVertical = 0) {
    this.bodyId = newBodyId;
    const body = getBody(newBodyId);
    this.rVec = { x: 0, y: body.radius + startAltitudeMeters, z: 0 };
    this.vVec = { x: initialSpeedHorizontal, y: initialSpeedVertical, z: 0 };
    this.quaternion.identity();
    if (initialSpeedVertical < 0) {
      // Point upright for atmospheric entry / retro burn
      this.quaternion.setFromEuler(new THREE.Euler(0, 0, 0));
    }
    this.onPad = false;
  }

  step(dt, controls = {}) {
    if (!this.stageState || this.crashed) return this.getTelemetrySnapshot();

    const stepDt = dt * (this.getCurrentAltitude() > 60000 ? this.timeWarp : 1);
    this.elapsedSec += stepDt;

    const body = getBody(this.bodyId);
    const rMag = Math.hypot(this.rVec.x, this.rVec.y, this.rVec.z);
    const altitude = Math.max(0, rMag - body.radius);
    const speed = Math.hypot(this.vVec.x, this.vVec.y, this.vVec.z);

    // 1. Guidance & Rotational Dynamics
    const authority = (this.rocketConfig?.guidanceModule?.controlAuthority || 1.0) * (controls.sensitivity || 1.0);
    const gimbalActive = this.engineIgnited && this.throttle > 0.01 ? 1.0 : 0.25;
    const pitchCmd = (controls.pitch || 0) * authority * gimbalActive;
    const yawCmd = (controls.yaw || 0) * authority * gimbalActive;
    const rollCmd = (controls.roll || 0) * authority;

    const stabFactor = (this.rocketSpecs?.stabilityScore || 70) / 100;
    const baseDamping = 0.90 + stabFactor * 0.04;
    const noSteering = Math.abs(pitchCmd) < 0.02 && Math.abs(yawCmd) < 0.02 && Math.abs(rollCmd) < 0.02;
    const damping = this.sasEnabled && noSteering ? 0.72 : baseDamping;
    this.angularVel.pitch = (this.angularVel.pitch + pitchCmd * 1.15 * stepDt) * damping;
    this.angularVel.yaw = (this.angularVel.yaw + yawCmd * 1.15 * stepDt) * damping;
    this.angularVel.roll = (this.angularVel.roll + rollCmd * 1.4 * stepDt) * damping;

    if (!this.onPad) {
      const dq = new THREE.Quaternion().setFromEuler(new THREE.Euler(
        this.angularVel.pitch * stepDt,
        this.angularVel.roll * stepDt,
        -this.angularVel.yaw * stepDt,
        'XYZ'
      ));
      this.quaternion.multiply(dq).normalize();
    }

    // Rocket thrust axis in world coordinates (local +Y)
    const upAxis = new THREE.Vector3(0, 1, 0).applyQuaternion(this.quaternion).normalize();

    // 2. Aerodynamics
    const chuteArea = this.parachuteDeployed ? (this.rocketConfig?.parachutes?.chuteCdArea || 0) : 0;
    const aero = computeAerodynamics({
      velocity: this.vVec,
      altitudeMeters: altitude,
      timeSec: this.elapsedSec,
      bodyId: this.bodyId,
      dragCd: this.rocketSpecs.dragCd,
      dragArea: this.rocketSpecs.dragArea,
      chuteCdArea: chuteArea
    });

    // 3. Propulsion & Fuel Burn
    const fuelSum = getFuelSummary(this.stageState);
    const hasFuel = fuelSum.activeFuelKg > 0.05;
    const prop = computePropulsion({
      engineIgnited: this.engineIgnited && hasFuel,
      throttle: this.throttle,
      ambientPressure: aero.pressure,
      bodyId: this.bodyId,
      stageState: this.stageState,
      rocketSpecs: this.rocketSpecs
    });

    if (this.engineIgnited && hasFuel) {
      consumeFuel(this.stageState, this.rocketSpecs, this.throttle, aero.pressure, stepDt);
    } else if (this.engineIgnited && !hasFuel && this.stageState.srbFuel <= 0) {
      // Auto-cut engine glow when active stage fuel hits 0
      this.engineIgnited = false;
    }

    const mass = computeCurrentMass(this.stageState);
    const localG = computeGravity(altitude, this.bodyId);

    // 4. Gravity Vector (applied once, directed toward planet center)
    const invR = 1 / Math.max(1, rMag);
    const gx = -localG * this.rVec.x * invR;
    const gy = -localG * this.rVec.y * invR;
    const gz = -localG * this.rVec.z * invR;

    // 5. Net Forces -> Acceleration (F = ma)
    const thrustX = upAxis.x * prop.thrustNewtons;
    const thrustY = upAxis.y * prop.thrustNewtons;
    const thrustZ = upAxis.z * prop.thrustNewtons;

    const ax = (thrustX + aero.dragForce.x) / mass + gx;
    const ay = (thrustY + aero.dragForce.y) / mass + gy;
    const az = (thrustZ + aero.dragForce.z) / mass + gz;

    // Pad clamp while TWR < 1.0 on launchpad
    if (this.onPad) {
      const radialAcc = ax * (this.rVec.x * invR) + ay * (this.rVec.y * invR) + az * (this.rVec.z * invR);
      if (radialAcc > 0.05 && prop.thrustNewtons > mass * localG) {
        this.onPad = false;
        this.launched = true;
      } else {
        this.vVec = { x: 0, y: 0, z: 0 };
        this.accVec = { x: 0, y: 0, z: 0 };
      }
    }

    if (!this.onPad) {
      this.accVec = { x: ax, y: ay, z: az };
      this.vVec.x += ax * stepDt;
      this.vVec.y += ay * stepDt;
      this.vVec.z += az * stepDt;

      const dx = this.vVec.x * stepDt;
      const dy = this.vVec.y * stepDt;
      const dz = this.vVec.z * stepDt;
      this.rVec.x += dx;
      this.rVec.y += dy;
      this.rVec.z += dz;
      this.travelDistance += Math.hypot(dx, dy, dz);
    }

    // 6. Thermal & Structural Integrity
    const thermal = updateThermalSystem({
      engineTempK: this.engineTempK,
      shieldTempK: this.shieldTempK,
      engineIgnited: this.engineIgnited,
      throttle: this.throttle,
      hasFuel,
      atmosphericDensity: aero.density,
      speed,
      maxEngineTempK: this.rocketSpecs.maxTempK,
      maxShieldTempK: this.rocketSpecs.heatShieldK,
      dt: stepDt
    });
    this.engineTempK = thermal.engineTempK;
    this.shieldTempK = thermal.shieldTempK;

    if (thermal.engineOverheat) {
      this.overheatTimer += stepDt;
      if (this.overheatTimer > 3.5) {
        this.crashed = true;
        this.crashReason = 'Main engine thermal failure (sustained over-temperature)';
      }
    } else {
      this.overheatTimer = Math.max(0, this.overheatTimer - stepDt * 0.5);
    }

    const stressLimit = this.rocketConfig?.rocketBody?.maxStressPa || 55000;
    if (aero.dynamicPressure > stressLimit * 1.35) {
      this.maxQTimer += stepDt;
      if (this.maxQTimer > 2.0) {
        this.crashed = true;
        this.crashReason = `Airframe structural breakup at ${(aero.dynamicPressure / 1000).toFixed(1)} kPa Max-Q`;
      }
    } else {
      this.maxQTimer = Math.max(0, this.maxQTimer - stepDt);
    }

    if (thermal.shieldOverheat && speed > 1800) {
      this.crashed = true;
      this.crashReason = 'Atmospheric entry thermal shield breach';
    }

    // 7. Surface Contact & Landing Check
    const newR = Math.hypot(this.rVec.x, this.rVec.y, this.rVec.z);
    const newAlt = newR - body.radius;
    const radialVel = (this.vVec.x * this.rVec.x + this.vVec.y * this.rVec.y + this.vVec.z * this.rVec.z) / Math.max(1, newR);
    const horizSpeed = Math.sqrt(Math.max(0, (this.vVec.x ** 2 + this.vVec.y ** 2 + this.vVec.z ** 2) - radialVel ** 2));

    const localNormal = new THREE.Vector3(this.rVec.x, this.rVec.y, this.rVec.z).normalize();
    const tiltDeg = THREE.MathUtils.radToDeg(upAxis.angleTo(localNormal));

    if (!this.onPad && newAlt <= 0 && radialVel < 0) {
      const contact = evaluateSurfaceContact({
        altitudeMeters: newAlt,
        verticalVelocity: Math.abs(radialVel),
        horizontalSpeed: horizSpeed,
        tiltDeg,
        legsDeployed: this.legsDeployed,
        maxLegLandingVel: (this.rocketConfig?.landingLegs?.maxLandingVel || 4.5) * (this.rocketSpecs?.landingMultiplier || 1)
      });

      // Clamp to surface
      const scale = body.radius / Math.max(1, newR);
      this.rVec.x *= scale;
      this.rVec.y *= scale;
      this.rVec.z *= scale;
      this.vVec = { x: 0, y: 0, z: 0 };

      if (contact.crashed) {
        this.crashed = true;
        this.crashReason = contact.reason;
      } else if (contact.contacted) {
        this.transferPhase = 'landed';
        this.engineIgnited = false;
        this.throttle = 0;
        this.lastLandingVelocity = contact.impactSpeed;
      }
    }

    // Track flight peaks
    const finalAlt = Math.max(0, Math.hypot(this.rVec.x, this.rVec.y, this.rVec.z) - body.radius);
    const finalSpeed = Math.hypot(this.vVec.x, this.vVec.y, this.vVec.z);
    if (finalAlt > this.maxAltitude) this.maxAltitude = finalAlt;
    if (finalSpeed > this.maxSpeed) this.maxSpeed = finalSpeed;
    if (aero.dynamicPressure > this.maxQ) this.maxQ = aero.dynamicPressure;

    return this.getTelemetrySnapshot(prop, aero, thermal, localG, mass, tiltDeg, radialVel, horizSpeed);
  }

  getCurrentAltitude() {
    const body = getBody(this.bodyId);
    return Math.max(0, Math.hypot(this.rVec.x, this.rVec.y, this.rVec.z) - body.radius);
  }

  getTelemetrySnapshot(prop = null, aero = null, thermal = null, localG = null, mass = null, tiltDeg = 0, radialVel = 0, horizSpeed = 0) {
    const body = getBody(this.bodyId);
    const rMag = Math.hypot(this.rVec.x, this.rVec.y, this.rVec.z);
    const altitude = Math.max(0, rMag - body.radius);
    const speed = Math.hypot(this.vVec.x, this.vVec.y, this.vVec.z);
    const g = localG ?? computeGravity(altitude, this.bodyId);
    const m = mass ?? (this.stageState ? computeCurrentMass(this.stageState) : 1000);
    const thrust = prop?.thrustNewtons || 0;
    const twr = thrust / (m * g);
    const fuel = this.stageState ? getFuelSummary(this.stageState) : { activeFuelKg: 0, activeFuelPct: 100, totalRemainingKg: 0, totalRemainingPct: 100 };
    const orbital = computeOrbitalElements(this.rVec, this.vVec, this.bodyId);

    const accMag = Math.hypot(this.accVec.x, this.accVec.y, this.accVec.z);
    const integrityPct = Math.max(0, Math.round(100 - Math.max(this.overheatTimer * 22, this.maxQTimer * 35)));

    // Local visual position scaled safely for Three.js camera & launchpad
    const visualY = altitude < 1500 ? altitude : 1500 + (altitude - 1500) * 0.08;
    const visualX = this.rVec.x * (altitude < 1500 ? 1 : 0.05);
    const visualZ = this.rVec.z * (altitude < 1500 ? 1 : 0.05);

    return {
      bodyId: this.bodyId,
      activeBody: this.bodyId,
      altitude,
      speed,
      verticalSpeed: radialVel,
      horizontalSpeed: horizSpeed,
      acceleration: accMag,
      thrustNewtons: thrust,
      twr,
      massKg: m,
      dynamicPressurePa: aero?.dynamicPressure || 0,
      atmosphericPressurePa: aero?.pressure || body.surfacePressure,
      engineTempC: (thermal?.engineTempC ?? (this.engineTempK - 273.15)),
      shieldTempC: (thermal?.shieldTempC ?? (this.shieldTempK - 273.15)),
      engineOverheat: thermal?.engineOverheat || false,
      engineTempRatio: thermal?.engineTempRatio || 0,
      throttle: this.throttle,
      engineIgnited: this.engineIgnited,
      fuelPct: fuel.totalRemainingPct,
      stageFuelPct: fuel.activeFuelPct,
      stageFuelKg: fuel.activeFuelKg,
      currentStage: (this.stageState?.currentStage || 0) + 1,
      totalStages: this.stageState?.totalStages || 1,
      hasSeparated: this.stageState?.hasSeparated || false,
      distanceMeters: this.travelDistance,
      pitchDeg: 90 - tiltDeg,
      tiltDeg,
      integrityPct,
      orbital,
      onPad: this.onPad,
      launched: this.launched,
      crashed: this.crashed,
      crashReason: this.crashReason,
      parachuteDeployed: this.parachuteDeployed,
      legsDeployed: this.legsDeployed,
      payloadDeployed: this.payloadDeployed,
      elapsedSec: this.elapsedSec,
      maxAltitude: this.maxAltitude,
      maxSpeed: this.maxSpeed,
      maxQ: this.maxQ,
      lastLandingVelocity: this.lastLandingVelocity,
      transferPhase: this.transferPhase,
      sasEnabled: this.sasEnabled,
      timeWarp: this.timeWarp,
      machNumber: this.bodyId === 'earth' && altitude < 85000 ? speed / 340.3 : 0,
      visualPos: new THREE.Vector3(visualX, visualY, visualZ),
      quaternion: this.quaternion
    };
  }
}
