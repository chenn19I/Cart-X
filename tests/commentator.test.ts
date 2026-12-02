import { describe, expect, it, vi } from 'vitest';
import {
  decodePcm16MonoToFloat32,
  ELEVENLABS_VOICES,
  GEMINI_VOICES,
  interpolateScriptLine,
  RaceCommentator,
} from '../src/game/commentator';
import { createDefaultSettings } from '../src/game/storage';

interface MinimalFs {
  existsSync(path: string): boolean;
  readFileSync(path: string, encoding: 'utf8'): string;
  readFileSync(path: string): Uint8Array;
}

interface MinimalPath {
  resolve(...segments: string[]): string;
  join(...segments: string[]): string;
}

const fs = (await import(/* @vite-ignore */ `${'node:'}fs`)) as unknown as MinimalFs;
const path = (await import(/* @vite-ignore */ `${'node:'}path`)) as unknown as MinimalPath;

const AUDIO_DIR = path.resolve('public/assets/audio');
const AUDIO_MANIFEST = path.join(AUDIO_DIR, 'manifest.json');
const AUDIO_LICENSE = path.join(AUDIO_DIR, 'LICENSE.md');

describe('CC0 SFX Audio Pack & Broadcast Race Commentator', () => {
  it('verifies all 36 CC0 SFX files exist on disk with valid OggS or RIFF headers and LICENSE.md', () => {
    expect(fs.existsSync(AUDIO_MANIFEST)).toBe(true);
    expect(fs.existsSync(AUDIO_LICENSE)).toBe(true);

    const licenseText = fs.readFileSync(AUDIO_LICENSE, 'utf8');
    expect(licenseText).toContain('CC0 1.0');

    const manifest = JSON.parse(fs.readFileSync(AUDIO_MANIFEST, 'utf8')) as {
      totalSfx: number;
      sfx: Array<{ id: string; file: string; license: string; sizeBytes: number }>;
    };
    expect(manifest.totalSfx).toBe(manifest.sfx.length);
    expect(manifest.sfx.length).toBeGreaterThanOrEqual(36);

    const ids = new Set(manifest.sfx.map((s) => s.id));
    for (const req of [
      'engine_car',
      'engine_moto',
      'tire_skid',
      'impact_crash',
      'coin_pickup',
      'countdown_tick',
      'countdown_go',
      'boost_burst',
    ]) {
      expect(ids.has(req)).toBe(true);
    }

    const dec = new TextDecoder();
    for (const s of manifest.sfx) {
      expect(s.license).toBe('CC0 1.0');
      const fullPath = path.join(AUDIO_DIR, s.file);
      expect(fs.existsSync(fullPath), `Missing audio SFX: ${s.file}`).toBe(true);
      const bytes = fs.readFileSync(fullPath);
      expect(bytes.length).toBe(s.sizeBytes);
      const head = dec.decode(bytes.subarray(0, 4));
      expect(['OggS', 'RIFF']).toContain(head);
    }
  });

  it('decodes base64 signed 16-bit LE PCM audio from Gemini TTS accurately', () => {
    // 3 samples: 0 (0x0000), +32767 (0xFF 0x7F), -32768 (0x00 0x80)
    const raw = new Uint8Array([0x00, 0x00, 0xff, 0x7f, 0x00, 0x80]);
    const b64 = btoa(String.fromCharCode(...raw));
    const pcm = decodePcm16MonoToFloat32(b64);
    expect(pcm).toHaveLength(3);
    expect(pcm[0]).toBeCloseTo(0, 5);
    expect(pcm[1]).toBeCloseTo(32767 / 32768, 4);
    expect(pcm[2]).toBeCloseTo(-1, 5);
  });

  it('interpolates scripts, enforces cooldowns & priority interrupts, and handles provider fallback cleanly', () => {
    expect(GEMINI_VOICES.length).toBeGreaterThanOrEqual(4);
    expect(ELEVENLABS_VOICES.length).toBeGreaterThanOrEqual(4);

    const line = interpolateScriptLine('{driver} warps into {dimension} on {track} in {machine} (P{rank})!', {
      driver: 'Vespera',
      dimension: 'Crater (Heat)',
      track: 'Prism Valley',
      machine: 'Dawnblade',
      rank: 1,
    });
    expect(line).toBe('Vespera warps into Crater (Heat) on Prism Valley in Dawnblade (P1)!');

    const duckSpy = vi.fn();
    const comm = new RaceCommentator(() => null, duckSpy);
    const settings = createDefaultSettings();
    comm.applySettings(settings);

    // Lower priority overtake triggers cleanly at t=10000
    expect(comm.trigger('overtake', { driver: 'Vespera', rival: 'Bramwell', rank: 2 }, 10000)).toBe(true);
    expect(comm.getState().speaking).toBe(true);
    expect(duckSpy).toHaveBeenCalledWith(true);

    // Another low-priority event within 4.2s global cooldown is gated
    expect(comm.trigger('mini_turbo_lv3', { driver: 'Vespera' }, 11000)).toBe(false);

    // High-priority final_lap (priority 10) interrupts active lower-priority commentary immediately
    expect(comm.trigger('final_lap', { track: 'Prism Valley' }, 11500)).toBe(true);
    expect(comm.getState().eventType).toBe('final_lap');

    // Empty API keys on Gemini / ElevenLabs report fallback status cleanly without throwing
    comm.applySettings({ ...settings, commentatorProvider: 'gemini', geminiApiKey: '' });
    expect(comm.getState().lastStatus).toContain('fallback');

    comm.applySettings({ ...settings, commentatorProvider: 'elevenlabs', elevenLabsApiKey: '' });
    expect(comm.getState().lastStatus).toContain('fallback');

    // Muting stops active playback and blocks subsequent triggers
    comm.applySettings({ ...settings, commentatorEnabled: false });
    expect(comm.getState().speaking).toBe(false);
    expect(comm.trigger('test_voice', {}, 20000)).toBe(false);
  });
});
