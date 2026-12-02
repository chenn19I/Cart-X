/// <reference types="vite/client" />
import type { ModelCategory } from '../game/modelLoader';
import type { CharacterId, TrackId, VehicleId, WheelPartId, WingPartId } from '../game/types';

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

export const VEHICLE_THUMB_ASSETS: Record<VehicleId, string> = {
  belati_fajar: `${BASE}assets/thumbnails/karts/cc0_kart_dawnblade.png`,
  benteng_surya: `${BASE}assets/thumbnails/karts/cc0_kart_bastion.png`,
  sayap_seruling: `${BASE}assets/thumbnails/karts/cc0_kart_flutewing.png`,
  roket_kilat: `${BASE}assets/thumbnails/karts/cc0_kart_flashrocket.png`,
  gema_pulsator: `${BASE}assets/thumbnails/karts/cc0_kart_pulsator.png`,
  prisma_monolit: `${BASE}assets/thumbnails/karts/cc0_kart_monolith.png`,
  kereta_mentari: `${BASE}assets/thumbnails/karts/cc0_kart_chariot.png`,
  teratai_es: `${BASE}assets/thumbnails/karts/cc0_kart_frostlotus.png`,
  palu_kaldera: `${BASE}assets/thumbnails/karts/cc0_kart_caldera.png`,
  bintang_orbit: `${BASE}assets/thumbnails/karts/cc0_kart_starorbit.png`,
  cakar_terumbu: `${BASE}assets/thumbnails/karts/cc0_kart_reeftalon.png`,
  kilau_gua: `${BASE}assets/thumbnails/karts/cc0_kart_caverngleam.png`,
  panah_langit: `${BASE}assets/thumbnails/karts/cc0_kart_skyarrow.png`,
  badai_pasir: `${BASE}assets/thumbnails/karts/cc0_kart_sandstorm.png`,
  kuantum_nova: `${BASE}assets/thumbnails/karts/cc0_kart_quantumnova.png`,
};

export const WHEEL_THUMB_ASSETS: Record<WheelPartId, string> = {
  standard: `${BASE}assets/thumbnails/tires/cc0_wheel_racing.png`,
  aero: `${BASE}assets/thumbnails/tires/cc0_wheel_dark.png`,
  prism_grip: `${BASE}assets/thumbnails/tires/cc0_wheel_truck.png`,
};

export const WING_THUMB_ASSETS: Record<WingPartId, string> = {
  delta: `${BASE}assets/thumbnails/gliders/delta.png`,
  twin_fin: `${BASE}assets/thumbnails/gliders/twin_fin.png`,
  crystal_halo: `${BASE}assets/thumbnails/gliders/crystal_halo.png`,
};

export function getModelThumbUrl(category: ModelCategory, id: string): string {
  if (category === 'characters' && id in RACER_PORTRAIT_ASSETS) {
    return RACER_PORTRAIT_ASSETS[id as CharacterId];
  }
  return `${BASE}assets/thumbnails/${category}/${id}.png`;
}

export const UI_ASSETS = {
  heroKeyArt: `${BASE}assets/ui/hero_keyart.png`,
  travelRingFlare: `${BASE}assets/ui/travel_ring_flare.png`,
} as const;
