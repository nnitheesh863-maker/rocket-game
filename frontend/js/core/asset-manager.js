import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';

function hash2D(x, y) {
  const n = Math.sin(x * 127.1 + y * 311.7) * 43758.5453123;
  return n - Math.floor(n);
}

function valueNoise(x, y) {
  const ix = Math.floor(x);
  const iy = Math.floor(y);
  const fx = x - ix;
  const fy = y - iy;
  const u = fx * fx * (3 - 2 * fx);
  const v = fy * fy * (3 - 2 * fy);
  const a = hash2D(ix, iy);
  const b = hash2D(ix + 1, iy);
  const c = hash2D(ix, iy + 1);
  const d = hash2D(ix + 1, iy + 1);
  return a * (1 - u) * (1 - v) + b * u * (1 - v) + c * (1 - u) * v + d * u * v;
}

function fbm(x, y, octaves = 5) {
  let value = 0;
  let amp = 0.5;
  let freq = 1;
  for (let i = 0; i < octaves; i++) {
    value += amp * valueNoise(x * freq, y * freq);
    freq *= 2.02;
    amp *= 0.5;
  }
  return value;
}

export class AssetManager {
  constructor() {
    this.gltfLoader = new GLTFLoader();
    this.textures = new Map();
    this.models = new Map();
  }

  async loadGLTFOptional(url) {
    if (this.models.has(url)) return this.models.get(url).clone();
    try {
      const gltf = await this.gltfLoader.loadAsync(url);
      this.models.set(url, gltf.scene);
      return gltf.scene.clone();
    } catch {
      return null;
    }
  }

  getEarthTextureSet(width = 1024, height = 512) {
    const key = `earth_set_${width}x${height}`;
    if (this.textures.has(key)) return this.textures.get(key);

    const makeCanvas = () => {
      const c = document.createElement('canvas');
      c.width = width;
      c.height = height;
      return c;
    };

    const albedoC = makeCanvas();
    const bumpC = makeCanvas();
    const roughC = makeCanvas();
    const lightsC = makeCanvas();

    const aCtx = albedoC.getContext('2d');
    const bCtx = bumpC.getContext('2d');
    const rCtx = roughC.getContext('2d');
    const lCtx = lightsC.getContext('2d');

    const aImg = aCtx.createImageData(width, height);
    const bImg = bCtx.createImageData(width, height);
    const rImg = rCtx.createImageData(width, height);
    const lImg = lCtx.createImageData(width, height);

    for (let y = 0; y < height; y++) {
      const v = y / height;
      const lat = Math.abs(v - 0.5) * 2;
      for (let x = 0; x < width; x++) {
        const u = x / width;
        const n = fbm(u * 7.5 + 1.4, v * 4.2 + 0.8, 5);
        const detail = fbm(u * 20, v * 12, 3) * 0.14;
        const elev = n + detail;
        const idx = (y * width + x) * 4;

        let bumpVal = 12;
        let roughVal = 58; // smooth water specular glints
        let lightVal = 0;

        if (lat > 0.85 - detail * 0.5) {
          aImg.data[idx] = 242;
          aImg.data[idx + 1] = 240;
          aImg.data[idx + 2] = 234;
          bumpVal = 110;
          roughVal = 110;
        } else if (elev > 0.54) {
          const highland = Math.min(1, (elev - 0.54) * 4.2);
          aImg.data[idx] = Math.round(90 + highland * 98);
          aImg.data[idx + 1] = Math.round(124 + highland * 54);
          aImg.data[idx + 2] = Math.round(94 + highland * 38);
          bumpVal = Math.round(90 + highland * 165);
          roughVal = 215;
          // City light clusters near coastal/lowland temperate belts
          if (highland < 0.36 && lat < 0.65) {
            const city = fbm(u * 48 + 7.1, v * 28 + 3.4, 2);
            if (city > 0.66) {
              lightVal = Math.round((city - 0.66) * 650);
            }
          }
        } else {
          const shelf = Math.max(0, (elev - 0.35) / 0.19);
          aImg.data[idx] = Math.round(24 + shelf * 40);
          aImg.data[idx + 1] = Math.round(74 + shelf * 56);
          aImg.data[idx + 2] = Math.round(114 + shelf * 36);
        }

        aImg.data[idx + 3] = 255;
        bImg.data[idx] = bImg.data[idx + 1] = bImg.data[idx + 2] = bumpVal;
        bImg.data[idx + 3] = 255;
        rImg.data[idx] = rImg.data[idx + 1] = rImg.data[idx + 2] = roughVal;
        rImg.data[idx + 3] = 255;

        lImg.data[idx] = Math.min(255, lightVal);
        lImg.data[idx + 1] = Math.min(255, Math.round(lightVal * 0.78));
        lImg.data[idx + 2] = Math.min(255, Math.round(lightVal * 0.45));
        lImg.data[idx + 3] = 255;
      }
    }

    aCtx.putImageData(aImg, 0, 0);
    bCtx.putImageData(bImg, 0, 0);
    rCtx.putImageData(rImg, 0, 0);
    lCtx.putImageData(lImg, 0, 0);

    const wrap = (canvas, srgb = false) => {
      const tex = new THREE.CanvasTexture(canvas);
      if (srgb) tex.colorSpace = THREE.SRGBColorSpace;
      tex.wrapS = THREE.RepeatWrapping;
      return tex;
    };

    const set = {
      map: wrap(albedoC, true),
      bumpMap: wrap(bumpC, false),
      roughnessMap: wrap(roughC, false),
      emissiveMap: wrap(lightsC, true)
    };
    this.textures.set(key, set);
    return set;
  }

  getEarthTexture(width = 1024, height = 512) {
    return this.getEarthTextureSet(width, height).map;
  }

  getCloudTexture(width = 1024, height = 512) {
    const key = `clouds_${width}x${height}`;
    if (this.textures.has(key)) return this.textures.get(key);

    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    const img = ctx.createImageData(width, height);

    for (let y = 0; y < height; y++) {
      const v = y / height;
      for (let x = 0; x < width; x++) {
        const u = x / width;
        const w = fbm(u * 10 + 4.1, v * 5.5 + 2.3, 4);
        const alpha = Math.max(0, Math.min(255, Math.round((w - 0.48) * 520)));
        const idx = (y * width + x) * 4;
        img.data[idx] = 255;
        img.data[idx + 1] = 253;
        img.data[idx + 2] = 248;
        img.data[idx + 3] = alpha;
      }
    }

    ctx.putImageData(img, 0, 0);
    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.wrapS = THREE.RepeatWrapping;
    this.textures.set(key, tex);
    return tex;
  }

  getPlanetTexture(type = 'moon', width = 512, height = 256) {
    const key = `${type}_${width}x${height}`;
    if (this.textures.has(key)) return this.textures.get(key);

    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    const img = ctx.createImageData(width, height);

    for (let y = 0; y < height; y++) {
      const v = y / height;
      for (let x = 0; x < width; x++) {
        const u = x / width;
        const n = fbm(u * 9, v * 5, 4);
        const crater = fbm(u * 24 + 3, v * 14 + 7, 2);
        const idx = (y * width + x) * 4;

        if (type === 'mars') {
          img.data[idx] = Math.round(168 + n * 58 - crater * 22);
          img.data[idx + 1] = Math.round(92 + n * 42 - crater * 14);
          img.data[idx + 2] = Math.round(64 + n * 24);
        } else {
          const g = Math.round(128 + n * 75 - crater * 34);
          img.data[idx] = g;
          img.data[idx + 1] = g - 2;
          img.data[idx + 2] = g - 5;
        }
        img.data[idx + 3] = 255;
      }
    }

    ctx.putImageData(img, 0, 0);
    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.wrapS = THREE.RepeatWrapping;
    this.textures.set(key, tex);
    return tex;
  }

  getRocketPanelMaps() {
    const key = 'rocket_panel_maps';
    if (this.textures.has(key)) return this.textures.get(key);

    const size = 256;
    const bumpC = document.createElement('canvas');
    bumpC.width = size;
    bumpC.height = size;
    const bCtx = bumpC.getContext('2d');
    bCtx.fillStyle = '#c8c8c8';
    bCtx.fillRect(0, 0, size, size);

    // Aerospace weld lines & panel grid
    bCtx.strokeStyle = '#707070';
    bCtx.lineWidth = 2;
    for (let y = 0; y < size; y += 32) {
      bCtx.beginPath();
      bCtx.moveTo(0, y);
      bCtx.lineTo(size, y);
      bCtx.stroke();
    }
    for (let x = 0; x < size; x += 64) {
      bCtx.beginPath();
      bCtx.moveTo(x, 0);
      bCtx.lineTo(x, size);
      bCtx.stroke();
    }
    // Subtle rivet dots
    bCtx.fillStyle = '#ececec';
    for (let y = 8; y < size; y += 32) {
      for (let x = 8; x < size; x += 16) {
        bCtx.fillRect(x, y, 2, 2);
      }
    }

    const bumpMap = new THREE.CanvasTexture(bumpC);
    bumpMap.wrapS = THREE.RepeatWrapping;
    bumpMap.wrapT = THREE.RepeatWrapping;
    bumpMap.repeat.set(2, 3);

    const maps = { bumpMap };
    this.textures.set(key, maps);
    return maps;
  }

  getSoftParticleTexture() {
    const key = 'soft_particle';
    if (this.textures.has(key)) return this.textures.get(key);
    const canvas = document.createElement('canvas');
    canvas.width = 64;
    canvas.height = 64;
    const ctx = canvas.getContext('2d');
    const grad = ctx.createRadialGradient(32, 32, 2, 32, 32, 32);
    grad.addColorStop(0, 'rgba(255,255,255,1)');
    grad.addColorStop(0.35, 'rgba(255,245,220,0.75)');
    grad.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 64, 64);
    const tex = new THREE.CanvasTexture(canvas);
    this.textures.set(key, tex);
    return tex;
  }

  dispose() {
    for (const val of this.textures.values()) {
      if (val instanceof THREE.Texture) val.dispose();
      else if (val && typeof val === 'object') {
        Object.values(val).forEach((t) => t?.dispose?.());
      }
    }
    this.textures.clear();
    this.models.clear();
  }
}

export const assets = new AssetManager();
