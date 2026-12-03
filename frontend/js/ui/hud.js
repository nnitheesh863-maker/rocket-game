import { TelemetryCharts } from './telemetry.js';
import { getCrewMember } from '../systems/crew-roster.js';

export class FlightHUD {
  constructor(rootEl, crewId = 'vance') {
    this.root = rootEl;
    this.q = (id) => this.root.querySelector(`#${id}`);
    this.charts = new TelemetryCharts(this.q('chart-altitude'), this.q('chart-velocity'));
    this.feedItems = [];
    this.crew = getCrewMember(crewId);
    this.showComms(this.crew.quote);
  }

  showComms(message) {
    const av = this.q('hud-comms-avatar');
    const nm = this.q('hud-comms-name');
    const msg = this.q('hud-comms-msg');
    if (av && !av.innerHTML) av.innerHTML = this.crew.portraitSvg;
    if (nm) nm.textContent = this.crew.name;
    if (msg) msg.textContent = message;
  }

  pushFeed(text) {
    const feed = this.q('hud-event-feed');
    if (!feed) return;
    this.feedItems.unshift(text);
    this.feedItems = this.feedItems.slice(0, 4);
    feed.innerHTML = this.feedItems
      .map((item) => `<div class="panel-solid" style="padding:5px 8px;">${item}</div>`)
      .join('');
  }

  setMissionBanner(mission, evalResult) {
    if (this.q('hud-mission-code')) this.q('hud-mission-code').textContent = mission.code;
    if (evalResult) {
      if (this.q('hud-objective-text')) this.q('hud-objective-text').textContent = evalResult.phaseText;
      if (this.q('hud-objective-progress')) this.q('hud-objective-progress').style.width = `${Math.round(evalResult.progress || 0)}%`;
    }
  }

  setCountdown(visible, text = '', phaseLabel = 'LAUNCH SEQUENCE') {
    const banner = this.q('countdown-banner');
    if (!banner) return;
    banner.classList.toggle('hidden', !visible);
    if (visible) {
      this.q('countdown-timer').textContent = text;
      this.q('countdown-phase-label').textContent = phaseLabel;
    }
  }

  update(t) {
    const fmtAlt = t.altitude >= 1000 ? `${(t.altitude / 1000).toFixed(2)} km` : `${Math.round(t.altitude)} m`;
    this.q('tel-alt').textContent = fmtAlt;
    this.q('tel-vel').textContent = `${t.speed.toFixed(1)} m/s`;
    this.q('tel-acc').textContent = `${t.acceleration.toFixed(1)} m/s²`;
    this.q('tel-fuel').textContent = `${Math.max(0, t.fuelPct).toFixed(0)}%`;
    this.q('tel-twr').textContent = t.twr.toFixed(2);
    this.q('tel-temp').textContent = `${Math.round(t.engineTempC)} °C`;
    this.q('tel-thr').textContent = `${Math.round(t.throttle * 100)}%`;
    this.q('tel-mass').textContent = `${(t.massKg / 1000).toFixed(2)} t`;
    this.q('tel-q').textContent = `${(t.dynamicPressurePa / 1000).toFixed(1)} kPa`;
    this.q('tel-stage').textContent = `${t.currentStage} / ${t.totalStages}`;
    this.q('tel-dist').textContent = `${(t.distanceMeters / 1000).toFixed(2)} km`;
    this.q('tel-mission').textContent = t.onPad ? 'PAD' : t.crashed ? 'FAIL' : t.bodyId.toUpperCase();

    const statusBadge = this.q('hud-mission-status');
    if (statusBadge) {
      if (t.crashed) {
        statusBadge.textContent = 'FAILURE';
        statusBadge.className = 'badge badge-red';
      } else if (t.engineOverheat || t.dynamicPressurePa > 45000) {
        statusBadge.textContent = 'CAUTION';
        statusBadge.className = 'badge badge-orange';
      } else if (t.launched) {
        statusBadge.textContent = 'IN FLIGHT';
        statusBadge.className = 'badge badge-sage';
      } else {
        statusBadge.textContent = 'PRE-LAUNCH';
        statusBadge.className = 'badge badge-sage';
      }
    }

    // Circular gauges (circumference = 2 * pi * 28 = 175.9)
    const C = 175.9;
    const thrArc = this.q('gauge-throttle-arc');
    if (thrArc) {
      thrArc.style.strokeDashoffset = (C * (1 - t.throttle)).toFixed(1);
      this.q('gauge-throttle-txt').textContent = `${Math.round(t.throttle * 100)}%`;
    }
    const tempArc = this.q('gauge-temp-arc');
    if (tempArc) {
      const ratio = Math.max(0, Math.min(1, t.engineTempRatio));
      tempArc.style.strokeDashoffset = (C * (1 - ratio)).toFixed(1);
      tempArc.style.stroke = ratio > 0.85 ? 'var(--status-red)' : ratio > 0.65 ? 'var(--status-orange)' : 'var(--status-sage)';
      this.q('gauge-temp-txt').textContent = `${Math.round(t.engineTempC)}°`;
    }

    if (this.q('hud-fuel-kg')) this.q('hud-fuel-kg').textContent = `${Math.round(t.stageFuelKg)} kg`;
    if (this.q('hud-fuel-bar')) this.q('hud-fuel-bar').style.width = `${Math.max(0, t.stageFuelPct)}%`;
    if (this.q('hud-integrity-txt')) this.q('hud-integrity-txt').textContent = `${t.integrityPct}%`;
    if (this.q('hud-integrity-bar')) this.q('hud-integrity-bar').style.width = `${t.integrityPct}%`;

    if (this.q('hud-pitch')) this.q('hud-pitch').textContent = `${t.pitchDeg.toFixed(1)}°`;
    if (this.q('hud-yaw')) this.q('hud-yaw').textContent = `${t.horizontalSpeed.toFixed(0)} m/s`;
    if (this.q('hud-apoapsis')) {
      const apo = Number.isFinite(t.orbital.apoapsisAlt) ? `${(t.orbital.apoapsisAlt / 1000).toFixed(1)} km` : 'ESC';
      this.q('hud-apoapsis').textContent = apo;
    }
    if (this.q('hud-periapsis')) {
      const peri = Number.isFinite(t.orbital.periapsisAlt) ? `${(t.orbital.periapsisAlt / 1000).toFixed(1)} km` : '0.0 km';
      this.q('hud-periapsis').textContent = peri;
    }
    if (this.q('hud-nav-note')) {
      this.q('hud-nav-note').textContent = `Body: ${t.bodyId.toUpperCase()} · Atm: ${(t.atmosphericPressurePa / 1000).toFixed(1)} kPa`;
    }

    this.charts.push(t);
  }
}
