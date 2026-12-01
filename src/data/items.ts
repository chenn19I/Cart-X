import type { ItemDef, ItemId } from '../game/types';

export const ITEMS: Record<ItemId, ItemDef> = {
  pelacak: {
    id: 'pelacak',
    isStrong: false,
    okabeColor: '#D55E00',
    symbol: '⌖',
  },
  peluru_pantul: {
    id: 'peluru_pantul',
    isStrong: false,
    okabeColor: '#56B4E9',
    symbol: '◈',
  },
  ranjau: {
    id: 'ranjau',
    isStrong: false,
    okabeColor: '#E69F00',
    symbol: '▲',
  },
  perisai: {
    id: 'perisai',
    isStrong: false,
    okabeColor: '#0072B2',
    symbol: '⬡',
  },
  sprint: {
    id: 'sprint',
    isStrong: false,
    okabeColor: '#F0E442',
    symbol: '»',
  },
  gelombang_kejut: {
    id: 'gelombang_kejut',
    isStrong: true,
    okabeColor: '#CC79A7',
    symbol: '◎',
  },
  kait_tarik: {
    id: 'kait_tarik',
    isStrong: true,
    okabeColor: '#009E73',
    symbol: '➹',
  },
  jangkar_gravitasi: {
    id: 'jangkar_gravitasi',
    isStrong: false,
    okabeColor: '#9B6BFF',
    symbol: '✦',
  },
  cermin_prisma: {
    id: 'cermin_prisma',
    isStrong: false,
    okabeColor: '#56B4E9',
    symbol: '◇',
  },
  magnet_fragmen: {
    id: 'magnet_fragmen',
    isStrong: false,
    okabeColor: '#F0E442',
    symbol: '⊕',
  },
  kabut_spektrum: {
    id: 'kabut_spektrum',
    isStrong: false,
    okabeColor: '#CC79A7',
    symbol: '▒',
  },
  petir_dimensi: {
    id: 'petir_dimensi',
    isStrong: true,
    okabeColor: '#E69F00',
    symbol: '⚡',
  },
};

export const ITEM_LIST: ItemId[] = Object.keys(ITEMS) as ItemId[];
