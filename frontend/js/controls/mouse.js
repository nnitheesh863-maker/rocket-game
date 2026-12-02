import * as THREE from 'three';

export class MousePicker {
  constructor(canvas, camera, onPickSlot) {
    this.canvas = canvas;
    this.camera = camera;
    this.onPickSlot = onPickSlot;
    this.raycaster = new THREE.Raycaster();
    this.pointerDownPos = { x: 0, y: 0 };
    this.rocketModel = null;
    this.active = false;

    this._onDown = (e) => {
      this.pointerDownPos = { x: e.clientX, y: e.clientY };
    };
    this._onUp = (e) => {
      if (!this.active || !this.rocketModel) return;
      const dist = Math.hypot(e.clientX - this.pointerDownPos.x, e.clientY - this.pointerDownPos.y);
      if (dist > 6) return; // drag orbit, not click

      const rect = this.canvas.getBoundingClientRect();
      const ndc = new THREE.Vector2(
        ((e.clientX - rect.left) / rect.width) * 2 - 1,
        -((e.clientY - rect.top) / rect.height) * 2 + 1
      );
      this.raycaster.setFromCamera(ndc, this.camera);
      const hits = this.raycaster.intersectObject(this.rocketModel.root, true);
      if (hits.length > 0) {
        const slot = this.rocketModel.getSelectableSlotFromObject(hits[0].object);
        if (slot) this.onPickSlot?.(slot);
      }
    };

    this.canvas.addEventListener('pointerdown', this._onDown);
    this.canvas.addEventListener('pointerup', this._onUp);
  }

  setTarget(active, rocketModel) {
    this.active = active;
    this.rocketModel = rocketModel;
  }

  dispose() {
    this.canvas.removeEventListener('pointerdown', this._onDown);
    this.canvas.removeEventListener('pointerup', this._onUp);
  }
}
