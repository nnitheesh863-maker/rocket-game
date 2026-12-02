export class TelemetryCharts {
  constructor(altCanvas, velCanvas) {
    this.altCanvas = altCanvas;
    this.velCanvas = velCanvas;
    this.altHistory = [];
    this.velHistory = [];
    this.maxPoints = 64;
    this.lastSampleTime = 0;
  }

  push(telemetry) {
    const now = performance.now();
    if (now - this.lastSampleTime < 220) return;
    this.lastSampleTime = now;

    this.altHistory.push(telemetry.altitude / 1000);
    this.velHistory.push(telemetry.speed);
    if (this.altHistory.length > this.maxPoints) this.altHistory.shift();
    if (this.velHistory.length > this.maxPoints) this.velHistory.shift();

    this._drawLine(this.altCanvas, this.altHistory, '#718D79');
    this._drawLine(this.velCanvas, this.velHistory, '#E77B67');
  }

  _drawLine(canvas, data, color) {
    if (!canvas || data.length < 2) return;
    const ctx = canvas.getContext('2d');
    const w = canvas.width;
    const h = canvas.height;
    ctx.clearRect(0, 0, w, h);

    const maxVal = Math.max(1, ...data);
    ctx.strokeStyle = color;
    ctx.lineWidth = 2;
    ctx.beginPath();
    for (let i = 0; i < data.length; i++) {
      const x = (i / (data.length - 1)) * (w - 8) + 4;
      const y = h - 6 - (data[i] / maxVal) * (h - 12);
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();
  }
}
