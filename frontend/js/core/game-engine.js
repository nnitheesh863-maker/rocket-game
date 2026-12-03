import * as THREE from 'three';
import { GameLoop } from './game-loop.js';
import { RendererManager } from '../three/renderer.js';
import { SceneManager } from '../three/scene-manager.js';
import { LightingRig } from '../three/lighting.js';
import { CameraManager } from '../three/camera-manager.js';
import { EarthSystem } from '../three/earth.js';
import { Launchpad } from '../three/launchpad.js';
import { RocketModel } from '../three/rocket-model.js';
import { ParticleSystem } from '../three/particles.js';
import { SpaceEnvironment } from '../three/environment.js';
import { AerospacePhysicsEngine } from '../physics/physics-engine.js';
import { RapierCollisionWorld } from '../physics/rapier-collision.js';
import { MissionManager } from '../missions/mission-manager.js';
import { KeyboardController } from '../controls/keyboard.js';
import { MousePicker } from '../controls/mouse.js';
import { ThrottleController } from '../controls/throttle.js';
import { TouchControlsManager } from '../controls/touch-controls.js';
import { FlightHUD } from '../ui/hud.js';
import { notifications } from '../ui/notifications.js';
import { audioManager } from '../systems/audio-manager.js';
import { computeMissionRewards } from '../systems/reward-manager.js';
import { evaluateAchievements } from '../systems/achievement-manager.js';
import { gameState } from '../game-state.js';
import { api } from '../network/api.js';
import { socketClient } from '../network/socket.js';

export class GameEngine {
  constructor(canvas, router) {
    this.canvas = canvas;
    this.router = router;
    this.mode = 'menu';

    this.rendererManager = new RendererManager(canvas);
    this.sceneManager = new SceneManager();
    this.lighting = new LightingRig(this.sceneManager.scene);
    this.cameraManager = new CameraManager(canvas);
    this.earth = new EarthSystem(this.sceneManager.scene);
    this.launchpad = new Launchpad(this.sceneManager.scene);
    this.rocketModel = new RocketModel(this.sceneManager.scene);
    this.particles = new ParticleSystem(this.sceneManager.scene);
    this.environment = new SpaceEnvironment(this.sceneManager.scene);

    this.physics = new AerospacePhysicsEngine();
    this.rapier = new RapierCollisionWorld();
    this.rapier.init();

    this.hud = null;
    this.missionManager = null;
    this.onWorkshopPick = null;
    this.countdownActive = false;
    this.countdownTimer = null;

    this.throttleCtrl = new ThrottleController((val) => {
      this.physics.setThrottle(val);
    });

    this.keyboard = new KeyboardController({
      onIgnite: () => this.handleIgniteRequest(),
      onShutdown: () => this.handleEmergencyShutdown(),
      onPause: () => this.togglePause(),
      onStage: () => this.handleStageSeparation(),
      onParachute: () => this.handleParachute(),
      onLandingLegs: () => this.handleLandingLegs(),
      onToggleSas: () => this.handleToggleSas(),
      onCamera: (cam) => this.setFlightCamera(cam)
    });

    this.touchControls = new TouchControlsManager({
      onIgnite: () => this.handleIgniteRequest(),
      onShutdown: () => this.handleEmergencyShutdown(),
      onStage: () => this.handleStageSeparation(),
      onParachute: () => this.handleParachute(),
      onLandingLegs: () => this.handleLandingLegs(),
      onToggleSas: () => this.handleToggleSas(),
      onCycleWarp: () => this.handleCycleWarp(),
      onCamera: (cam) => this.setFlightCamera(cam)
    });

    this.mousePicker = new MousePicker(canvas, this.cameraManager.camera, (slot) => {
      this.onWorkshopPick?.(slot);
    });

    this.loop = new GameLoop({
      fixedStep: 1 / 60,
      onPhysicsStep: (dt) => this._stepSimulation(dt),
      onRender: (dt, elapsed) => this._renderFrame(dt, elapsed)
    });

    this.applySettings(gameState.settings);
    this.loop.start();
  }

  applySettings(settings) {
    this.rendererManager.applySettings(settings);
    this.particles.setQuality(settings.quality, settings.performanceMode);
    this.cameraManager.applySettings(settings);
    this.keyboard.setEnabled(settings.keyboardEnabled);
    audioManager.applySettings(settings);
  }

  enterMenu() {
    this._clearCountdown();
    audioManager.stopAllLoops();
    this.mode = 'menu';
    this.loop.setPaused(false);
    this.sceneManager.setMode('menu');
    this.cameraManager.setAppMode('menu');
    this.earth.configureForMode('menu');
    this.environment.configureForMode('menu');
    this.launchpad.setVisible(false);
    this.particles.clear();
    this.mousePicker.setTarget(false, null);

    this.rocketModel.rebuild(gameState.rocketConfig);
    const isNarrow = typeof window !== 'undefined' && window.innerWidth < 760;
    this.rocketModel.root.position.set(isNarrow ? 0 : -4.5, isNarrow ? 0.5 : 1.5, 0);
    this.rocketModel.root.rotation.set(0.08, 0, isNarrow ? -0.06 : -0.14);
  }

  enterWorkshop() {
    this._clearCountdown();
    audioManager.stopAllLoops();
    this.mode = 'workshop';
    this.loop.setPaused(false);
    this.sceneManager.setMode('workshop');
    this.cameraManager.setAppMode('workshop');
    this.earth.configureForMode('workshop');
    this.environment.configureForMode('workshop');
    this.launchpad.setVisible(false);
    this.particles.clear();

    this.rocketModel.rebuild(gameState.rocketConfig);
    this.rocketModel.root.position.set(0, 0, 0);
    this.rocketModel.root.rotation.set(0, 0, 0);
    this.mousePicker.setTarget(true, this.rocketModel);
  }

  enterFlight(rootEl) {
    this._clearCountdown();
    this.mode = 'flight';
    this.loop.setPaused(false);
    this.sceneManager.setMode('flight');
    this.cameraManager.setAppMode('flight');
    this.earth.configureForMode('flight');
    this.environment.configureForMode('flight');
    this.launchpad.setVisible(true);
    this.particles.clear();
    this.mousePicker.setTarget(false, null);

    const specs = gameState.getRocketSpecs();
    this.rocketModel.rebuild(gameState.rocketConfig);
    this.rocketModel.applyExplodedView(false);
    this.rocketModel.root.position.set(0, 3.15, 0);
    this.rocketModel.root.quaternion.identity();

    this.hud = new FlightHUD(rootEl, gameState.progress.selectedCrewId);
    this.throttleCtrl.clear();
    this.throttleCtrl.attachSlider(rootEl.querySelector('#desktop-throttle-slider'));
    this.throttleCtrl.attachSlider(rootEl.querySelector('#mobile-throttle-slider'));
    this.throttleCtrl.syncUI(0);

    this.touchControls.mount(rootEl);
    if (gameState.settings.forceMobileControls) {
      rootEl.querySelector('.mobile-controls-layer').style.display = 'flex';
    }

    rootEl.querySelector('#btn-ignite')?.addEventListener('click', () => this.handleIgniteRequest());
    rootEl.querySelector('#btn-stage')?.addEventListener('click', () => this.handleStageSeparation());
    rootEl.querySelector('#btn-parachute')?.addEventListener('click', () => this.handleParachute());
    rootEl.querySelector('#btn-landing-legs')?.addEventListener('click', () => this.handleLandingLegs());
    rootEl.querySelector('#btn-sas')?.addEventListener('click', () => this.handleToggleSas());
    rootEl.querySelector('#btn-warp')?.addEventListener('click', () => this.handleCycleWarp());
    rootEl.querySelector('#btn-shutdown')?.addEventListener('click', () => this.handleEmergencyShutdown());
    rootEl.querySelector('#btn-hud-pause')?.addEventListener('click', () => this.togglePause());
    rootEl.querySelector('#btn-hud-abort')?.addEventListener('click', () => {
      audioManager.stopAllLoops();
      this.router.navigate('workshop');
    });

    rootEl.querySelectorAll('#camera-mode-pills .camera-pill').forEach((pill) => {
      pill.addEventListener('click', () => this.setFlightCamera(pill.dataset.cam));
    });

    this.missionManager = new MissionManager({
      physics: this.physics,
      notify: (msg, type = 'info') => {
        notifications.show(msg, type);
        this.hud?.pushFeed(msg);
      },
      comms: (line) => {
        this.hud?.showComms(line);
        this.hud?.pushFeed(line);
      },
      onEvent: (eventName) => {
        if (eventName === 'satellite_deployed') {
          this.environment.spawnDeployedSatellite(this.rocketModel.root.position);
        } else if (eventName === 'mars_rover_landed') {
          this.environment.spawnMarsRover(this.rocketModel.root.position);
        }
      },
      onComplete: (mission, tel, result) => this._finishMission(true, mission, tel, result.summary),
      onFail: (mission, tel, result) => this._finishMission(false, mission, tel, result.reason)
    });

    const mInfo = this.missionManager.startMission(gameState.currentMissionId);
    this.physics.reset(gameState.rocketConfig, specs, mInfo.mission);
    this.hud.setMissionBanner(mInfo.mission, mInfo);
    this.hud.pushFeed(`${mInfo.mission.code} ready on pad. Press Ignite (Space) to start countdown.`);
    socketClient.emitMissionStatus({ missionId: mInfo.mission.id, status: 'pre_launch' });
  }

  setFlightCamera(camName) {
    this.cameraManager.setFlightView(camName);
    document.querySelectorAll('#camera-mode-pills .camera-pill').forEach((p) => {
      p.classList.toggle('active', p.dataset.cam === camName);
    });
  }

  togglePause() {
    if (this.mode !== 'flight') return;
    const next = !this.loop.paused;
    this.loop.setPaused(next);
    notifications.show(next ? 'Simulation paused' : 'Simulation resumed', 'info', 1600);
  }

  handleIgniteRequest() {
    if (this.mode !== 'flight') return;
    audioManager.unlockAndInit();

    if (this.physics.onPad && !this.countdownActive && !this.physics.engineIgnited) {
      this.countdownActive = true;
      let sec = 3;
      this.hud?.setCountdown(true, `T-0${sec}`, 'IGNITION SEQUENCE');
      audioManager.play('countdown');
      audioManager.speakCountdown(`T minus ${sec}`);

      this.countdownTimer = setInterval(() => {
        sec -= 1;
        if (sec > 0) {
          this.hud?.setCountdown(true, `T-0${sec}`, 'IGNITION SEQUENCE');
          audioManager.play('countdown');
          audioManager.speakCountdown(`${sec}`);
        } else {
          this._clearCountdown();
          this.hud?.setCountdown(true, 'LIFTOFF', 'MAIN ENGINE START');
          setTimeout(() => this.hud?.setCountdown(false), 1400);
          this.physics.ignite();
          this.throttleCtrl.syncUI(this.physics.throttle);
          audioManager.play('ignition');
          audioManager.speakCountdown('Ignition and liftoff');
          this.hud?.pushFeed('Main engine ignition confirmed!');
          socketClient.emitMissionStatus({ missionId: gameState.currentMissionId, status: 'launched' });
        }
      }, 1000);
      return;
    }

    // Re-ignition in space / descent
    this.physics.ignite();
    this.throttleCtrl.syncUI(this.physics.throttle);
    audioManager.play('ignition');
  }

  handleEmergencyShutdown() {
    if (this.mode !== 'flight') return;
    this._clearCountdown();
    this.physics.shutdown();
    this.throttleCtrl.syncUI(0);
    this.hud?.pushFeed('Main Engine Cutoff (MECO).');
  }

  handleStageSeparation() {
    if (this.mode !== 'flight') return;
    const res = this.physics.separateStage();
    if (res.separated) {
      this.rocketModel.detachStage(0);
      this.particles.emitSeparation(this.rocketModel.root.position);
      audioManager.play('stageSep');
      this.hud?.pushFeed('Stage 1 separated — Stage 2 active!');
      notifications.show('Stage separation nominal', 'ok');
    } else {
      notifications.show(res.reason || 'Cannot separate stage', 'warn');
    }
  }

  handleParachute() {
    if (this.mode !== 'flight') return;
    const tel = this.physics.getTelemetrySnapshot();
    const res = this.physics.deployParachute(tel.altitude, tel.dynamicPressurePa);
    if (res.ok) {
      this.hud?.pushFeed('Drogue & main parachutes deployed.');
      notifications.show('Parachute deployed', 'ok');
    } else {
      notifications.show(res.reason, 'warn');
    }
  }

  handleLandingLegs() {
    if (this.mode !== 'flight') return;
    const res = this.physics.toggleLandingLegs();
    if (res.ok) {
      this.hud?.pushFeed(`Landing legs ${res.deployed ? 'deployed' : 'retracted'}.`);
    } else {
      notifications.show(res.reason, 'warn');
    }
  }

  handleToggleSas() {
    if (this.mode !== 'flight') return;
    const on = this.physics.toggleSas();
    const dBtn = document.getElementById('btn-sas');
    const mBtn = document.getElementById('m-btn-sas');
    if (dBtn) {
      dBtn.textContent = `SAS: ${on ? 'ON' : 'OFF'} (T)`;
      dBtn.className = `btn ${on ? 'btn-mint' : ''}`;
    }
    if (mBtn) {
      mBtn.textContent = `SAS ${on ? 'ON' : 'OFF'}`;
      mBtn.className = `btn ${on ? 'btn-mint' : ''} touch-btn`;
    }
    notifications.show(`Stability Assist (SAS) ${on ? 'Enabled' : 'Disabled'}`, 'info', 1600);
  }

  handleCycleWarp() {
    if (this.mode !== 'flight') return;
    const res = this.physics.cycleTimeWarp();
    const dBtn = document.getElementById('btn-warp');
    const mBtn = document.getElementById('m-btn-warp');
    if (dBtn) dBtn.textContent = `Warp: ${res.timeWarp}x`;
    if (mBtn) mBtn.textContent = `${res.timeWarp}x`;
    if (res.capped) {
      notifications.show('Time Warp available above 35 km altitude', 'warn', 2000);
    } else {
      notifications.show(`Simulation Time Warp: ${res.timeWarp}x`, 'info', 1500);
    }
  }

  _clearCountdown() {
    this.countdownActive = false;
    if (this.countdownTimer) {
      clearInterval(this.countdownTimer);
      this.countdownTimer = null;
    }
  }

  _stepSimulation(dt) {
    if (this.mode !== 'flight' || !this.missionManager || this.missionManager.finished) return;

    const kb = this.keyboard.getAxisState();
    const joy = this.touchControls.getJoystickAxes();

    if (kb.throttleDelta !== 0) {
      this.physics.setThrottle(this.physics.throttle + kb.throttleDelta * 0.55 * dt);
      this.throttleCtrl.syncUI(this.physics.throttle);
    }

    const controls = {
      pitch: Math.max(-1, Math.min(1, kb.pitch + joy.y)),
      yaw: Math.max(-1, Math.min(1, kb.yaw + joy.x)),
      roll: kb.roll,
      sensitivity: gameState.settings.controlSensitivity || 1.0
    };

    const telemetry = this.physics.step(dt, controls);
    this.rapier.syncAndCheckGround(telemetry.altitude);

    const mRes = this.missionManager.update(telemetry, dt);
    if (mRes && this.hud) {
      this.hud.setMissionBanner(this.missionManager.activeMission, mRes);
      this.hud.update(telemetry);
    }

    audioManager.updateFlightLoops({
      engineIgnited: telemetry.engineIgnited,
      throttle: telemetry.throttle,
      hasFuel: telemetry.stageFuelKg > 0,
      altitude: telemetry.altitude,
      inSpace: telemetry.altitude > 65000
    });
  }

  _renderFrame(dt, elapsed) {
    if (this.mode === 'menu') {
      this.rocketModel.root.rotation.y += dt * 0.25;
      this.earth.update(dt, null);
      this.cameraManager.update(dt, this.rocketModel.root, null);
      this.rendererManager.render(this.sceneManager.scene, this.cameraManager.camera);
      return;
    }

    if (this.mode === 'workshop') {
      this.rocketModel.updateWorkshop(dt);
      this.cameraManager.update(dt, this.rocketModel.root, null);
      this.rendererManager.render(this.sceneManager.scene, this.cameraManager.camera);
      return;
    }

    // Flight mode rendering
    const tel = this.physics.getTelemetrySnapshot();
    const padOffset = 3.15;
    this.rocketModel.root.position.set(tel.visualPos.x, tel.visualPos.y + padOffset, tel.visualPos.z);
    this.rocketModel.root.quaternion.copy(tel.quaternion);

    const kb = this.keyboard.getAxisState();
    const joy = this.touchControls.getJoystickAxes();
    this.rocketModel.updateEffects({
      throttle: tel.throttle,
      engineIgnited: tel.engineIgnited && tel.stageFuelKg > 0,
      currentStage: tel.currentStage,
      altitude: tel.altitude,
      speed: tel.speed,
      bodyId: tel.bodyId,
      shieldTempC: tel.shieldTempC,
      pitchInput: kb.pitch + joy.y,
      yawInput: kb.yaw + joy.x,
      legsDeployed: tel.legsDeployed,
      parachuteDeployed: tel.parachuteDeployed,
      dt
    });

    if (!tel.onPad && (Math.abs(kb.pitch + joy.y) > 0.25 || Math.abs(kb.yaw + joy.x) > 0.25)) {
      const nosePos = this.rocketModel.root.position.clone().add(new THREE.Vector3(0, 8.5, 0).applyQuaternion(tel.quaternion));
      const rcsDir = new THREE.Vector3(-(kb.yaw + joy.x), 0, -(kb.pitch + joy.y)).applyQuaternion(tel.quaternion).normalize();
      this.particles.emitRcsPuff(nosePos, rcsDir);
    }

    if (tel.onPad && tel.bodyId === 'earth') {
      this.particles.emitCryoVent(new THREE.Vector3(-1.2, 7.8, 0));
    }

    if (tel.engineIgnited && tel.stageFuelKg > 0 && tel.throttle > 0.02) {
      const downDir = new THREE.Vector3(0, -1, 0).applyQuaternion(tel.quaternion).normalize();
      const nozzlePos = this.rocketModel.root.position.clone().addScaledVector(downDir, 0.5);
      this.particles.emitExhaust(nozzlePos, downDir, tel.throttle, tel.altitude);
    }

    this.particles.update(dt);
    this.launchpad.update(elapsed, tel.altitude, tel.engineIgnited, tel.throttle);
    this.launchpad.setVisible(tel.bodyId === 'earth' && tel.altitude < 2200);
    this.sceneManager.updateAtmosphere(tel.altitude, tel.bodyId);
    this.earth.update(dt, tel);
    this.environment.update(dt, tel);
    this.lighting.updateForFlight({
      rocketWorldPos: this.rocketModel.root.position,
      throttle: tel.throttle,
      engineIgnited: tel.engineIgnited && tel.stageFuelKg > 0,
      altitudeKm: tel.altitude / 1000
    });
    this.cameraManager.update(dt, this.rocketModel.root, tel);
    this.rendererManager.render(this.sceneManager.scene, this.cameraManager.camera);
  }

  async _finishMission(success, mission, tel, summary) {
    this._clearCountdown();
    audioManager.stopAllLoops();

    if (success) {
      audioManager.play('success');
      notifications.show(`${mission.code} Accomplished!`, 'ok');
    } else {
      this.particles.emitExplosion(this.rocketModel.root.position);
      audioManager.play('explosion');
      audioManager.play('failure');
      notifications.show(`${mission.code} Failed: ${summary}`, 'error');
    }

    const telemetryPayload = {
      maxAltitude: tel.maxAltitude,
      maxSpeed: tel.maxSpeed,
      remainingFuelPct: tel.fuelPct,
      integrityPct: tel.integrityPct,
      durationSec: tel.elapsedSec,
      landingVelocity: tel.lastLandingVelocity,
      success
    };

    const rewards = computeMissionRewards(mission, telemetryPayload);
    const prev = gameState.progress;
    const completedSet = new Set(prev.completedMissions || []);
    let nextUnlocked = null;
    if (success) {
      completedSet.add(mission.id);
      if (mission.id < 5 && (prev.unlockedMission || 1) <= mission.id) {
        nextUnlocked = mission.id + 1;
      }
    }

    const achRes = evaluateAchievements(prev, mission.id, telemetryPayload);

    const updatedProgress = {
      credits: (prev.credits || 0) + rewards.credits,
      totalScore: (prev.totalScore || 0) + rewards.score,
      totalMissions: (prev.totalMissions || 0) + 1,
      successfulMissions: (prev.successfulMissions || 0) + (success ? 1 : 0),
      failedLaunches: (prev.failedLaunches || 0) + (success ? 0 : 1),
      highestAltitude: Math.max(prev.highestAltitude || 0, tel.maxAltitude),
      longestDistance: Math.max(prev.longestDistance || 0, tel.distanceMeters),
      completedMissions: Array.from(completedSet),
      unlockedMission: nextUnlocked || prev.unlockedMission || 1,
      level: Math.max(prev.level || 1, completedSet.size + 1),
      achievements: achRes.achievements
    };

    gameState.updateProgress(updatedProgress);
    gameState.recordMissionHistory({
      missionId: mission.id,
      missionName: mission.name,
      success,
      score: rewards.score,
      maxAltitude: tel.maxAltitude,
      completedAt: new Date().toISOString()
    });

    if (gameState.token) {
      try {
        const res = await api.completeMission(gameState.token, {
          missionId: mission.id,
          telemetrySummary: telemetryPayload
        });
        if (res?.data?.progress) gameState.updateProgress(res.data.progress);
      } catch { /* local state preserved */ }
    }

    gameState.lastReport = {
      missionId: mission.id,
      success,
      summary,
      maxAltitude: tel.maxAltitude,
      maxSpeed: tel.maxSpeed,
      fuelEfficiency: rewards.fuelEfficiency,
      score: rewards.score,
      credits: rewards.credits,
      durationSec: tel.elapsedSec,
      nextUnlocked,
      newAchievements: achRes.newlyUnlocked
    };

    setTimeout(() => {
      if (this.mode === 'flight') {
        this.router.navigate('mission-report');
      }
    }, success ? 900 : 1500);
  }
}
