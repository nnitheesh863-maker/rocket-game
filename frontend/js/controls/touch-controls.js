import { VirtualJoystick } from './joystick.js';

export class TouchControlsManager {
  constructor(handlers) {
    this.handlers = handlers;
    this.joystick = null;
    this.camCycle = ['tracking', 'closeup', 'cockpit', 'orbital', 'surface'];
    this.camIndex = 0;
  }

  mount(rootEl) {
    this.dispose();
    const zone = rootEl.querySelector('#mobile-joystick');
    const knob = rootEl.querySelector('#mobile-joystick-knob');
    this.joystick = new VirtualJoystick(zone, knob);

    rootEl.querySelector('#m-btn-ignite')?.addEventListener('click', () => this.handlers.onIgnite?.());
    rootEl.querySelector('#m-btn-stage')?.addEventListener('click', () => this.handlers.onStage?.());
    rootEl.querySelector('#m-btn-chute')?.addEventListener('click', () => this.handlers.onParachute?.());
    rootEl.querySelector('#m-btn-legs')?.addEventListener('click', () => this.handlers.onLandingLegs?.());
    rootEl.querySelector('#m-btn-sas')?.addEventListener('click', () => this.handlers.onToggleSas?.());
    rootEl.querySelector('#m-btn-warp')?.addEventListener('click', () => this.handlers.onCycleWarp?.());
    rootEl.querySelector('#m-btn-cutoff')?.addEventListener('click', () => this.handlers.onShutdown?.());
    rootEl.querySelector('#m-btn-cam')?.addEventListener('click', () => {
      this.camIndex = (this.camIndex + 1) % this.camCycle.length;
      this.handlers.onCamera?.(this.camCycle[this.camIndex]);
    });
  }

  getJoystickAxes() {
    return this.joystick ? this.joystick.value : { x: 0, y: 0 };
  }

  dispose() {
    this.joystick?.dispose();
    this.joystick = null;
  }
}
