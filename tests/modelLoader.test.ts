import { describe, expect, it, vi } from 'vitest';
import { CHARACTER_LIST, WHEEL_PART_LIST, WING_PART_LIST } from '../src/data/characters';
import { VEHICLE_LIST } from '../src/data/vehicles';
import { ModelAssetLibrary, type ModelManifest } from '../src/game/modelLoader';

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

const MODELS_DIR = path.resolve('public/assets/models');
const THUMBS_DIR = path.resolve('public/assets/thumbnails');
const MANIFEST_PATH = path.join(MODELS_DIR, 'manifest.json');

describe('Modular 3D Model Library & GLB Manifest', () => {
  it('validates manifest schema and full coverage across all 6 asset categories', () => {
    expect(fs.existsSync(MANIFEST_PATH)).toBe(true);
    const manifest = JSON.parse(fs.readFileSync(MANIFEST_PATH, 'utf8')) as ModelManifest;
    expect(manifest.totalModels).toBe(manifest.models.length);
    expect(manifest.models.length).toBeGreaterThanOrEqual(106);

    const byCat = new Map<string, Set<string>>();
    for (const m of manifest.models) {
      if (!byCat.has(m.category)) byCat.set(m.category, new Set());
      byCat.get(m.category)!.add(m.id);
    }

    for (const cat of ['characters', 'karts', 'tires', 'gliders', 'items', 'props']) {
      expect(byCat.has(cat)).toBe(true);
    }

    for (const ch of CHARACTER_LIST) expect(byCat.get('characters')!.has(ch.id)).toBe(true);
    for (const v of VEHICLE_LIST) expect(byCat.get('karts')!.has(v.id)).toBe(true);
    for (const w of WHEEL_PART_LIST) expect(byCat.get('tires')!.has(w)).toBe(true);
    for (const g of WING_PART_LIST) expect(byCat.get('gliders')!.has(g)).toBe(true);

    expect(byCat.get('characters')!.has('kenney_character_cc0')).toBe(true);
    expect(byCat.get('karts')!.has('kenney_motorcycle_cc0')).toBe(true);
    expect(byCat.get('karts')!.has('kenney_truck_red_cc0')).toBe(true);
    expect(byCat.get('items')!.has('item_box')).toBe(true);
    expect(byCat.get('items')!.has('fragmen_ring')).toBe(true);
    expect(byCat.get('props')!.has('garage_cc0')).toBe(true);
    expect(byCat.get('props')!.has('flag_cc0')).toBe(true);
    expect(byCat.get('props')!.has('building_a_cc0')).toBe(true);
    expect(byCat.get('props')!.has('statue_cc0')).toBe(true);
    expect(byCat.get('props')!.has('trophy_cc0')).toBe(true);
    expect(byCat.get('props')!.has('drone_cc0')).toBe(true);
    expect(byCat.get('props')!.has('finish_arch_cc0')).toBe(true);
    expect(byCat.get('characters')!.has('cc0_pilot_ratri')).toBe(true);
    expect(byCat.get('karts')!.has('cc0_kart_dawnblade')).toBe(true);
    expect(byCat.get('karts')!.has('cc0_kart_quantumnova')).toBe(true);
    expect(byCat.get('tires')!.has('cc0_wheel_racing')).toBe(true);
    expect(byCat.get('items')!.has('cc0_item_coin_gold')).toBe(true);
    expect(byCat.get('props')!.has('grandstand_covered_cc0')).toBe(true);
    expect(byCat.get('props')!.has('pits_garage_cc0')).toBe(true);
    expect(byCat.get('props')!.has('racing_billboard_cc0')).toBe(true);
    expect(byCat.get('props')!.has('space_crystal_cc0')).toBe(true);
    expect(byCat.get('props')!.has('space_dish_cc0')).toBe(true);
  });

  it('verifies every GLB file and rendered PNG thumbnail exists on disk with valid binary magic headers and embedded images', () => {
    const manifest = JSON.parse(fs.readFileSync(MANIFEST_PATH, 'utf8')) as ModelManifest;
    const dec = new TextDecoder();
    for (const m of manifest.models) {
      const glbPath = path.join(MODELS_DIR, m.file);
      expect(fs.existsSync(glbPath), `Missing GLB: ${m.file}`).toBe(true);
      const bytes = fs.readFileSync(glbPath);
      expect(bytes.length).toBeGreaterThan(128);
      const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
      expect(view.getUint32(0, true)).toBe(0x46546c67); // 'glTF'
      expect(view.getUint32(4, true)).toBe(2);

      // Parse GLB JSON chunk and assert zero external image URIs
      const jsonLen = view.getUint32(12, true);
      const jsonType = view.getUint32(16, true);
      expect(jsonType).toBe(0x4e4f534a);
      const jsonObj = JSON.parse(dec.decode(bytes.subarray(20, 20 + jsonLen)).trim()) as {
        images?: Array<{ uri?: string; bufferView?: number }>;
      };
      for (const img of jsonObj.images ?? []) {
        expect(img.uri, `External image URI left in ${m.file}`).toBeUndefined();
        expect(typeof img.bufferView).toBe('number');
      }

      if (!(m.category === 'characters' && !m.isAlternateCc0)) {
        const pngPath = path.join(THUMBS_DIR, m.category, `${m.id}.png`);
        expect(fs.existsSync(pngPath), `Missing PNG thumb: ${pngPath}`).toBe(true);
        const png = fs.readFileSync(pngPath);
        expect(Array.from(png.subarray(0, 4))).toEqual([0x89, 0x50, 0x4e, 0x47]);
      }
    }
  });

  it('manages slot overrides, clearCustomOverrides, and subscribers cleanly', () => {
    const lib = new ModelAssetLibrary();
    const spy = vi.fn();
    const unsub = lib.subscribe(spy);

    lib.setSlotOverride('character', 'kenney_character_cc0');
    lib.setSlotOverride('kart', 'kenney_motorcycle_cc0');
    expect(lib.getOverride('character')).toBe('kenney_character_cc0');
    expect(lib.getOverride('kart')).toBe('kenney_motorcycle_cc0');
    expect(lib.getActiveOverrides()).toEqual({
      character: 'kenney_character_cc0',
      kart: 'kenney_motorcycle_cc0',
    });
    expect(spy).toHaveBeenCalledTimes(2);

    lib.setSlotOverride('character', null);
    expect(lib.getOverride('character')).toBeUndefined();
    expect(spy).toHaveBeenCalledTimes(3);

    lib.clearCustomOverrides();
    expect(lib.getActiveOverrides()).toEqual({});
    expect(spy).toHaveBeenCalledTimes(4);

    unsub();
    lib.setSlotOverride('tire', 'aero');
    expect(spy).toHaveBeenCalledTimes(4);
  });
});
