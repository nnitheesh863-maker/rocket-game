export class GameLoop {
  constructor({ fixedStep = 1 / 60, onPhysicsStep, onRender }) {
    this.fixedStep = fixedStep;
    this.onPhysicsStep = onPhysicsStep;
    this.onRender = onRender;
    this.running = false;
    this.paused = false;
    this.rafId = null;
    this.lastTime = 0;
    this.accumulator = 0;
  }

  start() {
    if (this.running) return;
    this.running = true;
    this.lastTime = performance.now();
    const tick = (now) => {
      if (!this.running) return;
      this.rafId = requestAnimationFrame(tick);

      const rawDt = Math.min((now - this.lastTime) / 1000, 0.1);
      this.lastTime = now;

      if (!this.paused) {
        this.accumulator += rawDt;
        let subSteps = 0;
        while (this.accumulator >= this.fixedStep && subSteps < 6) {
          this.onPhysicsStep?.(this.fixedStep);
          this.accumulator -= this.fixedStep;
          subSteps++;
        }
        if (subSteps >= 6) this.accumulator = 0;
      }

      this.onRender?.(rawDt, now / 1000);
    };
    this.rafId = requestAnimationFrame(tick);
  }

  setPaused(paused) {
    this.paused = Boolean(paused);
    if (!this.paused) {
      this.lastTime = performance.now();
      this.accumulator = 0;
    }
  }

  stop() {
    this.running = false;
    if (this.rafId !== null) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
  }
}
