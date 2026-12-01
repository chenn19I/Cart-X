/// <reference types="vite/client" />
import type { CharacterId, TrackId } from '../game/types';

const rawBase = import.meta.env?.BASE_URL ?? './';
const BASE = rawBase.endsWith('/') ? rawBase : `${rawBase}/`;

export const WORLD_ART_ASSETS: Record<TrackId, string> = {
  lembah_prisma: `${BASE}assets/worlds/lembah_prisma.png`,
  kaldera_cermin: `${BASE}assets/worlds/kaldera_cermin.png`,
  menara_spektrum: `${BASE}assets/worlds/menara_spektrum.png`,
  gua_kristal: `${BASE}assets/worlds/gua_kristal.png`,
  terumbu_cahaya: `${BASE}assets/worlds/terumbu_cahaya.png`,
  observatorium_bintang: `${BASE}assets/worlds/observatorium_bintang.png`,
};

export const RACER_PORTRAIT_ASSETS: Record<CharacterId, string> = {
  ratri: `${BASE}assets/racers/ratri.png`,
  bayu: `${BASE}assets/racers/bayu.png`,
  kirana: `${BASE}assets/racers/kirana.png`,
  tala: `${BASE}assets/racers/tala.png`,
  gema: `${BASE}assets/racers/gema.png`,
  odo: `${BASE}assets/racers/odo.png`,
  surya: `${BASE}assets/racers/surya.png`,
  nirmala: `${BASE}assets/racers/nirmala.png`,
  raka: `${BASE}assets/racers/raka.png`,
  lintang: `${BASE}assets/racers/lintang.png`,
};

export const UI_ASSETS = {
  heroKeyArt: `${BASE}assets/ui/hero_keyart.png`,
  travelRingFlare: `${BASE}assets/ui/travel_ring_flare.png`,
} as const;
