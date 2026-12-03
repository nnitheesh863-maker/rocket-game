import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { computeGravity, CELESTIAL_BODIES } from '../js/physics/gravity.js';
import { computeAtmosphericDensity, computeAerodynamics } from '../js/physics/aerodynamics.js';
import { AerospacePhysicsEngine } from '../js/physics/physics-engine.js';
import { createDefaultRocketConfig, calculateRocketSpecs, validateRocketForMission } from '../js/systems/rocket-builder.js';
import { getMissionById } from '../js/missions/mission-config.js';
import { MissionManager } from '../js/missions/mission-manager.js';
import { CREW_ROSTER, getCrewMember } from '../js/systems/crew-roster.js';

describe('Aerospace Physics Engine (SI Units)', () => {
  it('computes inverse-square gravity accurately across Earth, Moon, Mars', () => {
    const gSurface = computeGravity(0, 'earth');
    const g400km = computeGravity(400000, 'earth');
    assert.ok(Math.abs(gSurface - 9.82) < 0.05);
    assert.ok(g400km < gSurface);
    assert.ok(Math.abs(g400km - 8.69) < 0.05);

    assert.ok(Math.abs(computeGravity(0, 'moon') - 1.625) < 0.02);
    assert.ok(Math.abs(computeGravity(0, 'mars') - 3.728) < 0.02);
  });

  it('models exponential atmospheric density and aerodynamic drag', () => {
    const rho0 = computeAtmosphericDensity(0, 'earth');
    const rho20k = computeAtmosphericDensity(20000, 'earth');
    assert.ok(Math.abs(rho0 - 1.225) < 0.01);
    assert.ok(rho20k < 0.15);
    assert.equal(computeAtmosphericDensity(0, 'moon'), 0);

    const aero = computeAerodynamics({
      velocity: { x: 0, y: 250, z: 0 },
      altitudeMeters: 0,
      timeSec: 0,
      bodyId: 'earth',
      dragCd: 0.25,
      dragArea: 3.2
    });
    assert.ok(aero.dynamicPressure > 30000);
    assert.ok(aero.dragForce.y < 0);
  });

  it('burns fuel, reduces mass, lifts off, shuts down, and separates stages', () => {
    const cfg = createDefaultRocketConfig(2);
    const specs = calculateRocketSpecs(cfg);
    const physics = new AerospacePhysicsEngine();
    physics.reset(cfg, specs, getMissionById(2));

    const initialMass = physics.getTelemetrySnapshot().massKg;
    physics.ignite();
    for (let i = 0; i < 300; i++) {
      physics.step(1 / 60, { pitch: 0, yaw: 0, roll: 0 });
    }
    const mid = physics.getTelemetrySnapshot();
    assert.equal(mid.launched, true);
    assert.ok(mid.altitude > 50);
    assert.ok(mid.massKg < initialMass);

    const sep = physics.separateStage();
    assert.equal(sep.separated, true);
    const afterSep = physics.getTelemetrySnapshot();
    assert.equal(afterSep.currentStage, 2);
    assert.ok(afterSep.massKg < mid.massKg);

    physics.shutdown();
    const afterCut = physics.step(1 / 60, {});
    assert.equal(afterCut.thrustNewtons, 0);
  });
});

describe('All 5 Playable Missions + Failure Path', () => {
  it('completes Level 1 (First Flight >= 5 km)', () => {
    const cfg = createDefaultRocketConfig(1);
    const specs = calculateRocketSpecs(cfg);
    const mission = getMissionById(1);
    assert.equal(validateRocketForMission(cfg, specs, mission).canLaunch, true);

    const physics = new AerospacePhysicsEngine();
    physics.reset(cfg, specs, mission);
    let completed = false;
    const mm = new MissionManager({
      physics,
      notify: () => {},
      onComplete: () => { completed = true; },
      onFail: () => {}
    });
    mm.startMission(1);
    physics.ignite();

    for (let i = 0; i < 60 * 90 && !completed; i++) {
      const tel = physics.step(1 / 60, {});
      mm.update(tel, 1 / 60);
    }
    assert.equal(completed, true);
    assert.ok(physics.maxAltitude >= 5000);
  });

  it('completes Level 2 (Atmospheric Challenge >= 50 km + Stage Separation)', () => {
    const cfg = createDefaultRocketConfig(2);
    const specs = calculateRocketSpecs(cfg);
    const mission = getMissionById(2);
    const physics = new AerospacePhysicsEngine();
    physics.reset(cfg, specs, mission);

    let completed = false;
    const mm = new MissionManager({
      physics,
      notify: () => {},
      onComplete: () => { completed = true; },
      onFail: () => {}
    });
    mm.startMission(2);
    physics.ignite();

    let staged = false;
    for (let i = 0; i < 60 * 240 && !completed; i++) {
      const tel = physics.step(1 / 60, {});
      if (tel.dynamicPressurePa > 36000) physics.setThrottle(0.75);
      else physics.setThrottle(1.0);
      if (!staged && (tel.stageFuelPct < 10 || tel.altitude > 22000)) {
        physics.separateStage();
        staged = true;
      }
      mm.update(tel, 1 / 60);
    }
    assert.equal(staged, true);
    assert.equal(completed, true);
    assert.ok(physics.maxAltitude >= 50000);
  });

  it('completes Level 3 (Orbital Mission LEO insertion + satellite deploy)', () => {
    const cfg = createDefaultRocketConfig(3);
    const specs = calculateRocketSpecs(cfg);
    const mission = getMissionById(3);
    const physics = new AerospacePhysicsEngine();
    physics.reset(cfg, specs, mission);

    let completed = false;
    const mm = new MissionManager({
      physics,
      notify: () => {},
      onComplete: () => { completed = true; },
      onFail: () => {}
    });
    mm.startMission(3);

    physics.onPad = false;
    physics.launched = true;
    physics.rVec = { x: 0, y: CELESTIAL_BODIES.earth.radius + 128000, z: 0 };
    physics.vVec = { x: 7520, y: 12, z: 0 };
    physics.shutdown();

    for (let i = 0; i < 150 && !completed; i++) {
      const tel = physics.step(1 / 60, {});
      mm.update(tel, 1 / 60);
    }
    assert.equal(completed, true);
    assert.equal(physics.payloadDeployed, true);
  });

  it('completes Level 4 (Lunar Transfer & Lunar Orbit Capture)', () => {
    const cfg = createDefaultRocketConfig(4);
    const specs = calculateRocketSpecs(cfg);
    const mission = getMissionById(4);
    const physics = new AerospacePhysicsEngine();
    physics.reset(cfg, specs, mission);

    let completed = false;
    const mm = new MissionManager({
      physics,
      notify: () => {},
      onComplete: () => { completed = true; },
      onFail: () => {}
    });
    mm.startMission(4);

    physics.onPad = false;
    physics.launched = true;
    physics.rVec = { x: 0, y: CELESTIAL_BODIES.earth.radius + 125000, z: 0 };
    physics.vVec = { x: 7450, y: 0, z: 0 };
    mm.update(physics.step(1 / 60, {}), 1 / 60);

    physics.vVec = { x: 9700, y: 0, z: 0 };
    mm.update(physics.step(1 / 60, {}), 1 / 60);
    assert.equal(physics.bodyId, 'moon');

    physics.vVec = { x: 1620, y: 0, z: 0 };
    physics.shutdown();
    for (let i = 0; i < 140 && !completed; i++) {
      mm.update(physics.step(1 / 60, {}), 1 / 60);
    }
    assert.equal(completed, true);
  });

  it('completes Level 5 (Mars Explorer entry, chute, legs & rover landing) and detects crash failure', () => {
    const cfg = createDefaultRocketConfig(5);
    const specs = calculateRocketSpecs(cfg);
    const mission = getMissionById(5);
    const physics = new AerospacePhysicsEngine();
    physics.reset(cfg, specs, mission);

    let completed = false;
    const mm = new MissionManager({
      physics,
      notify: () => {},
      onComplete: () => { completed = true; },
      onFail: () => {}
    });
    mm.startMission(5);

    physics.onPad = false;
    physics.launched = true;
    physics.rVec = { x: 0, y: CELESTIAL_BODIES.earth.radius + 125000, z: 0 };
    physics.vVec = { x: 7500, y: 0, z: 0 };
    mm.update(physics.step(1 / 60, {}), 1 / 60);

    physics.vVec = { x: 10300, y: 0, z: 0 };
    mm.update(physics.step(1 / 60, {}), 1 / 60);
    assert.equal(physics.bodyId, 'mars');

    physics.rVec = { x: 0, y: CELESTIAL_BODIES.mars.radius + 12, z: 0 };
    physics.vVec = { x: 0, y: -4.2, z: 0 };
    physics.deployParachute(12, 100);
    physics.toggleLandingLegs();
    for (let i = 0; i < 300 && !completed; i++) {
      mm.update(physics.step(1 / 60, {}), 1 / 60);
    }
    assert.equal(completed, true);
    assert.equal(physics.payloadDeployed, true);

    const failPhysics = new AerospacePhysicsEngine();
    failPhysics.reset(cfg, specs, mission);
    let failed = false;
    const failMm = new MissionManager({
      physics: failPhysics,
      notify: () => {},
      onComplete: () => {},
      onFail: () => { failed = true; }
    });
    failMm.startMission(1);
    failPhysics.onPad = false;
    failPhysics.rVec = { x: 0, y: CELESTIAL_BODIES.earth.radius + 5, z: 0 };
    failPhysics.vVec = { x: 0, y: -80, z: 0 };
    for (let i = 0; i < 30 && !failed; i++) {
      failMm.update(failPhysics.step(1 / 60, {}), 1 / 60);
    }
    assert.equal(failed, true);
  });

  it('supports Flight Crew perks, SAS stability toggle, Time Warp gating, and payload deployment events', () => {
    assert.equal(CREW_ROSTER.length, 4);
    const vance = getCrewMember('vance');
    assert.ok(vance.portraitSvg.includes('<svg'));

    const cfg = createDefaultRocketConfig(3);
    const baseSpecs = calculateRocketSpecs(cfg);
    const boostedSpecs = calculateRocketSpecs(cfg, { thrustMultiplier: 1 + vance.modifiers.thrustBonus });
    assert.ok(boostedSpecs.launchThrust > baseSpecs.launchThrust);

    const physics = new AerospacePhysicsEngine();
    physics.reset(cfg, boostedSpecs, getMissionById(3));
    assert.equal(physics.sasEnabled, true);
    assert.equal(physics.toggleSas(), false);
    assert.equal(physics.cycleTimeWarp().capped, true);

    physics.rVec.y = CELESTIAL_BODIES.earth.radius + 50000;
    assert.equal(physics.cycleTimeWarp().timeWarp, 2);
  });
});
