export class VirtualJoystick {
  constructor(zoneEl, knobEl) {
    this.zoneEl = zoneEl;
    this.knobEl = knobEl;
    this.activePointerId = null;
    this.value = { x: 0, y: 0 };
    this.maxRadius = 42;

    if (!this.zoneEl || !this.knobEl) return;

    this._onDown = (e) => {
      if (this.activePointerId !== null) return;
      e.preventDefault();
      this.activePointerId = e.pointerId;
      this.zoneEl.setPointerCapture?.(e.pointerId);
      this._updateFromEvent(e);
    };

    this._onMove = (e) => {
      if (e.pointerId !== this.activePointerId) return;
      e.preventDefault();
      this._updateFromEvent(e);
    };

    this._onUp = (e) => {
      if (e.pointerId !== this.activePointerId) return;
      this.activePointerId = null;
      this.value = { x: 0, y: 0 };
      this.knobEl.style.transform = 'translate(-50%, -50%)';
    };

    this.zoneEl.addEventListener('pointerdown', this._onDown);
    this.zoneEl.addEventListener('pointermove', this._onMove);
    this.zoneEl.addEventListener('pointerup', this._onUp);
    this.zoneEl.addEventListener('pointercancel', this._onUp);
  }

  _updateFromEvent(e) {
    const rect = this.zoneEl.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    let dx = e.clientX - cx;
    let dy = e.clientY - cy;
    const dist = Math.hypot(dx, dy);
    if (dist > this.maxRadius) {
      dx = (dx / dist) * this.maxRadius;
      dy = (dy / dist) * this.maxRadius;
    }

    const nx = dx / this.maxRadius;
    const ny = -dy / this.maxRadius;
    this.value = {
      x: Math.abs(nx) < 0.08 ? 0 : nx,
      y: Math.abs(ny) < 0.08 ? 0 : ny
    };

    this.knobEl.style.transform = `translate(calc(-50% + ${dx}px), calc(-50% + ${dy}px))`;
  }

  dispose() {
    if (!this.zoneEl) return;
    this.zoneEl.removeEventListener('pointerdown', this._onDown);
    this.zoneEl.removeEventListener('pointermove', this._onMove);
    this.zoneEl.removeEventListener('pointerup', this._onUp);
    this.zoneEl.removeEventListener('pointercancel', this._onUp);
  }
}
