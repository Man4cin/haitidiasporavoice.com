"use client";

/**
 * Web Audio API sound design engine for Haiti Diaspora Voice.
 * Synthesizes subtle ancient-civilization sound effects (sand sifting, soft
 * bronze chimes, stone transitions) alongside the low-volume looping ambient
 * score. Handles Auto-Unlock on first user gesture for mobile/browser
 * AudioContext suspension, and keeps volume low and smooth.
 */
class MuseumAudioEngine {
  /** The AudioContext instance — may be null until first user gesture */
  ctx: AudioContext | null = null;
  /** Gain node that controls all output volume */
  masterGain: GainNode | null = null;
  /** Pink-noise buffer used for sand-sift and wind textures */
  noiseBuffer: AudioBuffer | null = null;
  /** The looping ambient MP3 element */
  musicEl: HTMLAudioElement | null = null;
  /** Timer handle for music volume fades */
  musicFadeTimer: number | null = null;
  /** Whether the engine is currently muted (user-initiated toggle) */
  muted = true;
  /** Whether the user has explicitly turned sound off via the UI */
  userExplicitlyMuted = false;
  /** Throttle tracker: last time a hover SFX played (ms since epoch) */
  lastHoverAt = 0;
  /** Throttle tracker: last time a sand-sift SFX played (ms since epoch) */
  lastSandAt = 0;

  /** Ensure the AudioContext is running after a user gesture, then unmute */
  private ensureContext(): AudioContext | null {
    if (typeof window === "undefined") return null;
    if (!this.ctx) {
      const AudioCtx: any = (window as any).AudioContext || (window as any).webkitAudioContext;
      if (!AudioCtx) return null;
      try {
        this.ctx = new AudioCtx();
        // If suspended after construction, try to resume immediately
        if (this.ctx && (this.ctx as any).state === "suspended") {
          try { this.ctx.resume().catch(() => {}); } catch (e) {}
        }
      } catch (e) {
        /* ignore TS narrowing / browser quirks */
        this.ctx = null;
      }
    } else {
      // ctx already exists; if suspended, resume
      if (this.ctx && (this.ctx as any).state === "suspended") {
        try { this.ctx.resume().catch(() => {}); } catch (e) {}
      }
    }
    return this.ctx;
  }

  /** Build a warm pink-tinted noise buffer for organic sand / wind textures */
  private createNoiseBuffer(): void {
    if (!this.ctx) return;
    const len = this.ctx.sampleRate * 1.8;
    const buffer = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    // Warm pink noise: cascaded integrators
    let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0;
    for (let i = 0; i < len; i++) {
      const white = Math.random() * 2 - 1;
      b0 = 0.99886 * b0 + white * 0.0555179;
      b1 = 0.99332 * b1 + white * 0.0750759;
      b2 = 0.96900 * b2 + white * 0.1538520;
      b3 = 0.86650 * b3 + white * 0.3104856;
      b4 = 0.55000 * b4 + white * 0.5329522;
      data[i] = (b0 + b1 + b2 + b3 + b4) * 0.045;
    }
    this.noiseBuffer = buffer;
  }

  /** Lazily create the <audio> element for the looping score */
  private ensureMusic(): HTMLAudioElement | null {
    if (typeof window === "undefined") return null;
    if (!this.musicEl) {
      this.musicEl = new Audio("/assets/ambient.mp3");
      this.musicEl.loop = true;
      this.musicEl.preload = "auto";
      this.musicEl.volume = 0; // will fade in after AudioContext is running
    }
    return this.musicEl;
  }

  /** Fade the music volume to targetVol over durationMs (24 steps) */
  private fadeMusic(targetVol: number, durationMs = 1100): void {
    const el = this.ensureMusic();
    if (!el) return;
    if (this.musicFadeTimer) {
      window.clearInterval(this.musicFadeTimer);
      this.musicFadeTimer = null;
    }
    const startVol = el.volume;
    const steps = 24;
    let step = 0;
    if (targetVol > 0 && el.paused) {
      el.play().catch(() => {});
    }
    this.musicFadeTimer = window.setInterval(() => {
      step++;
      const t = step / steps;
      // Cubic eased fade (ease-out if rising, ease-in if falling)
      const eased = targetVol > startVol ? t * t * (3 - 2 * t) : 1 - Math.pow(-2 * t + 2, 2) / 2;
      el.volume = Math.max(0, Math.min(1, startVol + (targetVol - startVol) * eased));
      if (step >= steps) {
        if (this.musicFadeTimer) {
          window.clearInterval(this.musicFadeTimer);
          this.musicFadeTimer = null;
        }
        if (targetVol === 0) el.pause();
      }
    }, Math.max(16, durationMs / steps));
  }

  /** Automatically unlock and start gentle audio on first user gesture.
   *  Returns true if unlock succeeded. */
  public unlockOnFirstGesture(): boolean {
    if (!this.muted || this.userExplicitlyMuted) return false;
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain) return false;
    // One-time allow: set muted to false persistently
    this.muted = false;
    this.userExplicitlyMuted = false;
    const now = ctx.currentTime;
    this.masterGain.gain.cancelScheduledValues(now);
    this.masterGain.gain.setTargetAtTime(0.72, now, 0.14);
    // Fade music in from 0
    this.fadeMusic(0.22, 1100);
    // Emit a tiny shimmer so the user knows audio is active
    this.playCrystalOpen();
    return true;
  }

  /** Set muted state explicitly (called by UI toggle) */
  public setEnabled(enable: boolean, explicit = true): boolean {
    this.muted = !enable;
    if (explicit) this.userExplicitlyMuted = !enable;

    const ctx = this.ensureContext();
    if (ctx && this.masterGain) {
      const now = ctx.currentTime;
      this.masterGain.gain.cancelScheduledValues(now);
      this.masterGain.gain.setTargetAtTime(enable ? 0.72 : 0, now, 0.12);
    }
    if (enable) {
      // If just enabled, ensure music plays (may already be fading)
      this.fadeMusic(0.22, 900);
      this.playCrystalOpen();
    } else {
      this.fadeMusic(0, 550);
    }
    return enable;
  }

  /** UI toggle: flip muted state */
  public toggle(): boolean {
    return this.setEnabled(this.muted, true);
  }

  /** Subtle warm breath/tick on interactive hover (throttled) */
  public playHover(): void {
    if (this.muted) return;
    const nowMs = performance.now();
    if (nowMs - this.lastHoverAt < 120) return;
    this.lastHoverAt = nowMs;
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = "sine";
    osc.frequency.setValueAtTime(360, now);
    osc.frequency.exponentialRampToValueAtTime(520, now + 0.08);
    g.gain.setValueAtTime(0.0001, now);
    g.gain.exponentialRampToValueAtTime(0.018, now + 0.02);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.14);
    osc.connect(g);
    g.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.16);
  }

  /** Soft antique bronze click feedback */
  public playClick(): void {
    if (this.muted) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = "triangle";
    osc.frequency.setValueAtTime(240, now);
    osc.frequency.exponentialRampToValueAtTime(150, now + 0.12);
    g.gain.setValueAtTime(0.0001, now);
    g.gain.exponentialRampToValueAtTime(0.044, now + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.18);
    osc.connect(g);
    g.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.2);
  }

  /** Velocity-responsive bandpass-filtered sand sift */
  public playSandScatter(intensity = 0.5): void {
    if (this.muted) return;
    const nowMs = performance.now();
    if (nowMs - this.lastSandAt < 95) return;
    this.lastSandAt = nowMs;
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain || !this.noiseBuffer) return;
    const now = ctx.currentTime;
    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const filter = ctx.createBiquadFilter();
    filter.type = "bandpass";
    const clamped = Math.max(0.15, Math.min(1, intensity));
    filter.frequency.setValueAtTime(800 + clamped * 1300, now);
    filter.frequency.exponentialRampToValueAtTime(520 + clamped * 700, now + 0.24);
    filter.Q.value = 1.5;
    const g = ctx.createGain();
    const peak = 0.02 + clamped * 0.028;
    g.gain.setValueAtTime(0.0001, now);
    g.gain.exponentialRampToValueAtTime(peak, now + 0.04);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.26);
    src.connect(filter);
    filter.connect(g);
    g.connect(this.masterGain);
    src.start(now, Math.random() * 0.9, 0.3);
  }

  /** Deep atmospheric wind + fifth drone swell between chapters */
  public playStageTransition(): void {
    if (this.muted) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain || !this.noiseBuffer) return;
    const now = ctx.currentTime;
    // Swept atmospheric wind
    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const filter = ctx.createBiquadFilter();
    filter.type = "lowpass";
    filter.frequency.setValueAtTime(150, now);
    filter.frequency.exponentialRampToValueAtTime(680, now + 0.48);
    filter.frequency.exponentialRampToValueAtTime(130, now + 1.2);
    const ng = ctx.createGain();
    ng.gain.setValueAtTime(0.0001, now);
    ng.gain.exponentialRampToValueAtTime(0.11, now + 0.35);
    ng.gain.exponentialRampToValueAtTime(0.0001, now + 1.3);
    src.connect(filter);
    filter.connect(ng);
    ng.connect(this.masterGain);
    src.start(now, Math.random() * 0.4, 1.4);
    // Subtle ancient fifth drone
    [110, 165].forEach((freq) => {
      const osc = ctx.createOscillator();
      const og = ctx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(freq, now);
      og.gain.setValueAtTime(0.0001, now);
      og.gain.exponentialRampToValueAtTime(0.028, now + 0.3);
      og.gain.exponentialRampToValueAtTime(0.0001, now + 1.15);
      osc.connect(og);
      og.connect(this.masterGain!);
      osc.start(now);
      osc.stop(now + 1.2);
    });
  }

  /** Shimmering glass harmonic chord when opening a crystal relic */
  public playCrystalOpen(): void {
    if (this.muted) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain) return;
    const now = ctx.currentTime;
    [392, 587.33, 783.99].forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = "sine";
      const t = now + i * 0.06;
      osc.frequency.setValueAtTime(freq, t);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(0.022 - i * 0.003, t + 0.08);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 1.1);
      osc.connect(g);
      g.connect(this.masterGain!);
      osc.start(t);
      osc.stop(t + 1.15);
    });
  }

  /** Shifting dune swell + soft bell when morphing monuments */
  public playMonumentMorph(): void {
    if (this.muted) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain || !this.noiseBuffer) return;
    const now = ctx.currentTime;
    // Swelling dune band-noise
    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const filter = ctx.createBiquadFilter();
    filter.type = "bandpass";
    filter.frequency.setValueAtTime(380, now);
    filter.frequency.exponentialRampToValueAtTime(1500, now + 0.5);
    filter.frequency.exponentialRampToValueAtTime(340, now + 1.05);
    filter.Q.value = 0.9;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, now);
    g.gain.exponentialRampToValueAtTime(0.07, now + 0.26);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 1.1);
    src.connect(filter);
    filter.connect(g);
    g.connect(this.masterGain);
    src.start(now, Math.random() * 0.5, 1.1);
    // Temple bell
    const bell = ctx.createOscillator();
    const bg = ctx.createGain();
    bell.type = "sine";
    bell.frequency.setValueAtTime(293.66, now + 0.07);
    bg.gain.setValueAtTime(0.0001, now + 0.07);
    bg.gain.exponentialRampToValueAtTime(0.022, now + 0.13);
    bg.gain.exponentialRampToValueAtTime(0.0001, now + 1.08);
    bell.connect(bg);
    bg.connect(this.masterGain);
    bell.start(now + 0.07);
    bell.stop(now + 1.15);
  }
}

export const museumAudio = new MuseumAudioEngine();
