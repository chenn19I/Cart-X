import { WHEEL_PARTS, WING_PARTS } from './characters';
import type { VehicleDef, VehicleId, VehicleRig, VehicleStats } from '../game/types';

export const DEFAULT_VEHICLE_ID: VehicleId = 'belati_fajar';

// Every base vehicle strictly sums to 28 stat points (preserving competitive balance)
export const VEHICLES: Record<VehicleId, VehicleDef> = {
  belati_fajar: {
    id: 'belati_fajar',
    archetype: 'lesat',
    stats: { speed: 8, accel: 4, handling: 5, power: 5, boost: 6 },
    abilityId: 'slipstream_surge',
    accentColor: '#E84A5F',
  },
  benteng_surya: {
    id: 'benteng_surya',
    archetype: 'kokoh',
    stats: { speed: 6, accel: 4, handling: 4, power: 9, boost: 5 },
    abilityId: 'juggernaut_ram',
    accentColor: '#F4A259',
  },
  sayap_seruling: {
    id: 'sayap_seruling',
    archetype: 'lincah',
    stats: { speed: 5, accel: 6, handling: 8, power: 4, boost: 5 },
    abilityId: 'zephyr_glide',
    accentColor: '#3DD6F5',
  },
  roket_kilat: {
    id: 'roket_kilat',
    archetype: 'sentak',
    stats: { speed: 5, accel: 9, handling: 5, power: 4, boost: 5 },
    abilityId: 'apex_launch',
    accentColor: '#7CFF6B',
  },
  gema_pulsator: {
    id: 'gema_pulsator',
    archetype: 'dorong',
    stats: { speed: 5, accel: 5, handling: 5, power: 5, boost: 8 },
    abilityId: 'beat_overdrive',
    accentColor: '#E69F00',
  },
  prisma_monolit: {
    id: 'prisma_monolit',
    archetype: 'lincah',
    stats: { speed: 6, accel: 5, handling: 7, power: 4, boost: 6 },
    abilityId: 'seam_resonance',
    accentColor: '#9B6BFF',
  },
  kereta_mentari: {
    id: 'kereta_mentari',
    archetype: 'dorong',
    stats: { speed: 6, accel: 5, handling: 5, power: 5, boost: 7 },
    abilityId: 'solar_flare',
    accentColor: '#FFB703',
  },
  teratai_es: {
    id: 'teratai_es',
    archetype: 'lincah',
    stats: { speed: 5, accel: 6, handling: 9, power: 3, boost: 5 },
    abilityId: 'frost_carve',
    accentColor: '#00E5C4',
  },
  palu_kaldera: {
    id: 'palu_kaldera',
    archetype: 'kokoh',
    stats: { speed: 6, accel: 5, handling: 3, power: 8, boost: 6 },
    abilityId: 'magma_armor',
    accentColor: '#FF5436',
  },
  bintang_orbit: {
    id: 'bintang_orbit',
    archetype: 'lesat',
    stats: { speed: 9, accel: 4, handling: 5, power: 4, boost: 6 },
    abilityId: 'starlight_top',
    accentColor: '#B47CFF',
  },
  cakar_terumbu: {
    id: 'cakar_terumbu',
    archetype: 'sentak',
    stats: { speed: 5, accel: 8, handling: 7, power: 4, boost: 4 },
    abilityId: 'reef_snap',
    accentColor: '#56B4E9',
  },
  kilau_gua: {
    id: 'kilau_gua',
    archetype: 'dorong',
    stats: { speed: 5, accel: 6, handling: 6, power: 4, boost: 7 },
    abilityId: 'crystal_siphon',
    accentColor: '#CC79A7',
  },
  panah_langit: {
    id: 'panah_langit',
    archetype: 'lesat',
    stats: { speed: 8, accel: 5, handling: 6, power: 4, boost: 5 },
    abilityId: 'trick_ascend',
    accentColor: '#F0E442',
  },
  badai_pasir: {
    id: 'badai_pasir',
    archetype: 'kokoh',
    stats: { speed: 6, accel: 6, handling: 5, power: 7, boost: 4 },
    abilityId: 'offroad_nomad',
    accentColor: '#D55E00',
  },
  kuantum_nova: {
    id: 'kuantum_nova',
    archetype: 'sentak',
    stats: { speed: 6, accel: 7, handling: 5, power: 4, boost: 6 },
    abilityId: 'warp_echo',
    accentColor: '#00D2FF',
  },
};

export const VEHICLE_LIST: VehicleDef[] = Object.values(VEHICLES);

export function computeVehicleStats(vehicleId: VehicleId, rig?: VehicleRig): VehicleStats {
  const base = (VEHICLES[vehicleId] ?? VEHICLES[DEFAULT_VEHICLE_ID]).stats;
  const wDelta = rig ? WHEEL_PARTS[rig.wheels]?.delta ?? {} : {};
  const gDelta = rig ? WING_PARTS[rig.wing]?.delta ?? {} : {};
  const clampStat = (v: number) => Math.max(2, Math.min(10, v));
  return {
    speed: clampStat(base.speed + (wDelta.speed ?? 0) + (gDelta.speed ?? 0)),
    accel: clampStat(base.accel + (wDelta.accel ?? 0) + (gDelta.accel ?? 0)),
    handling: clampStat(base.handling + (wDelta.handling ?? 0) + (gDelta.handling ?? 0)),
    power: clampStat(base.power + (wDelta.power ?? 0) + (gDelta.power ?? 0)),
    boost: clampStat(base.boost + (wDelta.boost ?? 0) + (gDelta.boost ?? 0)),
  };
}
