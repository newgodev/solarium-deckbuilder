// Procedural Web Audio synthesizer for tactile card snaps, sword impacts, glass shields,
// Solar Bloom chimes, and boss transitions — 100% offline, zero audio file fetches, autoplay-safe.

export class SoundEngine {
  constructor() {
    this.ctx = null;
    this.muted = false;
  }

  ensureContext() {
    if (this.muted) return null;
    if (!this.ctx && typeof window !== 'undefined') {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (AudioCtx) {
        try {
          this.ctx = new AudioCtx();
        } catch {
          return null;
        }
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  toggleMute() {
    this.muted = !this.muted;
    return this.muted;
  }

  tone(freq, endFreq, duration, type = 'triangle', gainPeak = 0.12, delay = 0) {
    const ctx = this.ensureContext();
    if (!ctx) return;
    try {
      const now = ctx.currentTime + delay;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(Math.max(40, freq), now);
      if (endFreq !== freq) {
        osc.frequency.exponentialRampToValueAtTime(Math.max(40, endFreq), now + duration);
      }
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(gainPeak, now + 0.012);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + duration + 0.02);
    } catch {
      // Ignore autoplay lock errors before user interaction
    }
  }

  noiseBurst(duration = 0.08, gainPeak = 0.08, filterFreq = 1600) {
    const ctx = this.ensureContext();
    if (!ctx) return;
    try {
      const sampleRate = ctx.sampleRate;
      const len = Math.max(1, Math.floor(sampleRate * duration));
      const buf = ctx.createBuffer(1, len, sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < len; i += 1) {
        data[i] = (Math.random() * 2 - 1) * (1 - i / len);
      }
      const src = ctx.createBufferSource();
      src.buffer = buf;
      const filter = ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.value = filterFreq;
      const gain = ctx.createGain();
      const now = ctx.currentTime;
      gain.gain.setValueAtTime(gainPeak, now);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
      src.connect(filter);
      filter.connect(gain);
      gain.connect(ctx.destination);
      src.start(now);
    } catch {
      // Ignore audio errors
    }
  }

  playCardHover() {
    this.tone(540, 680, 0.045, 'sine', 0.035);
  }

  playCardSnap() {
    this.noiseBurst(0.055, 0.07, 2200);
    this.tone(320, 520, 0.08, 'triangle', 0.07);
  }

  playStrikeHit() {
    this.noiseBurst(0.11, 0.14, 900);
    this.tone(240, 75, 0.14, 'sawtooth', 0.11);
  }

  playShieldBlock() {
    this.tone(420, 840, 0.16, 'sine', 0.09);
    this.tone(630, 960, 0.18, 'triangle', 0.06, 0.03);
  }

  playBurnTick() {
    this.noiseBurst(0.09, 0.07, 2600);
    this.tone(360, 210, 0.11, 'sine', 0.06);
  }

  playSolarBloom() {
    const chord = [523.25, 659.25, 783.99, 1046.5];
    chord.forEach((f, idx) => {
      this.tone(f, f * 1.02, 0.36, 'triangle', 0.09, idx * 0.045);
    });
  }

  playPhaseShift() {
    this.tone(180, 90, 0.45, 'sawtooth', 0.13);
    this.tone(360, 720, 0.4, 'triangle', 0.09, 0.08);
  }

  playEndTurn() {
    this.tone(392, 293.66, 0.12, 'triangle', 0.07);
  }

  playCoin() {
    this.tone(988, 1318, 0.11, 'sine', 0.08);
    this.tone(1318, 1568, 0.14, 'sine', 0.07, 0.06);
  }

  playVictoryFanfare() {
    const notes = [523.25, 659.25, 783.99, 1046.5, 1318.5];
    notes.forEach((f, idx) => {
      this.tone(f, f, 0.4, 'triangle', 0.09, idx * 0.08);
    });
  }
}
