export class KeyboardController {
  constructor(handlers) {
    this.handlers = handlers;
    this.keys = new Set();
    this.enabled = true;

    this._onDown = (e) => {
      if (!this.enabled) return;
      const tag = e.target?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;

      const code = e.code;
      this.keys.add(code);

      if (code === 'Space') {
        e.preventDefault();
        this.handlers.onIgnite?.();
      } else if (code === 'KeyX') {
        this.handlers.onShutdown?.();
      } else if (code === 'KeyP') {
        this.handlers.onPause?.();
      } else if (code === 'KeyG') {
        this.handlers.onStage?.();
      } else if (code === 'KeyC') {
        this.handlers.onParachute?.();
      } else if (code === 'KeyL') {
        this.handlers.onLandingLegs?.();
      } else if (code === 'KeyT') {
        this.handlers.onToggleSas?.();
      } else if (code === 'Digit1') {
        this.handlers.onCamera?.('tracking');
      } else if (code === 'Digit2') {
        this.handlers.onCamera?.('closeup');
      } else if (code === 'Digit3') {
        this.handlers.onCamera?.('orbital');
      }
    };

    this._onUp = (e) => {
      this.keys.delete(e.code);
    };

    window.addEventListener('keydown', this._onDown);
    window.addEventListener('keyup', this._onUp);
  }

  setEnabled(enabled) {
    this.enabled = Boolean(enabled);
    if (!this.enabled) this.keys.clear();
  }

  getAxisState() {
    if (!this.enabled) return { pitch: 0, yaw: 0, roll: 0, throttleDelta: 0 };
    const pitch = (this.keys.has('KeyW') ? 1 : 0) - (this.keys.has('KeyS') ? 1 : 0);
    const yaw = (this.keys.has('KeyD') ? 1 : 0) - (this.keys.has('KeyA') ? 1 : 0);
    const roll = (this.keys.has('KeyE') ? 1 : 0) - (this.keys.has('KeyQ') ? 1 : 0);
    const throttleDelta =
      (this.keys.has('ShiftLeft') || this.keys.has('ShiftRight') ? 1 : 0) -
      (this.keys.has('ControlLeft') || this.keys.has('ControlRight') ? 1 : 0);
    return { pitch, yaw, roll, throttleDelta };
  }

  dispose() {
    window.removeEventListener('keydown', this._onDown);
    window.removeEventListener('keyup', this._onUp);
  }
}
