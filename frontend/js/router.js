import { mountMainMenu, mountMissionSelection, mountWorkshop, mountUpgrades, mountSettings } from './ui/menu.js';
import { mountMissionReport } from './ui/mission-report.js';

export class Router {
  constructor(overlayEl) {
    this.overlayEl = overlayEl;
    this.engine = null;
    this.cache = new Map();
    this.currentRoute = null;
  }

  setEngine(engine) {
    this.engine = engine;
  }

  async _loadTemplate(route) {
    if (this.cache.has(route)) return this.cache.get(route);
    const res = await fetch(`/pages/${route}.html`);
    if (!res.ok) throw new Error(`Missing page template: ${route}`);
    const html = await res.text();
    this.cache.set(route, html);
    return html;
  }

  async navigate(route) {
    const valid = new Set([
      'main-menu',
      'mission-selection',
      'workshop',
      'gameplay',
      'mission-report',
      'upgrades',
      'settings'
    ]);
    const target = valid.has(route) ? route : 'main-menu';
    this.currentRoute = target;

    const html = await this._loadTemplate(target);
    this.overlayEl.innerHTML = html;

    // Bind declarative route buttons
    this.overlayEl.querySelectorAll('[data-route]').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.navigate(btn.dataset.route);
      });
    });

    if (target === 'main-menu') {
      this.engine?.enterMenu();
      mountMainMenu(this.overlayEl, this);
    } else if (target === 'mission-selection') {
      this.engine?.enterMenu();
      mountMissionSelection(this.overlayEl, this);
    } else if (target === 'workshop') {
      this.engine?.enterWorkshop();
      mountWorkshop(this.overlayEl, this, this.engine);
    } else if (target === 'gameplay') {
      this.engine?.enterFlight(this.overlayEl);
    } else if (target === 'mission-report') {
      this.engine?.enterMenu();
      mountMissionReport(this.overlayEl, this);
    } else if (target === 'upgrades') {
      this.engine?.enterMenu();
      mountUpgrades(this.overlayEl);
    } else if (target === 'settings') {
      this.engine?.enterMenu();
      mountSettings(this.overlayEl, this.engine);
    }
  }
}
