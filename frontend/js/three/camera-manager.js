import * as THREE from 'three';
import gsap from 'gsap';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';

export class CameraManager {
  constructor(canvas) {
    this.camera = new THREE.PerspectiveCamera(52, window.innerWidth / window.innerHeight, 0.2, 2400);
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

    this.handleResize = () => {
      this.camera.aspect = (canvas.clientWidth || window.innerWidth) / (canvas.clientHeight || window.innerHeight);
      this.camera.updateProjectionMatrix();
    };
    window.addEventListener('resize', this.handleResize);
  }

  applySettings({ cameraSensitivity = 1.0, invertCamera = false }) {
    this.sensitivity = cameraSensitivity;
    this.invertPitch = invertCamera;
    this.controls.rotateSpeed = 0.8 * cameraSensitivity;
    this.controls.zoomSpeed = 0.9 * cameraSensitivity;
  }

  setAppMode(mode) {
    this.mode = mode;
    if (mode === 'menu') {
      this.controls.enabled = false;
      this.camera.position.set(-7, 7, 21);
      this.controls.target.set(4, 5, -6);
    } else if (mode === 'workshop') {
      this.controls.enabled = true;
      this.controls.minDistance = 6;
      this.controls.maxDistance = 42;
      this.controls.target.set(0, 6.5, 0);
      if (typeof window !== 'undefined' && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
        this.camera.position.set(17, 11, 22);
        gsap.to(this.camera.position, { x: 11, y: 8, z: 16, duration: 0.75, ease: 'power3.out' });
      } else {
        this.camera.position.set(11, 8, 16);
      }
    } else {
      this.controls.enabled = true;
      this.controls.minDistance = 5;
      this.controls.maxDistance = 140;
      this.setFlightView('tracking');
      if (typeof window !== 'undefined' && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
        this.camera.position.set(22, 12, 32);
        gsap.to(this.camera.position, { x: 14, y: 9, z: 22, duration: 0.9, ease: 'power3.out' });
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
    this.controls.target.set(0, 6.5, 0);
    if (typeof window !== 'undefined' && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      gsap.to(this.camera.position, { x: 11, y: 8, z: 16, duration: 0.45, ease: 'power3.out' });
    } else {
      this.camera.position.set(11, 8, 16);
    }
    this.controls.update();
  }

  update(dt, rocketGroup, flightState = null) {
    if (this.mode === 'menu') {
      this.camera.lookAt(4, 5.5, -10);
      return;
    }

    if (this.mode === 'workshop') {
      this.controls.update();
      return;
    }

    if (!rocketGroup || !flightState) return;
    const targetPos = rocketGroup.position;
    const prevTarget = this.controls.target.clone();
    const deltaMove = targetPos.clone().sub(prevTarget);

    if (this.flightView === 'tracking') {
      this.camera.position.add(deltaMove);
      this.controls.target.lerp(new THREE.Vector3(targetPos.x, targetPos.y + 4.5, targetPos.z), 0.16);
      this.controls.update();
    } else if (this.flightView === 'closeup') {
      const desired = targetPos.clone().add(new THREE.Vector3(7, 3.5, 9));
      this.camera.position.lerp(desired, 0.12);
      this.controls.target.lerp(new THREE.Vector3(targetPos.x, targetPos.y + 4, targetPos.z), 0.2);
      this.controls.update();
    } else if (this.flightView === 'launchpad') {
      this.camera.position.set(22, 6, 26);
      this.camera.lookAt(targetPos.x, targetPos.y + 4, targetPos.z);
    } else if (this.flightView === 'cockpit') {
      const up = new THREE.Vector3(0, 1, 0).applyQuaternion(rocketGroup.quaternion);
      const fwd = new THREE.Vector3(0, 0, 1).applyQuaternion(rocketGroup.quaternion);
      this.camera.position.copy(targetPos).addScaledVector(up, 9.5).addScaledVector(fwd, 1.3);
      this.camera.lookAt(this.camera.position.clone().addScaledVector(up, 18).addScaledVector(fwd, 6));
    } else if (this.flightView === 'orbital') {
      const desired = targetPos.clone().add(new THREE.Vector3(34, 24, 42));
      this.camera.position.lerp(desired, 0.08);
      this.controls.target.lerp(targetPos, 0.12);
      this.controls.update();
    } else if (this.flightView === 'surface') {
      const desired = new THREE.Vector3(targetPos.x + 14, Math.max(2.5, targetPos.y * 0.25 + 3), targetPos.z + 18);
      this.camera.position.lerp(desired, 0.1);
      this.camera.lookAt(targetPos.x, targetPos.y + 3, targetPos.z);
    }

    // Collision-aware ground clamp so camera never clips below launchpad ground
    if (this.camera.position.y < 1.2) {
      this.camera.position.y = 1.2;
    }

    // Subtle vibration shake during high thrust
    const targetShake = flightState.engineIgnited && flightState.throttle > 0.1
      ? (flightState.altitude < 400 ? 0.16 : 0.05) * flightState.throttle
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
