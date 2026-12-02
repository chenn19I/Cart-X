import { DIMENSIONS } from '../data/dimensions';
import type { DimensionId } from './types';

export type MusicMode = 'menu' | 'pre_race' | 'race' | 'results';

export class ProceduralAudio {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private musicGain: GainNode | null = null;
  private sfxGain: GainNode | null = null;

  // Dual-oscillator engine synth
  private engineOsc: OscillatorNode | null = null;
  private engineHarmOsc: OscillatorNode | null = null;
  private engineFilter: BiquadFilterNode | null = null;
  private engineGain: GainNode | null = null;

  // Continuous filtered-noise drift tire screech
  private noiseBuffer: AudioBuffer | null = null;
  private driftSource: AudioBufferSourceNode | null = null;
  private driftFilter: BiquadFilterNode | null = null;
  private driftGain: GainNode | null = null;

  private musicVolume = 0.5;
  private sfxVolume = 0.65;
  private stepAccum = 0;
  private stepIdx = 0;
  private currentDim: DimensionId = 'base';
  private musicMode: MusicMode = 'menu';
  private intensityBlend = 0; // 0 = calm pad/bass, 1 = full drums + lead + arp
  private tempoMult = 1.0;
  private unlocked = false;
  private lastWallScrapeAt = 0;

  unlock(): void {
    if (this.unlocked) {
      if (this.ctx && this.ctx.state === 'suspended') {
        void this.ctx.resume();
      }
      return;
    }
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    try {
      this.ctx = new AudioCtx();
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = 0.82;
      this.masterGain.connect(this.ctx.destination);

      this.musicGain = this.ctx.createGain();
      this.musicGain.gain.value = this.musicVolume;
      this.musicGain.connect(this.masterGain);

      this.sfxGain = this.ctx.createGain();
      this.sfxGain.gain.value = this.sfxVolume;
      this.sfxGain.connect(this.masterGain);

      // Shared white-noise buffer (1s loopable) for hi-hats, snares & tire drift screech
      const sampleRate = this.ctx.sampleRate;
      const buf = this.ctx.createBuffer(1, sampleRate, sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < sampleRate; i++) {
        data[i] = Math.random() * 2 - 1;
      }
      this.noiseBuffer = buf;

      // Dual-oscillator harmonic kart engine
      this.engineOsc = this.ctx.createOscillator();
      this.engineOsc.type = 'triangle';
      this.engineOsc.frequency.value = 64;

      this.engineHarmOsc = this.ctx.createOscillator();
      this.engineHarmOsc.type = 'sawtooth';
      this.engineHarmOsc.frequency.value = 128;

      const harmMix = this.ctx.createGain();
      harmMix.gain.value = 0.28;

      this.engineFilter = this.ctx.createBiquadFilter();
      this.engineFilter.type = 'lowpass';
      this.engineFilter.frequency.value = 320;

      this.engineGain = this.ctx.createGain();
      this.engineGain.gain.value = 0;

      this.engineOsc.connect(this.engineFilter);
      this.engineHarmOsc.connect(harmMix);
      harmMix.connect(this.engineFilter);
      this.engineFilter.connect(this.engineGain);
      this.engineGain.connect(this.sfxGain);

      this.engineOsc.start();
      this.engineHarmOsc.start();

      // Continuous bandpass-filtered drift screech
      this.driftSource = this.ctx.createBufferSource();
      this.driftSource.buffer = buf;
      this.driftSource.loop = true;

      this.driftFilter = this.ctx.createBiquadFilter();
      this.driftFilter.type = 'bandpass';
      this.driftFilter.frequency.value = 1350;
      this.driftFilter.Q.value = 3.2;

      this.driftGain = this.ctx.createGain();
      this.driftGain.gain.value = 0;

      this.driftSource.connect(this.driftFilter);
      this.driftFilter.connect(this.driftGain);
      this.driftGain.connect(this.sfxGain);
      this.driftSource.start();

      this.unlocked = true;
    } catch {
      // Web Audio unavailable
    }
  }

  isUnlocked(): boolean {
    return this.unlocked;
  }

  setVolumes(musicVol: number, sfxVol: number): void {
    this.musicVolume = musicVol;
    this.sfxVolume = sfxVol;
    if (this.musicGain && this.ctx) {
      this.musicGain.gain.setTargetAtTime(musicVol, this.ctx.currentTime, 0.05);
    }
    if (this.sfxGain && this.ctx) {
      this.sfxGain.gain.setTargetAtTime(sfxVol, this.ctx.currentTime, 0.05);
    }
  }

  setMusicState(mode: MusicMode): void {
    if (this.musicMode !== mode) {
      this.musicMode = mode;
      this.stepIdx = 0;
    }
  }

  setEngineState(active: boolean, speedRatio: number, isBoosting: boolean): void {
    if (!this.ctx || !this.engineOsc || !this.engineHarmOsc || !this.engineGain || !this.engineFilter) return;
    const now = this.ctx.currentTime;
    if (!active) {
      this.engineGain.gain.setTargetAtTime(0, now, 0.08);
      return;
    }
    const baseHz = 56 + speedRatio * 96 + (isBoosting ? 34 : 0);
    const cutoff = 260 + speedRatio * 560 + (isBoosting ? 320 : 0);
    const gain = 0.032 + speedRatio * 0.038 + (isBoosting ? 0.015 : 0);
    this.engineOsc.frequency.setTargetAtTime(baseHz, now, 0.05);
    this.engineHarmOsc.frequency.setTargetAtTime(baseHz * 1.98, now, 0.05);
    this.engineFilter.frequency.setTargetAtTime(cutoff, now, 0.06);
    this.engineGain.gain.setTargetAtTime(gain, now, 0.06);
  }

  setLaunchChargeAudio(chargeSec: number, isOverheating: boolean): void {
    if (!this.ctx || !this.engineOsc || !this.engineHarmOsc || !this.engineGain || !this.engineFilter) return;
    const now = this.ctx.currentTime;
    if (chargeSec <= 0.04) {
      this.engineGain.gain.setTargetAtTime(0.015, now, 0.08);
      this.engineOsc.frequency.setTargetAtTime(62, now, 0.08);
      this.engineHarmOsc.frequency.setTargetAtTime(124, now, 0.08);
      return;
    }
    const revNorm = Math.min(1.4, chargeSec / 1.35);
    const revHz = 68 + revNorm * 105 + (isOverheating ? 32 : 0);
    this.engineOsc.frequency.setTargetAtTime(revHz, now, 0.04);
    this.engineHarmOsc.frequency.setTargetAtTime(revHz * 2.02, now, 0.04);
    this.engineFilter.frequency.setTargetAtTime(340 + revNorm * 650, now, 0.05);
    this.engineGain.gain.setTargetAtTime(0.045 + Math.min(0.03, revNorm * 0.025), now, 0.04);
  }

  setDriftState(active: boolean, level: 0 | 1 | 2 | 3): void {
    if (!this.ctx || !this.driftGain || !this.driftFilter) return;
    const now = this.ctx.currentTime;
    if (!active) {
      this.driftGain.gain.setTargetAtTime(0, now, 0.05);
      return;
    }
    const freq = level === 3 ? 2100 : level === 2 ? 1750 : level === 1 ? 1450 : 1200;
    const gain = level === 3 ? 0.042 : level === 2 ? 0.032 : 0.022;
    this.driftFilter.frequency.setTargetAtTime(freq, now, 0.05);
    this.driftGain.gain.setTargetAtTime(gain, now, 0.05);
  }

  setMusicMood(dim: DimensionId, intensity: number, tempoMult: number): void {
    this.currentDim = dim;
    this.intensityBlend = Math.max(0, Math.min(1, intensity));
    this.tempoMult = tempoMult;
  }

  update(dt: number, playingMusic: boolean): { beatPhase: number } {
    const dim = DIMENSIONS[this.currentDim];
    const baseBpm =
      this.musicMode === 'menu'
        ? 92
        : this.musicMode === 'pre_race'
          ? 112
          : this.musicMode === 'results'
            ? 104
            : dim.bpm * this.tempoMult;
    const eighthSec = 60 / baseBpm / 2;

    if (!playingMusic || !this.ctx || !this.musicGain || this.musicVolume <= 0.01) {
      this.stepAccum = (this.stepAccum + dt) % (eighthSec * 2);
      return { beatPhase: this.stepAccum / (eighthSec * 2) };
    }

    this.stepAccum += dt;
    while (this.stepAccum >= eighthSec) {
      this.stepAccum -= eighthSec;
      this.triggerMusicStep(dim.scaleHz, eighthSec);
      this.stepIdx = (this.stepIdx + 1) % 32;
    }

    return { beatPhase: this.stepAccum / eighthSec };
  }

  private triggerMusicStep(scale: number[], stepDur: number): void {
    if (!this.ctx || !this.musicGain) return;
    const now = this.ctx.currentTime;
    const step = this.stepIdx;

    if (this.musicMode === 'menu') {
      // Velvet futuristic Prisma lounge groove
      const bassNote = scale[[0, 0, 2, 0, 3, 3, 4, 2][Math.floor(step / 4) % 8]] * 0.5;
      if (step % 4 === 0) {
        this.playTone(bassNote, 'triangle', stepDur * 3.4, 0.085, this.musicGain, now);
        this.playTone(scale[0], 'sine', stepDur * 3.6, 0.045, this.musicGain, now);
        this.playTone(scale[2], 'sine', stepDur * 3.6, 0.035, this.musicGain, now);
      }
      if (step % 2 === 0) {
        const arp = scale[(step / 2 + Math.floor(step / 8)) % scale.length];
        this.playTone(arp, 'sine', stepDur * 1.4, 0.05, this.musicGain, now);
      }
      return;
    }

    if (this.musicMode === 'pre_race') {
      // Energetic stadium anticipation build-up pulse
      if (step % 2 === 0) {
        this.triggerKick(now, 0.14);
      }
      const tensionNote = scale[(step % 4) + (step > 15 ? 1 : 0)] ?? scale[0];
      this.playTone(tensionNote * 0.5, 'triangle', stepDur * 0.75, 0.11, this.musicGain, now);
      this.playTone(tensionNote * 1.5, 'sine', stepDur * 0.45, 0.045, this.musicGain, now);
      this.triggerNoiseHit(now, 0.04, 4200, 0.03);
      return;
    }

    if (this.musicMode === 'results') {
      if (step % 4 === 0) {
        this.triggerKick(now, 0.12);
        this.playTone(scale[0] * 0.5, 'triangle', stepDur * 3.2, 0.1, this.musicGain, now);
      }
      const fanfareIdx = [0, 2, 4, 5, 4, 2, 3, 4][step % 8] % scale.length;
      if (step % 2 === 0) {
        this.playTone(scale[fanfareIdx], 'triangle', stepDur * 1.2, 0.08, this.musicGain, now);
      }
      return;
    }

    // Full 4-layer Race Soundtrack
    // Layer 1: Driving Kick & Crisp Snare/Hi-Hat rhythm
    if (step % 4 === 0) {
      this.triggerKick(now, 0.16);
    }
    if (step % 8 === 4 && this.intensityBlend > 0.1) {
      this.triggerNoiseHit(now, 0.11, 1600, 0.075 * (0.4 + 0.6 * this.intensityBlend));
    } else if (step % 2 === 1) {
      this.triggerNoiseHit(now, 0.04, 5400, 0.032 + 0.025 * this.intensityBlend);
    }

    // Layer 2: Syncopated Synth Bass + Chord Pad
    const bassPattern = [0, 0, 2, 0, 3, 2, 1, 4, 0, 2, 4, 3, 2, 1, 3, 4];
    const bassFreq = scale[bassPattern[step % bassPattern.length]] * 0.5;
    this.playTone(bassFreq, 'triangle', stepDur * 0.85, 0.135, this.musicGain, now);

    if (step % 8 === 0) {
      this.playTone(scale[0], 'sine', stepDur * 6.5, 0.058, this.musicGain, now);
      this.playTone(scale[2], 'sine', stepDur * 6.5, 0.044, this.musicGain, now);
      this.playTone(scale[4 % scale.length], 'sine', stepDur * 6.5, 0.035, this.musicGain, now);
    }

    // Layer 3 & 4 (Crossfaded Intensity): Expressive Lead Melody & Shimmer Arp
    if (this.intensityBlend > 0.06) {
      const leadSeq = [0, 2, 4, 2, 5, 4, 3, 2, 1, 3, 5, 4, 2, 4, 5, 0];
      if (step % 2 === 0) {
        const lFreq = scale[leadSeq[Math.floor(step / 2) % leadSeq.length]];
        this.playTone(lFreq, 'sawtooth', stepDur * 1.15, 0.052 * this.intensityBlend, this.musicGain, now, 1350);
      }
      const arpFreq = scale[(step * 3 + 1) % scale.length] * (step % 8 === 7 ? 2 : 1);
      this.playTone(arpFreq, 'triangle', stepDur * 0.48, 0.04 * this.intensityBlend, this.musicGain, now, 2200);
    }
  }

  private triggerKick(startTime: number, peakGain: number): void {
    if (!this.ctx || !this.musicGain) return;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(128, startTime);
    osc.frequency.exponentialRampToValueAtTime(42, startTime + 0.11);
    gain.gain.setValueAtTime(peakGain, startTime);
    gain.gain.exponentialRampToValueAtTime(0.0001, startTime + 0.14);
    osc.connect(gain);
    gain.connect(this.musicGain);
    osc.start(startTime);
    osc.stop(startTime + 0.15);
  }

  private triggerNoiseHit(startTime: number, dur: number, centerHz: number, peakGain: number): void {
    if (!this.ctx || !this.musicGain || !this.noiseBuffer) return;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'highpass';
    filter.frequency.setValueAtTime(centerHz, startTime);
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(peakGain, startTime);
    gain.gain.exponentialRampToValueAtTime(0.0001, startTime + dur);
    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.musicGain);
    src.start(startTime);
    src.stop(startTime + dur + 0.02);
  }

  private playTone(
    freq: number,
    type: OscillatorType,
    dur: number,
    peakGain: number,
    dest: AudioNode,
    startTime: number,
    cutoffHz?: number,
  ): void {
    if (!this.ctx) return;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, startTime);

    gain.gain.setValueAtTime(0.0001, startTime);
    gain.gain.linearRampToValueAtTime(peakGain, startTime + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, startTime + Math.max(0.03, dur));

    if (cutoffHz) {
      const filter = this.ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(cutoffHz, startTime);
      osc.connect(filter);
      filter.connect(gain);
    } else {
      osc.connect(gain);
    }

    gain.connect(dest);
    osc.start(startTime);
    osc.stop(startTime + dur + 0.03);
  }

  playArenaIntro(): void {
    if (!this.ctx || !this.sfxGain) return;
    const now = this.ctx.currentTime;
    // Stadium sub boom + sparkling ascending Prisma chord fanfare
    const sub = this.ctx.createOscillator();
    const subGain = this.ctx.createGain();
    sub.type = 'sine';
    sub.frequency.setValueAtTime(92, now);
    sub.frequency.exponentialRampToValueAtTime(42, now + 0.55);
    subGain.gain.setValueAtTime(0.24, now);
    subGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.6);
    sub.connect(subGain);
    subGain.connect(this.sfxGain);
    sub.start(now);
    sub.stop(now + 0.62);

    const fanfare = [329.63, 440.0, 554.37, 659.25, 880.0];
    fanfare.forEach((f, idx) => {
      this.playTone(f, 'triangle', 0.42, 0.14, this.sfxGain!, now + idx * 0.075);
      this.playTone(f * 0.5, 'sine', 0.45, 0.08, this.sfxGain!, now + idx * 0.075);
    });
  }

  playCountdownStep(step: 3 | 2 | 1 | 'go'): void {
    if (!this.ctx || !this.sfxGain) return;
    const now = this.ctx.currentTime;
    if (step === 'go') {
      // Triumphant dual-chord stadium launch horn + sub burst
      [523.25, 659.25, 783.99, 1046.5].forEach((f) => {
        this.playTone(f, 'sawtooth', 0.44, 0.11, this.sfxGain!, now, 2200);
        this.playTone(f, 'triangle', 0.48, 0.14, this.sfxGain!, now);
      });
      this.playTone(130.81, 'sine', 0.35, 0.2, this.sfxGain, now);
      return;
    }
    const baseHz = step === 3 ? 392.0 : step === 2 ? 440.0 : 523.25;
    this.playTone(baseHz, 'triangle', 0.22, 0.19, this.sfxGain, now);
    this.playTone(baseHz * 1.5, 'sine', 0.18, 0.09, this.sfxGain, now);
  }

  playCountdown(go: boolean): void {
    this.playCountdownStep(go ? 'go' : 2);
  }

  playPrismLaunch(perfect: boolean): void {
    if (!this.ctx || !this.sfxGain) return;
    const now = this.ctx.currentTime;
    if (perfect) {
      [587.33, 880.0, 1174.66].forEach((f, i) => {
        this.playTone(f, 'sawtooth', 0.28, 0.13, this.sfxGain!, now + i * 0.04, 2400);
      });
    } else {
      this.playTone(145, 'sawtooth', 0.28, 0.16, this.sfxGain, now, 340);
      this.playTone(98, 'triangle', 0.3, 0.18, this.sfxGain, now);
    }
  }

  playVehicleAbility(): void {
    if (!this.ctx || !this.sfxGain) return;
    const now = this.ctx.currentTime;
    [659.25, 987.77, 1318.51].forEach((f, i) => {
      this.playTone(f, 'sine', 0.22, 0.13, this.sfxGain!, now + i * 0.035);
    });
  }

  playMiniTurbo(level: 1 | 2 | 3): void {
    if (!this.ctx || !this.sfxGain) return;
    const now = this.ctx.currentTime;
    const freqs = level === 1 ? [523.25] : level === 2 ? [587.33, 783.99] : [659.25, 880, 1046.5];
    freqs.forEach((f, idx) => {
      this.playTone(f, 'triangle', 0.24, 0.16, this.sfxGain!, now + idx * 0.045);
    });
  }

  playSeamGraze(): void {
    if (!this.ctx || !this.sfxGain) return;
    const now = this.ctx.currentTime;
    this.playTone(1046.5, 'sine', 0.12, 0.11, this.sfxGain, now);
    this.playTone(1318.5, 'sine', 0.14, 0.09, this.sfxGain, now + 0.03);
  }

  playFragmen(count: number): void {
    if (!this.ctx || !this.sfxGain) return;
    const notes = [523.25, 587.33, 659.25, 783.99, 880, 1046.5];
    const freq = notes[count % notes.length];
    this.playTone(freq, 'sine', 0.16, 0.14, this.sfxGain, this.ctx.currentTime);
  }

  playBoostPad(): void {
    if (!this.ctx || !this.sfxGain) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(260, now);
    osc.frequency.exponentialRampToValueAtTime(840, now + 0.22);
    gain.gain.setValueAtTime(0.11, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.25);
    osc.connect(gain);
    gain.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + 0.26);
  }

  playWarpTunnel(): void {
    if (!this.ctx || !this.sfxGain) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(140, now);
    osc.frequency.exponentialRampToValueAtTime(640, now + 1.3);
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(400, now);
    filter.frequency.exponentialRampToValueAtTime(1900, now + 1.3);
    gain.gain.setValueAtTime(0.16, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 1.5);
    osc.connect(filter);
    filter.connect(gain);
    gain.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + 1.55);
  }

  playHazardWarning(): void {
    if (!this.ctx || !this.sfxGain) return;
    const now = this.ctx.currentTime;
    this.playTone(880, 'square', 0.08, 0.07, this.sfxGain, now);
    this.playTone(880, 'square', 0.08, 0.07, this.sfxGain, now + 0.14);
  }

  playItemPickup(): void {
    if (!this.ctx || !this.sfxGain) return;
    const now = this.ctx.currentTime;
    this.playTone(440, 'triangle', 0.07, 0.12, this.sfxGain, now);
    this.playTone(659.25, 'triangle', 0.1, 0.12, this.sfxGain, now + 0.06);
  }

  playItemUse(): void {
    if (!this.ctx || !this.sfxGain) return;
    this.playTone(340, 'sawtooth', 0.18, 0.12, this.sfxGain, this.ctx.currentTime, 1200);
  }

  playLightningStrike(): void {
    if (!this.ctx || !this.sfxGain) return;
    const now = this.ctx.currentTime;
    this.playTone(1180, 'sawtooth', 0.09, 0.16, this.sfxGain, now, 2800);
    this.playTone(180, 'sawtooth', 0.28, 0.2, this.sfxGain, now + 0.03, 520);
  }

  playMirrorReflect(): void {
    if (!this.ctx || !this.sfxGain) return;
    const now = this.ctx.currentTime;
    this.playTone(1318.5, 'sine', 0.14, 0.14, this.sfxGain, now);
    this.playTone(1760.0, 'sine', 0.18, 0.12, this.sfxGain, now + 0.04);
  }

  playMistWhoosh(): void {
    if (!this.ctx || !this.sfxGain) return;
    this.playTone(290, 'sine', 0.34, 0.13, this.sfxGain, this.ctx.currentTime, 700);
  }

  playGateDashCombo(combo: number): void {
    if (!this.ctx || !this.sfxGain) return;
    const step = Math.min(8, combo) * 45;
    const now = this.ctx.currentTime;
    this.playTone(480 + step, 'triangle', 0.16, 0.15, this.sfxGain, now);
    this.playTone(720 + step * 1.4, 'sine', 0.22, 0.13, this.sfxGain, now + 0.04);
  }

  playLapComplete(isFinalLap: boolean): void {
    if (!this.ctx || !this.sfxGain) return;
    const now = this.ctx.currentTime;
    const seq = isFinalLap ? [523.25, 659.25, 783.99, 1046.5] : [440, 554.37, 659.25];
    seq.forEach((f, idx) => {
      this.playTone(f, 'triangle', 0.22, 0.15, this.sfxGain!, now + idx * 0.065);
    });
  }

  playVictoryFanfare(rank: number): void {
    if (!this.ctx || !this.sfxGain) return;
    const now = this.ctx.currentTime;
    const seq =
      rank <= 3
        ? [523.25, 659.25, 783.99, 1046.5, 1318.51]
        : [392.0, 440.0, 523.25, 587.33];
    seq.forEach((f, idx) => {
      this.playTone(f, 'triangle', 0.36, 0.15, this.sfxGain!, now + idx * 0.085);
      this.playTone(f * 0.5, 'sine', 0.36, 0.08, this.sfxGain!, now + idx * 0.085);
    });
  }

  playUiClick(kind: 'select' | 'tab' | 'start' = 'select'): void {
    if (!this.ctx || !this.sfxGain) return;
    const now = this.ctx.currentTime;
    if (kind === 'start') {
      this.playTone(523.25, 'triangle', 0.14, 0.15, this.sfxGain, now);
      this.playTone(783.99, 'triangle', 0.22, 0.15, this.sfxGain, now + 0.06);
    } else if (kind === 'tab') {
      this.playTone(620, 'sine', 0.06, 0.08, this.sfxGain, now);
    } else {
      this.playTone(780, 'triangle', 0.05, 0.075, this.sfxGain, now);
    }
  }

  playHit(): void {
    if (!this.ctx || !this.sfxGain) return;
    const now = this.ctx.currentTime;
    this.playTone(130, 'sawtooth', 0.25, 0.18, this.sfxGain, now, 380);
  }

  playRampLaunch(): void {
    if (!this.ctx || !this.sfxGain) return;
    const now = this.ctx.currentTime;
    this.playTone(260, 'triangle', 0.28, 0.16, this.sfxGain, now, 880);
    this.playTone(520, 'sine', 0.22, 0.11, this.sfxGain, now + 0.04, 1180);
    this.triggerNoiseHit(now, 0.22, 2200, 0.06);
  }

  playLandingThud(): void {
    if (!this.ctx || !this.sfxGain) return;
    const now = this.ctx.currentTime;
    this.playTone(110, 'triangle', 0.12, 0.16, this.sfxGain, now, 42);
  }

  playWallScrape(): void {
    if (!this.ctx || !this.sfxGain) return;
    const now = this.ctx.currentTime;
    if (now - this.lastWallScrapeAt < 0.16) return;
    this.lastWallScrapeAt = now;
    this.triggerNoiseHit(now, 0.09, 1600, 0.075);
  }
}
