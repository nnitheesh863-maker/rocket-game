export class ThrottleController {
  constructor(onThrottleChange) {
    this.onThrottleChange = onThrottleChange;
    this.sliders = [];
  }

  attachSlider(el) {
    if (!el) return;
    this.sliders.push(el);
    el.addEventListener('input', (e) => {
      const val = Number(e.target.value) / 100;
      this.syncUI(val);
      this.onThrottleChange?.(val);
    });
  }

  syncUI(throttleNormalized) {
    const pct = Math.round(Math.max(0, Math.min(1, throttleNormalized)) * 100);
    for (const s of this.sliders) {
      if (Number(s.value) !== pct) s.value = pct;
    }
  }

  clear() {
    this.sliders = [];
  }
}
