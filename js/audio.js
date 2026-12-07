/**
 * js/audio.js
 * Lightweight procedural Web Audio API sound effects for FOREST FIRE.
 * Works completely offline without external audio assets.
 */
(function (global) {
  'use strict';

  const AudioSystem = {
    ctx: null,
    enabled: true,
    lastStepTime: 0,
    lastDamageTime: 0,

    init() {
      if (!this.ctx && (window.AudioContext || window.webkitAudioContext)) {
        const AudioCtx = window.AudioContext || window.webkitAudioContext;
        this.ctx = new AudioCtx();
      }
      if (this.ctx && this.ctx.state === 'suspended') {
        this.ctx.resume().catch(() => {});
      }
    },

    setEnabled(val) {
      this.enabled = Boolean(val);
    },

    isEnabled() {
      return this.enabled;
    },

    toggle() {
      this.enabled = !this.enabled;
      if (this.enabled) {
        this.init();
        this.playHint();
      }
      return this.enabled;
    },

    _canPlay() {
      if (!this.enabled) return false;
      if (!this.ctx) this.init();
      return Boolean(this.ctx);
    },

    _tone(freq, duration, type = 'sine', volume = 0.12, endFreq = null, delay = 0) {
      if (!this._canPlay()) return;
      const now = this.ctx.currentTime + delay;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, now);
      if (endFreq !== null) {
        osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), now + duration);
      }
      gain.gain.setValueAtTime(volume, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + duration);
      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start(now);
      osc.stop(now + duration);
    },

    _noise(duration, volume = 0.08, filterFreq = 800) {
      if (!this._canPlay()) return;
      const bufferSize = Math.floor(this.ctx.sampleRate * duration);
      const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < bufferSize; i++) {
        data[i] = Math.random() * 2 - 1;
      }
      const source = this.ctx.createBufferSource();
      source.buffer = buffer;

      const filter = this.ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.value = filterFreq;

      const gain = this.ctx.createGain();
      const now = this.ctx.currentTime;
      gain.gain.setValueAtTime(volume, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + duration);

      source.connect(filter);
      filter.connect(gain);
      gain.connect(this.ctx.destination);
      source.start(now);
    },

    playStep() {
      const nowMs = performance.now();
      if (nowMs - this.lastStepTime < 230) return;
      this.lastStepTime = nowMs;
      this._noise(0.045, 0.035, 360);
    },

    playFireCrackle() {
      this._noise(0.14, 0.04, 1400);
    },

    playFireSpread() {
      this._noise(0.18, 0.055, 950);
      this._tone(180, 0.14, 'triangle', 0.05, 110);
    },

    playWarning() {
      this._tone(660, 0.11, 'square', 0.06, 520);
      this._tone(520, 0.11, 'square', 0.06, 440, 0.13);
    },

    playBranchFall() {
      this._noise(0.22, 0.12, 280);
      this._tone(130, 0.2, 'sawtooth', 0.08, 45);
    },

    playDamage() {
      const nowMs = performance.now();
      if (nowMs - this.lastDamageTime < 350) return;
      this.lastDamageTime = nowMs;
      this._tone(210, 0.16, 'sawtooth', 0.09, 95);
    },

    playHint() {
      this._tone(523.25, 0.12, 'triangle', 0.11, null, 0);
      this._tone(659.25, 0.16, 'triangle', 0.11, null, 0.09);
    },

    playWin() {
      const notes = [523.25, 659.25, 783.99, 1046.5];
      notes.forEach((n, idx) => {
        this._tone(n, 0.22, 'triangle', 0.12, null, idx * 0.11);
      });
    },

    playLose() {
      const notes = [330, 277.18, 220, 146.83];
      notes.forEach((n, idx) => {
        this._tone(n, 0.25, 'sawtooth', 0.09, null, idx * 0.14);
      });
    }
  };

  global.ForestAudio = AudioSystem;
})(window);
