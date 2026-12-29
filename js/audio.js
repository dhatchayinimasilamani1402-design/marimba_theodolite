// Procedural Web Audio API synthesizer for Marimba Theodolite
(function () {
  const PITCHES = [
    { name: "C4", freq: 261.63, color: "#e07a5f", height: 50, bounce: 0.72, noise: 1.00 },
    { name: "D4", freq: 293.66, color: "#e89d65", height: 47, bounce: 0.76, noise: 0.94 },
    { name: "E4", freq: 329.63, color: "#f2c16b", height: 44, bounce: 0.80, noise: 0.88 },
    { name: "G4", freq: 392.00, color: "#95c98a", height: 41, bounce: 0.84, noise: 0.80 },
    { name: "A4", freq: 440.00, color: "#6ec7c0", height: 38, bounce: 0.88, noise: 0.72 },
    { name: "C5", freq: 523.25, color: "#7ca8ea", height: 35, bounce: 0.92, noise: 0.64 },
  ];

  class SoundEngine {
    constructor() {
      this.ctx = null;
      this.muted = false;
      this.musicTimer = null;
      this.step = 0;
    }

    startAmbientMusic() {
      if (this.musicTimer || this.muted) return;
      const pattern = [0, 2, 3, 4, 2, 5, 3, 1];
      this.musicTimer = setInterval(() => {
        if (this.muted || !this.ctx || this.ctx.state !== "running") return;
        const noteIdx = pattern[this.step % pattern.length];
        this.playMarimba(noteIdx, 0.045, 0.85);
        // Subtle soft percussion woodblock click on off-beats
        if (this.step % 2 === 1) {
          this.playPercussionTick();
        }
        this.step++;
      }, 420);
    }

    playPercussionTick() {
      const ctx = this.ensureContext();
      if (!ctx) return;
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "triangle";
      osc.frequency.setValueAtTime(1180, now);
      osc.frequency.exponentialRampToValueAtTime(640, now + 0.025);
      gain.gain.setValueAtTime(0.022, now);
      gain.gain.exponentialRampToValueAtTime(0.0005, now + 0.03);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.035);
    }

    ensureContext() {
      if (this.muted) return null;
      if (!this.ctx) {
        const AudioCtx = window.AudioContext || window.webkitAudioContext;
        if (!AudioCtx) return null;
        this.ctx = new AudioCtx();
      }
      if (this.ctx.state === "suspended") {
        this.ctx.resume().catch(() => {});
      }
      this.startAmbientMusic();
      return this.ctx;
    }

    toggleMute() {
      this.muted = !this.muted;
      return this.muted;
    }

    playMarimba(pitchIndex, volume = 0.28, dampened = 1.0) {
      const ctx = this.ensureContext();
      if (!ctx) return;
      const p = PITCHES[pitchIndex] || PITCHES[0];
      const now = ctx.currentTime;
      const vol = Math.max(0.02, volume * dampened);

      // Fundamental warm wooden tone
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(p.freq, now);

      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(vol, now + 0.008);
      gain.gain.exponentialRampToValueAtTime(0.0008, now + 0.65 * Math.max(0.35, dampened));

      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.7);

      // 4th harmonic overtone (marimba bar character)
      const over = ctx.createOscillator();
      const overGain = ctx.createGain();
      over.type = "triangle";
      over.frequency.setValueAtTime(p.freq * 3.98, now);

      overGain.gain.setValueAtTime(0.001, now);
      overGain.gain.linearRampToValueAtTime(vol * 0.22 * dampened, now + 0.004);
      overGain.gain.exponentialRampToValueAtTime(0.0005, now + 0.14);

      over.connect(overGain);
      overGain.connect(ctx.destination);
      over.start(now);
      over.stop(now + 0.16);
    }

    playViaductBuild() {
      const ctx = this.ensureContext();
      if (!ctx) return;
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(480, now);
      osc.frequency.exponentialRampToValueAtTime(920, now + 0.11);
      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(0.11, now + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.0008, now + 0.18);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.2);
    }

    playFire() {
      const ctx = this.ensureContext();
      if (!ctx) return;
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "triangle";
      osc.frequency.setValueAtTime(190, now);
      osc.frequency.exponentialRampToValueAtTime(95, now + 0.12);
      gain.gain.setValueAtTime(0.18, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.14);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.15);
    }

    playBellWrongPitch() {
      const ctx = this.ensureContext();
      if (!ctx) return;
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "sawtooth";
      osc.frequency.setValueAtTime(175, now);
      osc.frequency.linearRampToValueAtTime(138, now + 0.18);
      gain.gain.setValueAtTime(0.07, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.2);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.22);
    }

    playAlert() {
      const ctx = this.ensureContext();
      if (!ctx) return;
      const now = ctx.currentTime;
      [0, 0.14].forEach((offset) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = "sawtooth";
        osc.frequency.setValueAtTime(520, now + offset);
        osc.frequency.linearRampToValueAtTime(340, now + offset + 0.11);
        gain.gain.setValueAtTime(0.12, now + offset);
        gain.gain.exponentialRampToValueAtTime(0.001, now + offset + 0.12);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now + offset);
        osc.stop(now + offset + 0.13);
      });
    }

    playVictory() {
      const ctx = this.ensureContext();
      if (!ctx) return;
      const notes = [0, 2, 3, 5];
      notes.forEach((pIdx, i) => {
        setTimeout(() => this.playMarimba(pIdx, 0.22, 1.0), i * 110);
      });
    }
  }

  window.MARIMBA_PITCHES = PITCHES;
  window.SoundEngine = SoundEngine;
})();
