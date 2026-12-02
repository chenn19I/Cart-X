import { DEFAULT_VEHICLE_RIG } from '../data/characters';
import { createInitialLensTiers, DEFAULT_LOADOUTS, LENS_UPGRADE_COST, nextLensTier } from '../data/lenses';
import { DEFAULT_VEHICLE_ID } from '../data/vehicles';
import type { AccessibilitySettings, GhostSample, LensId, LensLoadout, PlayerProgress, VehicleRig } from './types';

const STORAGE_KEY = 'warpdrift_v12_progress';
const LEGACY_KEYS = [
  'warpdrift_v09_progress',
  'warpdrift_v06_progress',
  'warpdrift_v05_progress',
  'warpdrift_v04_progress',
  'warpdrift_v03_progress',
];

export function createDefaultSettings(): AccessibilitySettings {
  return {
    language: 'en',
    colorblindMode: false,
    highContrast: false,
    reducedMotion: false,
    qualityPreset: 'medium',
    hudScale: 1.0,
    autoGas: false,
    steerAssist: false,
    musicVolume: 0.5,
    sfxVolume: 0.65,
    commentatorEnabled: true,
    commentatorProvider: 'browser',
    commentatorVolume: 0.85,
    commentatorVoice: 'Kore',
    geminiApiKey: '',
    elevenLabsApiKey: '',
    elevenLabsVoiceId: 'JBFqnCBsd6RMkjVDRZzb',
  };
}

export function createDefaultProgress(): PlayerProgress {
  return {
    lumen: 260,
    lensTiers: createInitialLensTiers(),
    loadouts: DEFAULT_LOADOUTS.map((l) => ({ ...l })),
    activeLoadoutIndex: 0,
    rig: { ...DEFAULT_VEHICLE_RIG },
    vehicleId: DEFAULT_VEHICLE_ID,
    bestLaps: {},
    ghosts: {},
    settings: createDefaultSettings(),
  };
}

export function loadProgress(): PlayerProgress {
  const def = createDefaultProgress();
  try {
    let raw = window.localStorage.getItem(STORAGE_KEY);
    let migratedFromLegacy = false;
    if (!raw) {
      for (const lk of LEGACY_KEYS) {
        raw = window.localStorage.getItem(lk);
        if (raw) {
          migratedFromLegacy = true;
          break;
        }
      }
    }
    if (!raw) return def;
    const parsed = JSON.parse(raw) as Partial<PlayerProgress>;
    const rigRaw = parsed.rig as Partial<VehicleRig> | undefined;
    return {
      lumen: typeof parsed.lumen === 'number' ? parsed.lumen : def.lumen,
      lensTiers: { ...def.lensTiers, ...(parsed.lensTiers ?? {}) },
      loadouts:
        Array.isArray(parsed.loadouts) && parsed.loadouts.length === 5
          ? (parsed.loadouts as LensLoadout[])
          : def.loadouts,
      activeLoadoutIndex:
        typeof parsed.activeLoadoutIndex === 'number'
          ? Math.max(0, Math.min(4, parsed.activeLoadoutIndex))
          : 0,
      rig: {
        wheels: rigRaw?.wheels ?? def.rig.wheels,
        wing: rigRaw?.wing ?? def.rig.wing,
        trim: rigRaw?.trim ?? def.rig.trim,
      },
      vehicleId: parsed.vehicleId ?? def.vehicleId,
      bestLaps: { ...(parsed.bestLaps ?? {}) },
      ghosts: { ...(parsed.ghosts ?? {}) },
      settings: {
        ...def.settings,
        ...(parsed.settings ?? {}),
        ...(migratedFromLegacy ? { steerAssist: false } : {}),
        language: 'en',
      },
    };
  } catch {
    return def;
  }
}

export function saveProgress(progress: PlayerProgress): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(progress));
  } catch {
    // Ignore storage quota errors gracefully
  }
}

export function tryUpgradeLens(progress: PlayerProgress, lensId: LensId): boolean {
  const current = progress.lensTiers[lensId];
  const cost = LENS_UPGRADE_COST[current];
  const next = nextLensTier(current);
  if (cost === null || next === null) return false;
  if (progress.lumen < cost) return false;
  progress.lumen -= cost;
  progress.lensTiers[lensId] = next;
  saveProgress(progress);
  return true;
}

export function recordLapAndGhost(
  progress: PlayerProgress,
  key: string,
  lapTimeSec: number,
  ghost: GhostSample[],
): boolean {
  const ms = Math.round(lapTimeSec * 1000);
  const prev = progress.bestLaps[key];
  const isNewRecord = !prev || ms < prev;
  if (isNewRecord) {
    progress.bestLaps[key] = ms;
    if (ghost.length > 0) {
      progress.ghosts[key] = ghost.slice(0, 3600);
    }
    saveProgress(progress);
  }
  return isNewRecord;
}
