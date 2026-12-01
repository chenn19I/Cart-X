import type {
  CharacterDef,
  CharacterId,
  TrimPaletteId,
  VehicleArchetypeDef,
  VehicleArchetypeId,
  VehicleRig,
  VehicleStats,
  WheelPartId,
  WingPartId,
} from '../game/types';

export const DEFAULT_VEHICLE_RIG: VehicleRig = {
  wheels: 'standard',
  wing: 'delta',
  trim: 'signature',
};

// Strictly zero-sum stat modifiers so every rig preserves the 28-point total
export const WHEEL_PARTS: Record<
  WheelPartId,
  { id: WheelPartId; delta: Partial<VehicleStats> }
> = {
  standard: { id: 'standard', delta: {} },
  aero: { id: 'aero', delta: { speed: 1, handling: -1 } },
  prism_grip: { id: 'prism_grip', delta: { handling: 1, speed: -1 } },
};

export const WING_PARTS: Record<
  WingPartId,
  { id: WingPartId; delta: Partial<VehicleStats> }
> = {
  delta: { id: 'delta', delta: {} },
  twin_fin: { id: 'twin_fin', delta: { boost: 1, power: -1 } },
  crystal_halo: { id: 'crystal_halo', delta: { accel: 1, power: -1 } },
};

export const TRIM_PALETTES: Record<
  TrimPaletteId,
  { id: TrimPaletteId; primary?: string; secondary?: string; visor?: string; swatch: string }
> = {
  signature: { id: 'signature', swatch: '#F4A259' },
  obsidian: { id: 'obsidian', primary: '#3A465E', secondary: '#121722', visor: '#FF6B35', swatch: '#3A465E' },
  solar: { id: 'solar', primary: '#F59E0B', secondary: '#271E16', visor: '#FFF6DA', swatch: '#F59E0B' },
  cyber: { id: 'cyber', primary: '#00D2FF', secondary: '#1B1136', visor: '#FF2E97', swatch: '#00D2FF' },
};

export const WHEEL_PART_LIST: WheelPartId[] = ['standard', 'aero', 'prism_grip'];
export const WING_PART_LIST: WingPartId[] = ['delta', 'twin_fin', 'crystal_halo'];
export const TRIM_PALETTE_LIST: TrimPaletteId[] = ['signature', 'obsidian', 'solar', 'cyber'];

export function computeEffectiveStats(archetypeId: VehicleArchetypeId, rig?: VehicleRig): VehicleStats {
  const base = VEHICLE_ARCHETYPES[archetypeId].stats;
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

export function resolveRigColors(
  charId: CharacterId,
  rig?: VehicleRig,
): { primaryColor: string; secondaryColor: string; visorColor: string } {
  const def = CHARACTERS[charId];
  const trim = rig ? TRIM_PALETTES[rig.trim] : undefined;
  if (!trim || trim.id === 'signature') {
    return {
      primaryColor: def.primaryColor,
      secondaryColor: def.secondaryColor,
      visorColor: def.visorColor,
    };
  }
  return {
    primaryColor: trim.primary ?? def.primaryColor,
    secondaryColor: trim.secondary ?? def.secondaryColor,
    visorColor: trim.visor ?? def.visorColor,
  };
}

// Each archetype strictly sums to 28 stat points (PRD Section 7.5)
export const VEHICLE_ARCHETYPES: Record<VehicleArchetypeId, VehicleArchetypeDef> = {
  lesat: {
    id: 'lesat',
    stats: { speed: 8, accel: 4, handling: 5, power: 6, boost: 5 },
  },
  sentak: {
    id: 'sentak',
    stats: { speed: 5, accel: 8, handling: 6, power: 4, boost: 5 },
  },
  lincah: {
    id: 'lincah',
    stats: { speed: 5, accel: 6, handling: 8, power: 4, boost: 5 },
  },
  kokoh: {
    id: 'kokoh',
    stats: { speed: 6, accel: 4, handling: 4, power: 8, boost: 6 },
  },
  dorong: {
    id: 'dorong',
    stats: { speed: 5, accel: 5, handling: 5, power: 5, boost: 8 },
  },
};

export const CHARACTERS: Record<CharacterId, CharacterDef> = {
  ratri: {
    id: 'ratri',
    archetype: 'lesat',
    defaultVehicle: 'belati_fajar',
    primaryColor: '#E84A5F',
    secondaryColor: '#2A363B',
    visorColor: '#FFF6DA',
    silhouetteKey: 'scarf',
  },
  bayu: {
    id: 'bayu',
    archetype: 'kokoh',
    defaultVehicle: 'benteng_surya',
    primaryColor: '#F4A259',
    secondaryColor: '#364156',
    visorColor: '#56B4E9',
    silhouetteKey: 'helmet',
  },
  kirana: {
    id: 'kirana',
    archetype: 'lincah',
    defaultVehicle: 'sayap_seruling',
    primaryColor: '#3DD6F5',
    secondaryColor: '#1E2A44',
    visorColor: '#F0E442',
    silhouetteKey: 'antenna',
  },
  tala: {
    id: 'tala',
    archetype: 'sentak',
    defaultVehicle: 'roket_kilat',
    primaryColor: '#7CFF6B',
    secondaryColor: '#243B32',
    visorColor: '#FFFFFF',
    silhouetteKey: 'rocket',
  },
  gema: {
    id: 'gema',
    archetype: 'dorong',
    defaultVehicle: 'gema_pulsator',
    primaryColor: '#E69F00',
    secondaryColor: '#25283D',
    visorColor: '#3DD6F5',
    silhouetteKey: 'speaker',
  },
  odo: {
    id: 'odo',
    archetype: 'lincah',
    defaultVehicle: 'prisma_monolit',
    primaryColor: '#9B6BFF',
    secondaryColor: '#1B1A33',
    visorColor: '#FFFFFF',
    silhouetteKey: 'crystal',
  },
  surya: {
    id: 'surya',
    archetype: 'dorong',
    defaultVehicle: 'kereta_mentari',
    primaryColor: '#FFB703',
    secondaryColor: '#2E1E14',
    visorColor: '#FFF3B0',
    silhouetteKey: 'suncrest',
  },
  nirmala: {
    id: 'nirmala',
    archetype: 'lincah',
    defaultVehicle: 'teratai_es',
    primaryColor: '#00E5C4',
    secondaryColor: '#162B34',
    visorColor: '#E0FFFF',
    silhouetteKey: 'halo_crown',
  },
  raka: {
    id: 'raka',
    archetype: 'kokoh',
    defaultVehicle: 'palu_kaldera',
    primaryColor: '#FF5436',
    secondaryColor: '#26181A',
    visorColor: '#FFD166',
    silhouetteKey: 'forge_horns',
  },
  lintang: {
    id: 'lintang',
    archetype: 'lesat',
    defaultVehicle: 'bintang_orbit',
    primaryColor: '#B47CFF',
    secondaryColor: '#151230',
    visorColor: '#3DD6F5',
    silhouetteKey: 'astral_cowl',
  },
};

export const CHARACTER_LIST: CharacterDef[] = Object.values(CHARACTERS);
