import type { LensDef, LensId, LensLoadout, LensSlot, LensTier } from '../game/types';

export const LENSES: Record<LensId, LensDef> = {
  // Slot 1: Lensa Laju
  pengisi_cepat: {
    id: 'pengisi_cepat',
    slot: 'laju',
    iconSymbol: '⚡',
  },
  pendaratan_mulus: {
    id: 'pendaratan_mulus',
    slot: 'laju',
    iconSymbol: '🪽',
  },
  jangkauan_fragmen: {
    id: 'jangkauan_fragmen',
    slot: 'laju',
    iconSymbol: '◈',
  },
  start_fragmen: {
    id: 'start_fragmen',
    slot: 'laju',
    iconSymbol: '▲',
  },

  // Slot 2: Lensa Tempur
  pelindung_awal: {
    id: 'pelindung_awal',
    slot: 'tempur',
    iconSymbol: '⬡',
  },
  pemulihan_cepat: {
    id: 'pemulihan_cepat',
    slot: 'tempur',
    iconSymbol: '↻',
  },
  tinju_raksasa: {
    id: 'tinju_raksasa',
    slot: 'tempur',
    iconSymbol: '◆',
  },
  stok_ganda: {
    id: 'stok_ganda',
    slot: 'tempur',
    iconSymbol: '❖',
  },

  // Slot 3: Lensa Spektrum (2-Layer + Voting Boost in v0.3)
  afinitas_glasir: {
    id: 'afinitas_glasir',
    slot: 'spektrum',
    affinityDimension: 'glasir',
    iconSymbol: '❄',
  },
  afinitas_kawah: {
    id: 'afinitas_kawah',
    slot: 'spektrum',
    affinityDimension: 'kawah',
    iconSymbol: '🜂',
  },
  afinitas_lumut: {
    id: 'afinitas_lumut',
    slot: 'spektrum',
    affinityDimension: 'lumut',
    iconSymbol: '✦',
  },
  afinitas_hampa: {
    id: 'afinitas_hampa',
    slot: 'spektrum',
    affinityDimension: 'hampa',
    iconSymbol: '✧',
  },
};

export const LENSES_BY_SLOT: Record<LensSlot, LensDef[]> = {
  laju: Object.values(LENSES).filter((l) => l.slot === 'laju'),
  tempur: Object.values(LENSES).filter((l) => l.slot === 'tempur'),
  spektrum: Object.values(LENSES).filter((l) => l.slot === 'spektrum'),
};

export const LENS_TIER_MULTIPLIER: Record<LensTier, number> = {
  redup: 1.0,
  terang: 1.25,
  berkilau: 1.5,
};

export const LENS_UPGRADE_COST: Record<LensTier, number | null> = {
  redup: 120,
  terang: 280,
  berkilau: null,
};

export function nextLensTier(tier: LensTier): LensTier | null {
  if (tier === 'redup') return 'terang';
  if (tier === 'terang') return 'berkilau';
  return null;
}

export const DEFAULT_LOADOUTS: LensLoadout[] = [
  { laju: 'pengisi_cepat', tempur: 'pelindung_awal', spektrum: 'afinitas_glasir' },
  { laju: 'pendaratan_mulus', tempur: 'pemulihan_cepat', spektrum: 'afinitas_lumut' },
  { laju: 'start_fragmen', tempur: 'tinju_raksasa', spektrum: 'afinitas_kawah' },
  { laju: 'jangkauan_fragmen', tempur: 'pelindung_awal', spektrum: 'afinitas_hampa' },
  { laju: 'pengisi_cepat', tempur: 'stok_ganda', spektrum: 'afinitas_kawah' },
];

export function createInitialLensTiers(): Record<LensId, LensTier> {
  const tiers = {} as Record<LensId, LensTier>;
  for (const key of Object.keys(LENSES) as LensId[]) {
    tiers[key] = 'redup';
  }
  return tiers;
}
