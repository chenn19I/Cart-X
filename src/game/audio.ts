import { DIMENSIONS } from '../data/dimensions';
import type { DimensionId } from './types';

export class ProceduralAudio {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private musicGain: GainNode | null = null;
  private sfxGain: GainNode | null = null;
  private engineOsc: OscillatorNode | null = null;
  private engineGain: GainNode | null = null;

  private musicVolume = 0.5;
  private sfxVolume = 0.65;
  private stepAccum = 0;
  private stepIdx = 0;
  private currentDim: DimensionId = 'base';
  private intensityBlend = 0; // 0 = layer 1 only, 1 = full layer 2
  private tempoMult = 1.0;
  private unlocked = false;

  unlock(): void {
    if (this.unlocked) {
      if (this.ctx && this.ctx.state === 'suspended') {
        void this.ctx.resume();
      }
      return;
    }
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    try {
      this.ctx = new AudioCtx();
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = 0.8;
      this.masterGain.connect(this.ctx.destination);

      this.musicGain = this.ctx.createGain();
      this.musicGain.gain.value = this.musicVolume;
      this.musicGain.connect(this.masterGain);

      this.sfxGain = this.ctx.createGain();
      this.sfxGain.gain.value = this.sfxVolume;
      this.sfxGain.connect(this.masterGain);

      // Soft continuous engine hum
      this.engineOsc = this.ctx.createOscillator();
      this.engineOsc.type = 'triangle';
      this.engineOsc.frequency.value = 65;
      const filter = this.ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = 260;
      this.engineGain = this.ctx.createGain();
      this.engineGain.gain.value = 0;
      this.engineOsc.connect(filter);
      filter.connect(this.engineGain);
      this.engineGain.connect(this.sfxGain);
      this.engineOsc.start();

      this.unlocked = true;
    } catch {
      // Audio unavailable
    }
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

  setEngineState(active: boolean, speedRatio: number, isBoosting: boolean): void {
    if (!this.ctx || !this.engineOsc || !this.engineGain) return;
    const now = this.ctx.currentTime;
    if (!active) {
      this.engineGain.gain.setTargetAtTime(0, now, 0.08);
      return;
    }
    const freq = 58 + speedRatio * 92 + (isBoosting ? 28 : 0);
    const gain = 0.035 + speedRatio * 0.04;
    this.engineOsc.frequency.setTargetAtTime(freq, now, 0.06);
    this.engineGain.gain.setTargetAtTime(gain, now, 0.06);
  }

  setMusicMood(dim: DimensionId, intensity: number, tempoMult: number): void {
    this.currentDim = dim;
    this.intensityBlend = Math.max(0, Math.min(1, intensity));
    this.tempoMult = tempoMult;
  }

  update(dt: number, playingMusic: boolean): { beatPhase: number } {
    const dim = DIMENSIONS[this.currentDim];
    const bpm = dim.bpm * this.tempoMult;
    const eighthSec = 60 / bpm / 2;

    if (!playingMusic || !this.ctx || !this.musicGain || this.musicVolume <= 0.01) {
      this.stepAccum = (this.stepAccum + dt) % (eighthSec * 2);
      return { beatPhase: this.stepAccum / (eighthSec * 2) };
    }

    this.stepAccum += dt;
    if (this.stepAccum >= eighthSec) {
      this.stepAccum -= eighthSec;
      this.triggerMusicStep(dim.scaleHz, eighthSec);
      this.stepIdx = (this.stepIdx + 1) % 16;
    }

    return { beatPhase: this.stepAccum / eighthSec };
  }

  private triggerMusicStep(scale: number[], stepDur: number): void {
    if (!this.ctx || !this.musicGain) return;
    const now = this.ctx.currentTime;

    // Layer 1: Warm bass pulse on 8th beats
    const bassPattern = [0, 0, 2, 0, 3, 2, 1, 4];
    const bassFreq = scale[bassPattern[this.stepIdx % bassPattern.length]] * 0.5;
    this.playTone(bassFreq, 'triangle', stepDur * 0.85, 0.14, this.musicGain, now);

    // Layer 1 Pad chord every 4 steps
    if (this.stepIdx % 4 === 0) {
      this.playTone(scale[0], 'sine', stepDur * 3.4, 0.07, this.musicGain, now);
      this.playTone(scale[2], 'sine', stepDur * 3.4, 0.05, this.musicGain, now);
    }

    // Layer 2 (Crossfaded Intensity): Arp lead + crisp beat click
    if (this.intensityBlend > 0.05) {
      const leadIdx = (this.stepIdx * 3 + 1) % scale.length;
      const leadFreq = scale[leadIdx] * (this.stepIdx % 8 === 7 ? 2 : 1);
      this.playTone(leadFreq, 'sawtooth', stepDur * 0.55, 0.055 * this.intensityBlend, this.musicGain, now, 1100);

      if (this.stepIdx % 2 === 0) {
        this.playTone(95, 'sine', 0.07, 0.13 * this.intensityBlend, this.musicGain, now);
      }
    }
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
    osc.frequency.exponentialRampToValueAtTime(780, now + 0.22);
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
    osc.frequency.exponentialRampToValueAtTime(620, now + 1.3);
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(400, now);
    filter.frequency.exponentialRampToValueAtTime(1800, now + 1.3);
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

  playHit(): void {
    if (!this.ctx || !this.sfxGain) return;
    const now = this.ctx.currentTime;
    this.playTone(130, 'sawtooth', 0.25, 0.18, this.sfxGain, now, 380);
  }

  playCountdown(go: boolean): void {
    if (!this.ctx || !this.sfxGain) return;
    this.playTone(go ? 880 : 440, 'triangle', go ? 0.38 : 0.16, 0.18, this.sfxGain, this.ctx.currentTime);
  }
}
