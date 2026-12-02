import * as THREE from 'three';

export class RendererManager {
  constructor(canvas) {
    this.canvas = canvas;
    this.renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: true,
      powerPreference: 'high-performance'
    });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.05;
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    this.quality = 'medium';
    this.resolutionScale = 1.0;
    this.performanceMode = false;

    this.applySettings({ quality: 'medium', resolutionScale: 1.0, performanceMode: false });
    this.handleResize = this.resize.bind(this);
    window.addEventListener('resize', this.handleResize);
    window.addEventListener('orientationchange', () => setTimeout(this.handleResize, 120));
    this.resize();
  }

  applySettings({ quality = 'medium', resolutionScale = 1.0, performanceMode = false }) {
    this.quality = quality;
    this.resolutionScale = resolutionScale;
    this.performanceMode = performanceMode;

    const baseDpr = window.devicePixelRatio || 1;
    let maxDpr = 2;
    if (performanceMode || quality === 'low') maxDpr = 1.15;
    else if (quality === 'medium') maxDpr = 1.5;

    this.renderer.setPixelRatio(Math.min(baseDpr, maxDpr) * resolutionScale);
    this.renderer.shadowMap.enabled = quality !== 'low';
    this.resize();
  }

  resize() {
    const w = this.canvas.clientWidth || window.innerWidth;
    const h = this.canvas.clientHeight || window.innerHeight;
    this.renderer.setSize(w, h, false);
  }

  render(scene, camera) {
    this.renderer.render(scene, camera);
  }

  dispose() {
    window.removeEventListener('resize', this.handleResize);
    this.renderer.dispose();
  }
}
