import type { BgmVibe, DramaEventType } from '../types/race';

interface VibePattern {
  bpm: number;
  melody: number[]; // MIDI note numbers (0 = rest)
  bass: number[];
  wave: OscillatorType;
}

const VIBE_PATTERNS: Record<Exclude<BgmVibe, 'custom'>, VibePattern> = {
  arcade: {
    bpm: 138,
    wave: 'triangle',
    melody: [
      72, 0, 76, 79, 84, 0, 79, 76,
      74, 0, 77, 81, 79, 0, 76, 0,
      72, 76, 79, 84, 86, 84, 79, 76,
      77, 74, 79, 76, 72, 0, 0, 0,
    ],
    bass: [
      48, 0, 55, 0, 48, 0, 55, 0,
      50, 0, 57, 0, 55, 0, 43, 0,
      48, 0, 55, 0, 53, 0, 48, 0,
      50, 0, 55, 0, 48, 0, 55, 0,
    ],
  },
  intense: {
    bpm: 148,
    wave: 'sawtooth',
    melody: [
      69, 69, 72, 0, 76, 0, 74, 72,
      69, 0, 67, 69, 72, 74, 76, 0,
      81, 0, 79, 76, 74, 76, 72, 0,
      69, 72, 74, 76, 79, 76, 74, 72,
    ],
    bass: [
      45, 45, 45, 45, 48, 48, 48, 48,
      43, 43, 43, 43, 45, 45, 52, 52,
      45, 45, 45, 45, 41, 41, 41, 41,
      43, 43, 43, 43, 40, 40, 52, 52,
    ],
  },
  lofi: {
    bpm: 106,
    wave: 'sine',
    melody: [
      67, 0, 71, 0, 74, 0, 76, 74,
      71, 0, 69, 0, 67, 0, 0, 0,
      64, 0, 67, 0, 71, 0, 74, 71,
      69, 0, 67, 64, 67, 0, 0, 0,
    ],
    bass: [
      43, 0, 0, 50, 43, 0, 0, 0,
      48, 0, 0, 55, 48, 0, 0, 0,
      40, 0, 0, 47, 40, 0, 0, 0,
      45, 0, 50, 0, 43, 0, 0, 0,
    ],
  },
};

function midiToFreq(midi: number): number {
  return 440 * Math.pow(2, (midi - 69) / 12);
}

export class AudioEngine {
  private ctx: AudioContext | null = null;
  private bgmGain: GainNode | null = null;
  private sfxGain: GainNode | null = null;

  private bgmVibe: BgmVibe = 'arcade';
  private bgmVolume = 0.45;
  private sfxVolume = 0.7;
  private muted = false;
  private hypeMode = false;

  private stepInterval: number | null = null;
  private stepIdx = 0;

  private customAudioEl: HTMLAudioElement | null = null;
  private customAudioUrl: string | null = null;
  public customTrackName: string | null = null;

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext })
          .webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
      this.bgmGain = this.ctx.createGain();
      this.sfxGain = this.ctx.createGain();
      this.bgmGain.connect(this.ctx.destination);
      this.sfxGain.connect(this.ctx.destination);
      this.syncGains();
    }
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }
    return this.ctx;
  }

  public configure(opts: {
    bgmVibe?: BgmVibe;
    bgmVolume?: number;
    sfxVolume?: number;
    muted?: boolean;
  }): void {
    const vibeChanged = opts.bgmVibe !== undefined && opts.bgmVibe !== this.bgmVibe;
    if (opts.bgmVibe !== undefined) this.bgmVibe = opts.bgmVibe;
    if (opts.bgmVolume !== undefined) this.bgmVolume = opts.bgmVolume;
    if (opts.sfxVolume !== undefined) this.sfxVolume = opts.sfxVolume;
    if (opts.muted !== undefined) this.muted = opts.muted;

    this.syncGains();

    if (vibeChanged && this.isBgmPlaying()) {
      this.startBgm();
    }
  }

  private syncGains(): void {
    const bgmVal = this.muted ? 0 : this.bgmVolume;
    const sfxVal = this.muted ? 0 : this.sfxVolume;
    if (this.bgmGain && this.ctx) {
      this.bgmGain.gain.setTargetAtTime(bgmVal, this.ctx.currentTime, 0.03);
    }
    if (this.sfxGain && this.ctx) {
      this.sfxGain.gain.setTargetAtTime(sfxVal, this.ctx.currentTime, 0.03);
    }
    if (this.customAudioEl) {
      this.customAudioEl.volume = Math.max(0, Math.min(1, bgmVal));
    }
  }

  public setCustomTrack(file: File): void {
    if (this.customAudioUrl) {
      URL.revokeObjectURL(this.customAudioUrl);
    }
    this.customAudioUrl = URL.createObjectURL(file);
    this.customTrackName = file.name;
    if (this.customAudioEl) {
      this.customAudioEl.pause();
    }
    const audio = new Audio(this.customAudioUrl);
    audio.loop = true;
    audio.volume = this.muted ? 0 : this.bgmVolume;
    this.customAudioEl = audio;
  }

  public isBgmPlaying(): boolean {
    return (
      this.stepInterval !== null ||
      (this.customAudioEl !== null && !this.customAudioEl.paused)
    );
  }

  public startBgm(): void {
    this.stopBgm();
    const ctx = this.ensureContext();
    if (!ctx) return;

    if (this.bgmVibe === 'custom' && this.customAudioEl) {
      this.customAudioEl.currentTime = 0;
      this.customAudioEl.playbackRate = this.hypeMode ? 1.2 : 1.0;
      this.customAudioEl.volume = this.muted ? 0 : this.bgmVolume;
      void this.customAudioEl.play().catch(() => {});
      return;
    }

    const patternKey = this.bgmVibe === 'custom' ? 'arcade' : this.bgmVibe;
    const pattern = VIBE_PATTERNS[patternKey];
    this.stepIdx = 0;
    const bpm = pattern.bpm * (this.hypeMode ? 1.22 : 1.0);
    const stepMs = (60 / bpm / 2) * 1000; // Eighth-note steps

    const tick = () => {
      if (!this.ctx || !this.bgmGain) return;
      const now = this.ctx.currentTime;
      const idx = this.stepIdx % pattern.melody.length;

      const melMidi = pattern.melody[idx];
      if (melMidi > 0) {
        this.playSynthNote(
          midiToFreq(melMidi),
          now,
          (stepMs / 1000) * 0.82,
          pattern.wave,
          0.16,
          this.bgmGain
        );
      }

      const bassMidi = pattern.bass[idx];
      if (bassMidi > 0) {
        this.playSynthNote(
          midiToFreq(bassMidi),
          now,
          (stepMs / 1000) * 0.9,
          'sine',
          0.22,
          this.bgmGain
        );
      }

      // Subtle hi-hat / kick rhythm
      if (idx % 4 === 0) {
        this.playKick(now, 0.14);
      } else if (idx % 2 === 1) {
        this.playTickHat(now, 0.04);
      }

      this.stepIdx += 1;
    };

    tick();
    this.stepInterval = window.setInterval(tick, stepMs);
  }

  public setHypeMode(enabled: boolean): void {
    if (this.hypeMode === enabled) return;
    this.hypeMode = enabled;
    if (this.customAudioEl && !this.customAudioEl.paused) {
      this.customAudioEl.playbackRate = enabled ? 1.2 : 1.0;
    } else if (this.stepInterval !== null) {
      // Restart synth sequencer at faster BPM seamlessly
      this.startBgm();
    }
  }

  public stopBgm(): void {
    if (this.stepInterval !== null) {
      clearInterval(this.stepInterval);
      this.stepInterval = null;
    }
    if (this.customAudioEl) {
      this.customAudioEl.pause();
    }
  }

  public playCountdownBeep(isGo: boolean): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain) return;
    const now = ctx.currentTime;
    if (isGo) {
      this.playSynthNote(880, now, 0.12, 'triangle', 0.35, this.sfxGain);
      this.playSynthNote(1174.66, now + 0.08, 0.32, 'triangle', 0.38, this.sfxGain);
    } else {
      this.playSynthNote(523.25, now, 0.14, 'sine', 0.3, this.sfxGain);
    }
  }

  public playDramaSfx(type: DramaEventType): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain) return;
    const now = ctx.currentTime;

    if (type === 'banana_slip') {
      // Classic cartoon slide-whistle drop
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(920, now);
      osc.frequency.exponentialRampToValueAtTime(220, now + 0.35);
      gain.gain.setValueAtTime(0.24, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.38);
      osc.connect(gain);
      gain.connect(this.sfxGain);
      osc.start(now);
      osc.stop(now + 0.4);
    } else if (type === 'rocket' || type === 'chili_fire') {
      // Rising boost whoosh
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(180, now);
      osc.frequency.exponentialRampToValueAtTime(760, now + 0.28);
      gain.gain.setValueAtTime(0.16, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.32);
      osc.connect(gain);
      gain.connect(this.sfxGain);
      osc.start(now);
      osc.stop(now + 0.34);
    } else if (type === 'boba_boost') {
      // Cheerful pop arpeggio
      this.playSynthNote(587.33, now, 0.08, 'triangle', 0.22, this.sfxGain);
      this.playSynthNote(783.99, now + 0.07, 0.08, 'triangle', 0.22, this.sfxGain);
      this.playSynthNote(1046.5, now + 0.14, 0.14, 'triangle', 0.24, this.sfxGain);
    } else if (type === 'ufo_beam') {
      // Sci-fi wobble
      const osc = ctx.createOscillator();
      const lfo = ctx.createOscillator();
      const lfoGain = ctx.createGain();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(520, now);
      lfo.frequency.setValueAtTime(14, now);
      lfoGain.gain.setValueAtTime(95, now);
      lfo.connect(lfoGain);
      lfoGain.connect(osc.frequency);
      gain.gain.setValueAtTime(0.18, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.42);
      osc.connect(gain);
      gain.connect(this.sfxGain);
      osc.start(now);
      lfo.start(now);
      osc.stop(now + 0.44);
      lfo.stop(now + 0.44);
    } else if (type === 'sleep') {
      // Low sleepy descending hum
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(300, now);
      osc.frequency.exponentialRampToValueAtTime(160, now + 0.35);
      gain.gain.setValueAtTime(0.2, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.38);
      osc.connect(gain);
      gain.connect(this.sfxGain);
      osc.start(now);
      osc.stop(now + 0.4);
    }
  }

  public playVictoryFanfare(): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain) return;
    const now = ctx.currentTime;
    const notes = [
      { f: 523.25, t: 0.0, d: 0.14 },
      { f: 659.25, t: 0.12, d: 0.14 },
      { f: 783.99, t: 0.24, d: 0.14 },
      { f: 1046.5, t: 0.38, d: 0.52 },
    ];
    for (const n of notes) {
      this.playSynthNote(n.f, now + n.t, n.d, 'triangle', 0.32, this.sfxGain);
      this.playSynthNote(n.f * 0.5, now + n.t, n.d, 'sine', 0.18, this.sfxGain);
    }
  }

  private playSynthNote(
    freq: number,
    startTime: number,
    duration: number,
    type: OscillatorType,
    volume: number,
    dest: AudioNode
  ): void {
    if (!this.ctx) return;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, startTime);

    gain.gain.setValueAtTime(0.0001, startTime);
    gain.gain.linearRampToValueAtTime(volume, startTime + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, startTime + duration);

    osc.connect(gain);
    gain.connect(dest);
    osc.start(startTime);
    osc.stop(startTime + duration + 0.02);
  }

  private playKick(startTime: number, volume: number): void {
    if (!this.ctx || !this.bgmGain) return;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(130, startTime);
    osc.frequency.exponentialRampToValueAtTime(42, startTime + 0.09);
    gain.gain.setValueAtTime(volume, startTime);
    gain.gain.exponentialRampToValueAtTime(0.001, startTime + 0.1);
    osc.connect(gain);
    gain.connect(this.bgmGain);
    osc.start(startTime);
    osc.stop(startTime + 0.11);
  }

  private playTickHat(startTime: number, volume: number): void {
    if (!this.ctx || !this.bgmGain) return;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'square';
    osc.frequency.setValueAtTime(3200, startTime);
    gain.gain.setValueAtTime(volume, startTime);
    gain.gain.exponentialRampToValueAtTime(0.001, startTime + 0.025);
    osc.connect(gain);
    gain.connect(this.bgmGain);
    osc.start(startTime);
    osc.stop(startTime + 0.03);
  }

  public dispose(): void {
    this.stopBgm();
    if (this.customAudioUrl) {
      URL.revokeObjectURL(this.customAudioUrl);
    }
    if (this.ctx) {
      void this.ctx.close();
      this.ctx = null;
    }
  }
}
