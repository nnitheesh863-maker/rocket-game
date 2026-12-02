import { Howl, Howler } from 'howler';

function encodeWavDataUri(sampleRate, samples) {
  const buffer = new ArrayBuffer(44 + samples.length * 2);
  const view = new DataView(buffer);
  const writeStr = (offset, str) => {
    for (let i = 0; i < str.length; i++) view.setUint8(offset + i, str.charCodeAt(i));
  };
  writeStr(0, 'RIFF');
  view.setUint32(4, 36 + samples.length * 2, true);
  writeStr(8, 'WAVE');
  writeStr(12, 'fmt ');
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true);
  view.setUint16(22, 1, true);
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate * 2, true);
  view.setUint16(32, 2, true);
  view.setUint16(34, 16, true);
  writeStr(36, 'data');
  view.setUint32(40, samples.length * 2, true);

  let offset = 44;
  for (let i = 0; i < samples.length; i++) {
    const s = Math.max(-1, Math.min(1, samples[i]));
    view.setInt16(offset, s < 0 ? s * 0x8000 : s * 0x7fff, true);
    offset += 2;
  }

  const bytes = new Uint8Array(buffer);
  let bin = '';
  for (let i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
  return `data:audio/wav;base64,${btoa(bin)}`;
}

function generateSoundBank() {
  const sr = 22050;
  const make = (dur, fn) => {
    const arr = new Float32Array(Math.floor(sr * dur));
    for (let i = 0; i < arr.length; i++) arr[i] = fn(i / sr, dur);
    return encodeWavDataUri(sr, arr);
  };

  return {
    countdown: make(0.18, (t, d) => Math.sin(2 * Math.PI * 880 * t) * Math.exp(-t * 10) * 0.45 * (1 - t / d)),
    ignition: make(0.9, (t, d) => ((Math.random() * 2 - 1) * 0.6 + Math.sin(2 * Math.PI * 62 * t) * 0.4) * Math.min(1, t * 8) * (1 - t / d)),
    thrust: make(1.2, (t) => ((Math.random() * 2 - 1) * 0.35 + Math.sin(2 * Math.PI * 55 * t) * 0.28 + Math.sin(2 * Math.PI * 110 * t) * 0.12)),
    wind: make(1.2, (t) => (Math.random() * 2 - 1) * 0.14 * (0.6 + 0.4 * Math.sin(t * 5))),
    stageSep: make(0.32, (t, d) => (Math.sin(2 * Math.PI * (240 - t * 400) * t) * 0.5 + (Math.random() * 2 - 1) * 0.25) * (1 - t / d)),
    spaceAmbience: make(2.0, (t) => (Math.sin(2 * Math.PI * 110 * t) * 0.08 + Math.sin(2 * Math.PI * 164.8 * t) * 0.06)),
    warning: make(0.28, (t) => Math.sin(2 * Math.PI * (t < 0.14 ? 980 : 740) * t) * 0.42),
    explosion: make(1.1, (t, d) => ((Math.random() * 2 - 1) * 0.75 + Math.sin(2 * Math.PI * 42 * t) * 0.3) * Math.pow(1 - t / d, 1.4)),
    landing: make(0.4, (t, d) => Math.sin(2 * Math.PI * 523.25 * t) * Math.exp(-t * 6) * 0.35 * (1 - t / d)),
    success: make(0.75, (t, d) => {
      const freq = t < 0.22 ? 523.25 : t < 0.44 ? 659.25 : 783.99;
      return Math.sin(2 * Math.PI * freq * t) * 0.35 * (1 - t / d);
    }),
    failure: make(0.65, (t, d) => {
      const freq = t < 0.3 ? 330 : 220;
      return Math.sin(2 * Math.PI * freq * t) * 0.35 * (1 - t / d);
    })
  };
}

export class AudioManager {
  constructor() {
    this.initialized = false;
    this.sounds = {};
    this.settings = { masterVolume: 0.7, musicVolume: 0.45, sfxVolume: 0.8, muted: false };
    this.thrustPlaying = false;
    this.ambiencePlaying = false;
  }

  unlockAndInit() {
    if (this.initialized) return;
    this.initialized = true;
    const bank = generateSoundBank();
    for (const [key, src] of Object.entries(bank)) {
      const isLoop = key === 'thrust' || key === 'wind' || key === 'spaceAmbience';
      this.sounds[key] = new Howl({ src: [src], loop: isLoop, volume: 0.5 });
    }
    this.applySettings(this.settings);
  }

  applySettings(settings) {
    this.settings = { ...this.settings, ...settings };
    Howler.mute(Boolean(this.settings.muted));
    Howler.volume(this.settings.masterVolume ?? 0.7);
    if (this.sounds.spaceAmbience) {
      this.sounds.spaceAmbience.volume((this.settings.musicVolume ?? 0.45) * 0.6);
    }
  }

  play(name) {
    if (!this.initialized || !this.sounds[name]) return;
    const s = this.sounds[name];
    if (name !== 'spaceAmbience') {
      s.volume(this.settings.sfxVolume ?? 0.8);
    }
    s.play();
  }

  speakCountdown(text) {
    if (this.settings.muted || typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    try {
      const utter = new SpeechSynthesisUtterance(text);
      utter.volume = Math.min(1, (this.settings.masterVolume || 0.7) * (this.settings.sfxVolume || 0.8));
      utter.rate = 1.05;
      window.speechSynthesis.speak(utter);
    } catch { /* optional speech synthesis */ }
  }

  updateFlightLoops({ engineIgnited, throttle, hasFuel, altitude, inSpace }) {
    if (!this.initialized) return;
    const shouldThrust = engineIgnited && hasFuel && throttle > 0.02;
    if (shouldThrust && !this.thrustPlaying) {
      this.sounds.thrust.play();
      this.thrustPlaying = true;
    } else if (!shouldThrust && this.thrustPlaying) {
      this.sounds.thrust.stop();
      this.thrustPlaying = false;
    }
    if (this.thrustPlaying) {
      this.sounds.thrust.volume((this.settings.sfxVolume ?? 0.8) * (0.2 + throttle * 0.8));
    }

    if (inSpace && !this.ambiencePlaying) {
      this.sounds.spaceAmbience.play();
      this.ambiencePlaying = true;
    } else if (!inSpace && this.ambiencePlaying) {
      this.sounds.spaceAmbience.stop();
      this.ambiencePlaying = false;
    }
  }

  stopAllLoops() {
    if (!this.initialized) return;
    this.sounds.thrust?.stop();
    this.sounds.wind?.stop();
    this.sounds.spaceAmbience?.stop();
    this.thrustPlaying = false;
    this.ambiencePlaying = false;
  }
}

export const audioManager = new AudioManager();
