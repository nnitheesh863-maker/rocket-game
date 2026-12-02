import * as THREE from 'three';
import gsap from 'gsap';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';

export class CameraManager {
  constructor(canvas) {
    this.canvas = canvas;
    const aspect = (canvas.clientWidth || window.innerWidth) / Math.max(1, canvas.clientHeight || window.innerHeight);
    this.camera = new THREE.PerspectiveCamera(52, aspect, 0.2, 2400);
    this.camera.position.set(0, 10, 26);

    this.controls = new OrbitControls(this.camera, canvas);
    this.controls.enableDamping = true;
    this.controls.dampingFactor = 0.08;
    this.controls.minDistance = 4;
    this.controls.maxDistance = 120;
    this.controls.maxPolarAngle = Math.PI * 0.85;

    this.mode = 'menu';
    this.flightView = 'tracking';
    this.sensitivity = 1.0;
    this.invertPitch = false;
    this.shakeAmount = 0;
    this.lastRocketPos = new THREE.Vector3();
    this.hasLastRocketPos = false;

    this.handleResize = () => {
      const w = canvas.clientWidth || window.innerWidth;
      const h = Math.max(1, canvas.clientHeight || window.innerHeight);
      this.camera.aspect = w / h;
      this.camera.fov = this.camera.aspect < 0.85 ? 60 : 52;
      this.camera.updateProjectionMatrix();
    };
    window.addEventListener('resize', this.handleResize);
    window.addEventListener('orientationchange', () => setTimeout(this.handleResize, 120));
    this.handleResize();
  }

  _getPortraitPullback() {
    const aspect = this.camera.aspect || 1;
    if (aspect >= 1) return 1;
    return Math.min(1.85, Math.max(1.15, 0.92 / Math.max(0.42, aspect)));
  }

  applySettings({ cameraSensitivity = 1.0, invertCamera = false }) {
    this.sensitivity = cameraSensitivity;
    this.invertPitch = invertCamera;
    this.controls.rotateSpeed = 0.8 * cameraSensitivity;
    this.controls.zoomSpeed = 0.9 * cameraSensitivity;
  }

  setAppMode(mode) {
    this.mode = mode;
    this.hasLastRocketPos = false;
    gsap.killTweensOf(this.camera.position);
    this.handleResize();
    const pull = this._getPortraitPullback();
    const isNarrow = this.camera.aspect < 0.85;
    const reducedMotion = typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    if (mode === 'menu') {
      this.controls.enabled = false;
      if (isNarrow) {
        this.camera.position.set(0, 7.5, 23 * pull);
        this.controls.target.set(0, 6.0, -4);
      } else {
        this.camera.position.set(-7, 7, 21);
        this.controls.target.set(4, 5, -6);
      }
    } else if (mode === 'workshop') {
      this.controls.enabled = true;
      this.controls.minDistance = 6;
      this.controls.maxDistance = 52;
      this.controls.target.set(0, 6.5, 0);
      const tx = 11 * pull;
      const ty = 8 + (pull - 1) * 2;
      const tz = 16 * pull;
      if (!reducedMotion) {
        this.camera.position.set(tx * 1.35, ty + 2.5, tz * 1.35);
        gsap.to(this.camera.position, { x: tx, y: ty, z: tz, duration: 0.65, ease: 'power3.out' });
      } else {
        this.camera.position.set(tx, ty, tz);
      }
    } else {
      this.controls.enabled = true;
      this.controls.minDistance = 5;
      this.controls.maxDistance = 160;
      this.setFlightView('tracking');
      const tx = 14 * pull;
      const ty = 11 + (pull - 1) * 3;
      const tz = 24 * pull;
      this.controls.target.set(0, 8.5, 0);
      if (!reducedMotion) {
        this.camera.position.set(tx * 1.25, ty + 3, tz * 1.25);
        gsap.to(this.camera.position, { x: tx, y: ty, z: tz, duration: 0.75, ease: 'power3.out' });
      } else {
        this.camera.position.set(tx, ty, tz);
      }
    }
    this.controls.update();
  }

  setFlightView(view) {
    this.flightView = view;
    if (view === 'launchpad') {
      this.controls.enabled = false;
    } else {
      this.controls.enabled = view === 'tracking' || view === 'orbital' || view === 'closeup';
    }
  }

  resetWorkshopView() {
    const pull = this._getPortraitPullback();
    this.controls.target.set(0, 6.5, 0);
    const tx = 11 * pull;
    const ty = 8 + (pull - 1) * 2;
    const tz = 16 * pull;
    if (typeof window !== 'undefined' && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      gsap.to(this.camera.position, { x: tx, y: ty, z: tz, duration: 0.45, ease: 'power3.out' });
    } else {
      this.camera.position.set(tx, ty, tz);
    }
    this.controls.update();
  }

  update(dt, rocketGroup, flightState = null) {
    if (this.mode === 'menu') {
      if (this.camera.aspect < 0.85) {
        this.camera.lookAt(0, 6.2, -8);
      } else {
        this.camera.lookAt(4, 5.5, -10);
      }
      return;
    }

    if (this.mode === 'workshop') {
      this.controls.update();
      return;
    }

    if (!rocketGroup || !flightState) return;
    const targetPos = rocketGroup.position;
    if (!this.hasLastRocketPos) {
      this.lastRocketPos.copy(targetPos);
      this.hasLastRocketPos = true;
    }
    const deltaMove = targetPos.clone().sub(this.lastRocketPos);
    this.lastRocketPos.copy(targetPos);

    const pull = this._getPortraitPullback();

    if (this.flightView === 'tracking') {
      this.camera.position.add(deltaMove);
      this.controls.target.set(targetPos.x, targetPos.y + 5.2, targetPos.z);
      this.controls.update();
    } else if (this.flightView === 'closeup') {
      const desired = targetPos.clone().add(new THREE.Vector3(7 * pull, 4.5, 10 * pull));
      this.camera.position.lerp(desired, 0.14);
      this.controls.target.lerp(new THREE.Vector3(targetPos.x, targetPos.y + 4.5, targetPos.z), 0.22);
      this.controls.update();
    } else if (this.flightView === 'launchpad') {
      this.camera.position.set(22 * pull, 7, 26 * pull);
      this.camera.lookAt(targetPos.x, targetPos.y + 5, targetPos.z);
    } else if (this.flightView === 'cockpit') {
      const up = new THREE.Vector3(0, 1, 0).applyQuaternion(rocketGroup.quaternion);
      const fwd = new THREE.Vector3(0, 0, 1).applyQuaternion(rocketGroup.quaternion);
      this.camera.position.copy(targetPos).addScaledVector(up, 9.5).addScaledVector(fwd, 1.3);
      this.camera.lookAt(this.camera.position.clone().addScaledVector(up, 18).addScaledVector(fwd, 6));
    } else if (this.flightView === 'orbital') {
      const desired = targetPos.clone().add(new THREE.Vector3(34 * pull, 24, 42 * pull));
      this.camera.position.lerp(desired, 0.08);
      this.controls.target.lerp(targetPos, 0.12);
      this.controls.update();
    } else if (this.flightView === 'surface') {
      const desired = new THREE.Vector3(targetPos.x + 14 * pull, Math.max(3.0, targetPos.y * 0.25 + 3.5), targetPos.z + 18 * pull);
      this.camera.position.lerp(desired, 0.1);
      this.camera.lookAt(targetPos.x, targetPos.y + 4, targetPos.z);
    }

    // Collision-aware ground clamp so camera never clips below launchpad ground
    if (this.camera.position.y < 1.6) {
      this.camera.position.y = 1.6;
    }

    // Subtle vibration shake during high thrust
    const targetShake = flightState.engineIgnited && flightState.throttle > 0.1
      ? (flightState.altitude < 400 ? 0.14 : 0.04) * flightState.throttle
      : 0;
    this.shakeAmount = THREE.MathUtils.lerp(this.shakeAmount, targetShake, 0.2);
    if (this.shakeAmount > 0.004) {
      this.camera.position.x += (Math.random() - 0.5) * this.shakeAmount;
      this.camera.position.y += (Math.random() - 0.5) * this.shakeAmount;
    }
  }

  dispose() {
    window.removeEventListener('resize', this.handleResize);
    this.controls.dispose();
  }
}
