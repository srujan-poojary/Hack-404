// Web Audio & Cinematic Sound Engine

class SoundEngine {
  private ctx: AudioContext | null = null;
  public isMuted: boolean = false;
  private droneOsc: OscillatorNode | null = null;
  private droneGain: GainNode | null = null;
  private voiceAudio: HTMLAudioElement | null = null;
  private choiceAudio: HTMLAudioElement | null = null;
  private choiceFallbackTimer: ReturnType<typeof setTimeout> | null = null;
  private introFallbackTimer: ReturnType<typeof setTimeout> | null = null;
  private choiceCompleteCallback: (() => void) | null = null;
  private introCompleteCallback: (() => void) | null = null;
  private hasPlayedMorpheusVoice: boolean = false;
  private hasChosenPill: boolean = false;

  public init() {
    if (!this.ctx && typeof window !== "undefined") {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      this.ctx = new AudioCtx();
    }
    if (this.ctx && this.ctx.state === "suspended") {
      this.ctx.resume().catch(() => {});
    }
  }

  public preloadMorpheusAudio() {
    if (typeof window === "undefined") return;
    try {
      if (!this.voiceAudio) {
        this.voiceAudio = new Audio("/morpheus_intro.wav");
        this.voiceAudio.preload = "auto";
        this.voiceAudio.volume = 1.0;
      }
      // Warm cache for pill choice responses silently
      const bluePre = new Audio("/morpheus_blue.wav");
      bluePre.preload = "auto";
      const redPre = new Audio("/morpheus_red.wav");
      redPre.preload = "auto";
    } catch {}
  }

  // Play Morpheus opening dialogue (guarded: one-shot, invokes onEnded when finished)
  public async playMorpheusVoice(
    force: boolean = false,
    onEnded?: () => void
  ): Promise<boolean> {
    if (this.isMuted || typeof window === "undefined") return false;
    if (this.hasChosenPill) {
      onEnded?.();
      return true;
    }
    if (this.hasPlayedMorpheusVoice && !force) return true;

    let finished = false;
    const finishIntro = () => {
      if (finished) return;
      finished = true;
      if (this.introFallbackTimer) {
        clearTimeout(this.introFallbackTimer);
        this.introFallbackTimer = null;
      }
      this.introCompleteCallback = null;
      onEnded?.();
    };

    try {
      if (!this.voiceAudio) {
        this.voiceAudio = new Audio("/morpheus_intro.wav");
        this.voiceAudio.preload = "auto";
        this.voiceAudio.volume = 1.0;
      }
      const audio = this.voiceAudio;

      this.introCompleteCallback = finishIntro;

      const handleEnded = () => {
        audio.removeEventListener("ended", handleEnded);
        audio.removeEventListener("error", handleError);
        finishIntro();
      };
      const handleError = () => {
        audio.removeEventListener("ended", handleEnded);
        audio.removeEventListener("error", handleError);
        finishIntro();
      };

      audio.addEventListener("ended", handleEnded);
      audio.addEventListener("error", handleError);

      this.hasPlayedMorpheusVoice = true;
      audio.currentTime = 0;

      // Safety fallback ceiling in case browser stalls ended event (~8.9s clip)
      if (this.introFallbackTimer) clearTimeout(this.introFallbackTimer);
      this.introFallbackTimer = setTimeout(finishIntro, 11000);

      await audio.play();
      return true;
    } catch {
      // Autoplay blocked prior to interaction — clean up listeners & allow retry on gesture
      if (this.voiceAudio) {
        this.voiceAudio.pause();
      }
      if (this.introFallbackTimer) {
        clearTimeout(this.introFallbackTimer);
        this.introFallbackTimer = null;
      }
      this.introCompleteCallback = null;
      this.hasPlayedMorpheusVoice = false;
      return false;
    }
  }

  // Play pill-specific Morpheus voice and invoke onEnded strictly once when complete
  public playPillVoice(type: "blue" | "red", onEnded: () => void) {
    this.hasChosenPill = true;
    this.hasPlayedMorpheusVoice = true;
    this.stopIntroVoiceOnly();
    this.clearChoiceTimers();

    if (typeof window === "undefined") {
      onEnded();
      return;
    }

    let finished = false;
    const finish = () => {
      if (finished) return;
      finished = true;
      this.clearChoiceTimers();
      onEnded();
    };

    this.choiceCompleteCallback = finish;

    if (this.isMuted) {
      this.choiceFallbackTimer = setTimeout(finish, 900);
      return;
    }

    try {
      const src = type === "blue" ? "/morpheus_blue.wav" : "/morpheus_red.wav";
      const audio = new Audio(src);
      audio.volume = 1.0;
      this.choiceAudio = audio;

      const handleEnded = () => {
        audio.removeEventListener("ended", handleEnded);
        audio.removeEventListener("error", handleError);
        finish();
      };
      const handleError = () => {
        audio.removeEventListener("ended", handleEnded);
        audio.removeEventListener("error", handleError);
        finish();
      };

      audio.addEventListener("ended", handleEnded);
      audio.addEventListener("error", handleError);

      // Safety fallback ceiling in case browser stalls audio playback (~6.3s clip)
      this.choiceFallbackTimer = setTimeout(finish, 8500);

      const promise = audio.play();
      if (promise !== undefined) {
        promise.catch(() => {
          // If playback somehow failed despite click gesture, proceed smoothly
          this.clearChoiceTimers();
          this.choiceFallbackTimer = setTimeout(finish, 1100);
        });
      }
    } catch {
      this.choiceFallbackTimer = setTimeout(finish, 900);
    }
  }

  private clearChoiceTimers() {
    if (this.choiceFallbackTimer) {
      clearTimeout(this.choiceFallbackTimer);
      this.choiceFallbackTimer = null;
    }
  }

  private stopIntroVoiceOnly() {
    if (this.introFallbackTimer) {
      clearTimeout(this.introFallbackTimer);
      this.introFallbackTimer = null;
    }
    if (this.voiceAudio) {
      try {
        this.voiceAudio.pause();
        this.voiceAudio.currentTime = 0;
      } catch {}
    }
  }

  // Stop all active Morpheus voices
  public stopMorpheusVoice() {
    this.stopIntroVoiceOnly();
    this.clearChoiceTimers();
    if (this.choiceAudio) {
      try {
        this.choiceAudio.pause();
        this.choiceAudio.currentTime = 0;
      } catch {}
    }
    if (this.introCompleteCallback) {
      const cb = this.introCompleteCallback;
      this.introCompleteCallback = null;
      cb();
    }
    if (this.choiceCompleteCallback) {
      const cb = this.choiceCompleteCallback;
      this.choiceCompleteCallback = null;
      this.choiceFallbackTimer = setTimeout(cb, 550);
    }
  }

  // Reset voice state when returning to Standoff
  public resetVoice() {
    this.hasPlayedMorpheusVoice = false;
    this.hasChosenPill = false;
    this.introCompleteCallback = null;
    this.choiceCompleteCallback = null;
    this.stopMorpheusVoice();
  }

  // Low frequency drone disabled per user request ("I don't want that base")
  public startAmbientDrone() {
    return;
  }

  // Hover tone for Blue Pill (Eerie cursed 1994 synth ghost shimmer)
  public playBlueHover() {
    if (this.isMuted) return;
    this.init();
    if (!this.ctx) return;

    try {
      const now = this.ctx.currentTime;
      [185.0, 220.0].forEach((f, idx) => {
        if (!this.ctx) return;
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = "triangle";
        osc.frequency.setValueAtTime(f, now);
        osc.frequency.exponentialRampToValueAtTime(f * 0.78, now + 0.28);

        gain.gain.setValueAtTime(0.055 / (idx + 1), now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.3);

        osc.connect(gain);
        gain.connect(this.ctx.destination);
        osc.start(now);
        osc.stop(now + 0.3);
      });
    } catch {}
  }

  // Hover tone for Red Pill (Subtle deep ominous chime)
  public playRedHover() {
    if (this.isMuted) return;
    this.init();
    if (!this.ctx) return;

    try {
      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();

      osc.type = "triangle";
      osc.frequency.setValueAtTime(140, now);
      osc.frequency.exponentialRampToValueAtTime(68, now + 0.22);

      gain.gain.setValueAtTime(0.065, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.24);

      osc.connect(gain);
      gain.connect(this.ctx.destination);

      osc.start(now);
      osc.stop(now + 0.24);
    } catch {}
  }

  // Haunted Selection Confirmation Tone (allows voiceover to breathe immediately)
  public playPillSelection(type: "blue" | "red") {
    if (this.isMuted) return;
    this.init();
    if (!this.ctx) return;

    try {
      const now = this.ctx.currentTime;

      if (type === "blue") {
        // Dark eerie haunted arcade tape-dip chord instead of bright claw coin chime
        [146.83, 174.61, 220.0].forEach((f, idx) => {
          if (!this.ctx) return;
          const osc = this.ctx.createOscillator();
          const gain = this.ctx.createGain();
          osc.type = idx === 0 ? "triangle" : "sine";
          osc.frequency.setValueAtTime(f, now);
          osc.frequency.exponentialRampToValueAtTime(f * 0.65, now + 0.55);

          gain.gain.setValueAtTime(0.065 / (idx * 0.5 + 1), now);
          gain.gain.exponentialRampToValueAtTime(0.001, now + 0.58);

          osc.connect(gain);
          gain.connect(this.ctx.destination);
          osc.start(now);
          osc.stop(now + 0.6);
        });
      } else {
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = "triangle";
        osc.frequency.setValueAtTime(180, now);
        osc.frequency.exponentialRampToValueAtTime(55, now + 0.42);
        gain.gain.setValueAtTime(0.14, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.45);
        osc.connect(gain);
        gain.connect(this.ctx.destination);
        osc.start(now);
        osc.stop(now + 0.45);
      }
    } catch {}
  }

  // Cute mascot speech chirp (Animal Crossing / Anime style)
  public playByteSpeech() {
    if (this.isMuted) return;
    this.init();
    if (!this.ctx) return;
    try {
      const now = this.ctx.currentTime;
      const notes = [659.25, 783.99, 880, 1046.5];
      const freq = notes[Math.floor(Math.random() * notes.length)];
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();

      osc.type = "sine";
      osc.frequency.setValueAtTime(freq, now);
      osc.frequency.exponentialRampToValueAtTime(freq * 1.2, now + 0.08);

      gain.gain.setValueAtTime(0.05, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.09);

      osc.connect(gain);
      gain.connect(this.ctx.destination);

      osc.start(now);
      osc.stop(now + 0.09);
    } catch {}
  }

  // Arcade Claw Servo Movement
  public playClawMove() {
    if (this.isMuted) return;
    this.init();
    if (!this.ctx) return;
    try {
      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();

      osc.type = "sawtooth";
      osc.frequency.setValueAtTime(220, now);
      osc.frequency.linearRampToValueAtTime(260, now + 0.06);

      gain.gain.setValueAtTime(0.03, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.06);

      osc.connect(gain);
      gain.connect(this.ctx.destination);

      osc.start(now);
      osc.stop(now + 0.06);
    } catch {}
  }

  // Claw Drop Pneumatics
  public playClawDrop() {
    if (this.isMuted) return;
    this.init();
    if (!this.ctx) return;
    try {
      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();

      osc.type = "triangle";
      osc.frequency.setValueAtTime(600, now);
      osc.frequency.exponentialRampToValueAtTime(80, now + 0.35);

      gain.gain.setValueAtTime(0.08, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.35);

      osc.connect(gain);
      gain.connect(this.ctx.destination);

      osc.start(now);
      osc.stop(now + 0.35);
    } catch {}
  }

  // Claw Prize Win Fanfare
  public playClawWin() {
    if (this.isMuted) return;
    this.init();
    if (!this.ctx) return;
    try {
      const notes = [523.25, 659.25, 783.99, 1046.5];
      notes.forEach((freq, idx) => {
        if (!this.ctx) return;
        const now = this.ctx.currentTime + idx * 0.1;
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();

        osc.type = "triangle";
        osc.frequency.setValueAtTime(freq, now);

        gain.gain.setValueAtTime(0.09, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.25);

        osc.connect(gain);
        gain.connect(this.ctx.destination);

        osc.start(now);
        osc.stop(now + 0.25);
      });
    } catch {}
  }

  // Industrial Heavy Breaker Switch Clank
  public playBreakerSwitch() {
    if (this.isMuted) return;
    this.init();
    if (!this.ctx) return;
    try {
      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();

      osc.type = "square";
      osc.frequency.setValueAtTime(140, now);
      osc.frequency.exponentialRampToValueAtTime(30, now + 0.12);

      gain.gain.setValueAtTime(0.15, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.12);

      osc.connect(gain);
      gain.connect(this.ctx.destination);

      osc.start(now);
      osc.stop(now + 0.12);
    } catch {}
  }

  // Deep Resonant Power Grid Surge / Reactor Restoration
  public playPowerSurge() {
    if (this.isMuted) return;
    this.init();
    if (!this.ctx) return;
    try {
      const now = this.ctx.currentTime;
      const filter = this.ctx.createBiquadFilter();
      filter.type = "lowpass";
      filter.frequency.setValueAtTime(180, now);
      filter.frequency.exponentialRampToValueAtTime(920, now + 0.9);
      filter.connect(this.ctx.destination);

      [55, 110, 165].forEach((freq, idx) => {
        if (!this.ctx) return;
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = idx === 0 ? "sine" : "triangle";
        osc.frequency.setValueAtTime(freq, now);
        osc.frequency.exponentialRampToValueAtTime(freq * 1.5, now + 1.1);

        gain.gain.setValueAtTime(0.001, now);
        gain.gain.exponentialRampToValueAtTime(0.08 / (idx + 1), now + 0.25);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 1.25);

        osc.connect(gain);
        gain.connect(filter);
        osc.start(now);
        osc.stop(now + 1.3);
      });
    } catch {}
  }

  // Atmospheric Quantum Stargate Portal Warp Sound (replaces harsh buzz)
  public playPortalWarp() {
    if (this.isMuted) return;
    this.init();
    if (!this.ctx) return;
    try {
      const now = this.ctx.currentTime;

      const filter = this.ctx.createBiquadFilter();
      filter.type = "bandpass";
      filter.Q.setValueAtTime(2.4, now);
      filter.frequency.setValueAtTime(140, now);
      filter.frequency.exponentialRampToValueAtTime(1600, now + 0.65);
      filter.frequency.exponentialRampToValueAtTime(320, now + 1.35);
      filter.connect(this.ctx.destination);

      // Deep gravitational sub-bass swell
      const sub = this.ctx.createOscillator();
      const subGain = this.ctx.createGain();
      sub.type = "sine";
      sub.frequency.setValueAtTime(64, now);
      sub.frequency.exponentialRampToValueAtTime(36, now + 1.25);
      subGain.gain.setValueAtTime(0.001, now);
      subGain.gain.exponentialRampToValueAtTime(0.18, now + 0.25);
      subGain.gain.exponentialRampToValueAtTime(0.001, now + 1.35);
      sub.connect(subGain);
      subGain.connect(this.ctx.destination);
      sub.start(now);
      sub.stop(now + 1.4);

      // Ethereal harmonic portal shimmer chord
      [220, 329.63, 440, 659.25].forEach((freq, idx) => {
        if (!this.ctx) return;
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = "sine";
        osc.frequency.setValueAtTime(freq * 0.85, now);
        osc.frequency.exponentialRampToValueAtTime(freq * 1.12, now + 1.1);

        gain.gain.setValueAtTime(0.001, now);
        gain.gain.exponentialRampToValueAtTime(0.06 / (idx * 0.5 + 1), now + 0.3);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 1.35);

        osc.connect(gain);
        gain.connect(filter);
        osc.start(now);
        osc.stop(now + 1.4);
      });
    } catch {}
  }

  // Metallic grated floor footstep thud for FPP movement
  public playFootstep() {
    if (this.isMuted) return;
    this.init();
    if (!this.ctx) return;
    try {
      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = "triangle";
      osc.frequency.setValueAtTime(75 + Math.random() * 14, now);
      osc.frequency.exponentialRampToValueAtTime(28, now + 0.075);

      gain.gain.setValueAtTime(0.045, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.085);

      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start(now);
      osc.stop(now + 0.085);
    } catch {}
  }

  // Tactical wrist/suit flashlight toggle click
  public playFlashlightClick() {
    if (this.isMuted) return;
    this.init();
    if (!this.ctx) return;
    try {
      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = "square";
      osc.frequency.setValueAtTime(1100, now);
      osc.frequency.exponentialRampToValueAtTime(260, now + 0.03);
      gain.gain.setValueAtTime(0.05, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.035);
      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start(now);
      osc.stop(now + 0.035);
    } catch {}
  }

  // Haunted sci-fi server console uplink chime
  public playConsoleBoot() {
    if (this.isMuted) return;
    this.init();
    if (!this.ctx) return;
    try {
      const freqs = [220, 330, 523.25, 659.25];
      freqs.forEach((f, idx) => {
        if (!this.ctx) return;
        const t = this.ctx.currentTime + idx * 0.065;
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = "sine";
        osc.frequency.setValueAtTime(f, t);
        gain.gain.setValueAtTime(0.08, t);
        gain.gain.exponentialRampToValueAtTime(0.001, t + 0.22);
        osc.connect(gain);
        gain.connect(this.ctx.destination);
        osc.start(t);
        osc.stop(t + 0.23);
      });
    } catch {}
  }

  // Soft muffled thud on dusty 90s arcade carpet
  public playArcadeFootstep() {
    if (this.isMuted) return;
    this.init();
    if (!this.ctx) return;
    try {
      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(62 + Math.random() * 10, now);
      osc.frequency.exponentialRampToValueAtTime(22, now + 0.08);
      gain.gain.setValueAtTime(0.04, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.09);
      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start(now);
      osc.stop(now + 0.09);
    } catch {}
  }

  // Cursed detuned 1994 8-bit chiptune glitch chime
  public playHauntedChiptuneGlitch() {
    if (this.isMuted) return;
    this.init();
    if (!this.ctx) return;
    try {
      const notes = [523.25, 493.88, 392.0, 277.18, 185.0];
      notes.forEach((f, idx) => {
        if (!this.ctx) return;
        const t = this.ctx.currentTime + idx * 0.08;
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = idx % 2 === 0 ? "square" : "triangle";
        osc.frequency.setValueAtTime(f, t);
        osc.frequency.linearRampToValueAtTime(f * 0.92, t + 0.09);
        gain.gain.setValueAtTime(0.06, t);
        gain.gain.exponentialRampToValueAtTime(0.001, t + 0.14);
        osc.connect(gain);
        gain.connect(this.ctx.destination);
        osc.start(t);
        osc.stop(t + 0.15);
      });
    } catch {}
  }

  // Eerie 90s claw crane descent & cursed glass token chime
  public playClawDropChime() {
    if (this.isMuted) return;
    this.init();
    if (!this.ctx) return;
    try {
      const now = this.ctx.currentTime;
      const servo = this.ctx.createOscillator();
      const sGain = this.ctx.createGain();
      servo.type = "triangle";
      servo.frequency.setValueAtTime(190, now);
      servo.frequency.linearRampToValueAtTime(120, now + 0.45);
      sGain.gain.setValueAtTime(0.05, now);
      sGain.gain.exponentialRampToValueAtTime(0.001, now + 0.5);
      servo.connect(sGain);
      sGain.connect(this.ctx.destination);
      servo.start(now);
      servo.stop(now + 0.5);

      [783.99, 1046.5, 1318.5].forEach((freq, idx) => {
        if (!this.ctx) return;
        const t = now + 0.35 + idx * 0.09;
        const osc = this.ctx.createOscillator();
        const g = this.ctx.createGain();
        osc.type = "sine";
        osc.frequency.setValueAtTime(freq, t);
        g.gain.setValueAtTime(0.065, t);
        g.gain.exponentialRampToValueAtTime(0.001, t + 0.35);
        osc.connect(g);
        g.connect(this.ctx.destination);
        osc.start(t);
        osc.stop(t + 0.36);
      });
    } catch {}
  }

  // Out-of-this-world Interdimensional Stargate Warp Sound
  public playArcadeWarp() {
    if (this.isMuted) return;
    this.init();
    if (!this.ctx) return;
    try {
      const now = this.ctx.currentTime;

      // 1. Massive Sub-Bass Reality Drop Swell
      const sub = this.ctx.createOscillator();
      const subGain = this.ctx.createGain();
      sub.type = "sine";
      sub.frequency.setValueAtTime(92, now);
      sub.frequency.exponentialRampToValueAtTime(32, now + 1.35);
      subGain.gain.setValueAtTime(0.001, now);
      subGain.gain.exponentialRampToValueAtTime(0.24, now + 0.2);
      subGain.gain.exponentialRampToValueAtTime(0.001, now + 1.5);
      sub.connect(subGain);
      subGain.connect(this.ctx.destination);
      sub.start(now);
      sub.stop(now + 1.55);

      // 2. Sweeping Resonant Interstellar Choir & Sci-Fi Plasma Filter
      const filter = this.ctx.createBiquadFilter();
      filter.type = "bandpass";
      filter.Q.setValueAtTime(3.2, now);
      filter.frequency.setValueAtTime(180, now);
      filter.frequency.exponentialRampToValueAtTime(3400, now + 0.72);
      filter.frequency.exponentialRampToValueAtTime(520, now + 1.45);
      filter.connect(this.ctx.destination);

      [146.83, 220.0, 293.66, 440.0, 587.33, 880.0].forEach((f, idx) => {
        if (!this.ctx) return;
        const osc = this.ctx.createOscillator();
        const g = this.ctx.createGain();
        osc.type = idx % 2 === 0 ? "triangle" : "sine";
        osc.frequency.setValueAtTime(f * 0.72, now);
        osc.frequency.exponentialRampToValueAtTime(f * 1.35, now + 1.25);

        g.gain.setValueAtTime(0.001, now);
        g.gain.exponentialRampToValueAtTime(0.065 / (idx * 0.35 + 1), now + 0.28);
        g.gain.exponentialRampToValueAtTime(0.001, now + 1.45);
        osc.connect(g);
        g.connect(filter);
        osc.start(now);
        osc.stop(now + 1.5);
      });
    } catch {}
  }
}

export const sound = new SoundEngine();
