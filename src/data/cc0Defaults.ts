import type { CharacterId, VehicleId, WheelPartId } from '../game/types';

export interface Cc0KartMountSpec {
  modelId: string;
  driverPos: [number, number, number];
  driverScale: number;
  hideDriver?: boolean;
}

export const DEFAULT_CC0_CHARACTER_MODELS: Record<CharacterId, string> = {
  ratri: 'cc0_pilot_ratri',
  bayu: 'cc0_pilot_bayu',
  kirana: 'cc0_pilot_kirana',
  tala: 'cc0_pilot_tala',
  gema: 'cc0_pilot_gema',
  odo: 'cc0_pilot_odo',
  surya: 'cc0_pilot_surya',
  nirmala: 'cc0_pilot_nirmala',
  raka: 'cc0_pilot_raka',
  lintang: 'cc0_pilot_lintang',
};

export const DEFAULT_CC0_KART_MODELS: Record<VehicleId, Cc0KartMountSpec> = {
  belati_fajar: { modelId: 'cc0_kart_dawnblade', driverPos: [0, 0.34, 0.16], driverScale: 0.92 },
  benteng_surya: { modelId: 'cc0_kart_bastion', driverPos: [0, 0.95, 0.0], driverScale: 0.85, hideDriver: true },
  sayap_seruling: { modelId: 'cc0_kart_flutewing', driverPos: [0, 0.42, 0.08], driverScale: 0.96 },
  roket_kilat: { modelId: 'cc0_kart_flashrocket', driverPos: [0, 0.46, 0.22], driverScale: 0.92 },
  gema_pulsator: { modelId: 'cc0_kart_pulsator', driverPos: [0, 0.38, 0.14], driverScale: 0.92 },
  prisma_monolit: { modelId: 'cc0_kart_monolith', driverPos: [0, 0.42, 0.08], driverScale: 0.96 },
  kereta_mentari: { modelId: 'cc0_kart_chariot', driverPos: [0, 0.42, 0.12], driverScale: 0.94 },
  teratai_es: { modelId: 'cc0_kart_frostlotus', driverPos: [0, 0.42, 0.08], driverScale: 0.96 },
  palu_kaldera: { modelId: 'cc0_kart_caldera', driverPos: [0, 0.34, 0.14], driverScale: 0.90 },
  bintang_orbit: { modelId: 'cc0_kart_starorbit', driverPos: [0, 0.44, 0.12], driverScale: 0.92 },
  cakar_terumbu: { modelId: 'cc0_kart_reeftalon', driverPos: [0, 0.42, 0.08], driverScale: 0.96 },
  kilau_gua: { modelId: 'cc0_kart_caverngleam', driverPos: [0, 0.42, 0.08], driverScale: 0.96 },
  panah_langit: { modelId: 'cc0_kart_skyarrow', driverPos: [0, 0.62, 0.05], driverScale: 0.90, hideDriver: true },
  badai_pasir: { modelId: 'cc0_kart_sandstorm', driverPos: [0, 0.36, 0.16], driverScale: 0.92 },
  kuantum_nova: { modelId: 'cc0_kart_quantumnova', driverPos: [0, 0.48, 0.12], driverScale: 0.90, hideDriver: true },
};

export const DEFAULT_CC0_TIRE_MODELS: Record<WheelPartId, string> = {
  standard: 'cc0_wheel_racing',
  aero: 'cc0_wheel_dark',
  prism_grip: 'cc0_wheel_truck',
};
