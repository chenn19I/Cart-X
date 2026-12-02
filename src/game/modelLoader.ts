import * as THREE from 'three';
import { DRACOLoader } from 'three/addons/loaders/DRACOLoader.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import * as SkeletonUtils from 'three/addons/utils/SkeletonUtils.js';

export type ModelCategory = 'characters' | 'karts' | 'tires' | 'gliders' | 'items' | 'props';
export type CustomModelSlot = 'character' | 'kart' | 'tire' | 'glider';

export interface ModelAssetEntry {
  id: string;
  name: string;
  category: ModelCategory;
  file: string;
  source: string;
  license: string;
  sizeBytes: number;
  scale: number;
  offset: [number, number, number];
  rotationY: number;
  animated: boolean;
  isAlternateCc0?: boolean;
  isLocal?: boolean;
}

export interface ModelManifest {
  version: string;
  generatedAt: string;
  totalModels: number;
  models: ModelAssetEntry[];
}

export interface LoadedGlbTemplate {
  entry: ModelAssetEntry;
  scene: THREE.Group;
  animations: THREE.AnimationClip[];
  bounds: THREE.Box3;
  hasSkinning: boolean;
}

export interface CloneOptions {
  enableAnimation?: boolean;
  clipIndex?: number;
  preferredClipNames?: string[];
}

export interface ClonedGlbInstance {
  root: THREE.Group;
  mixer?: THREE.AnimationMixer;
  template: LoadedGlbTemplate;
}

const SLOT_TARGET_EXTENTS: Record<CustomModelSlot, number> = {
  character: 1.12,
  kart: 3.15,
  tire: 0.78,
  glider: 2.85,
};

const SLOT_TO_CATEGORY: Record<CustomModelSlot, ModelCategory> = {
  character: 'characters',
  kart: 'karts',
  tire: 'tires',
  glider: 'gliders',
};

function resolveBaseUrl(): string {
  const raw = (import.meta as unknown as { env?: { BASE_URL?: string } }).env?.BASE_URL ?? './';
  return raw.endsWith('/') ? raw : `${raw}/`;
}

function keyFor(category: ModelCategory, id: string): string {
  return `${category}:${id}`;
}

/**
 * Normalizes materials on loaded GLB scenes so CC0 models avoid glossy jelly sheen,
 * receive/cast shadows cleanly, and use crisp anisotropic filtering on colormaps.
 */
function harmonizeLoadedScene(root: THREE.Group): boolean {
  let hasSkinning = false;
  root.traverse((child) => {
    const asSkinned = child as THREE.SkinnedMesh;
    if (asSkinned.isSkinnedMesh || asSkinned.skeleton) {
      hasSkinning = true;
    }
    const mesh = child as THREE.Mesh;
    if (!mesh.isMesh) return;
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
    for (const m of mats) {
      if (!m) continue;
      const std = m as THREE.MeshStandardMaterial;
      if (std.isMeshStandardMaterial) {
        const isClearcoat = (std as THREE.MeshPhysicalMaterial).clearcoat > 0.05;
        std.envMapIntensity = std.map ? 0.85 : 0.72;
        if (!isClearcoat && std.metalness < 0.45 && std.roughness < 0.40) {
          std.roughness = 0.40;
        }
        if (std.map) {
          std.map.colorSpace = THREE.SRGBColorSpace;
          std.map.anisotropy = 4;
        }
      }
    }
  });
  return hasSkinning;
}

function tagSharedAsset(root: THREE.Object3D): void {
  root.traverse((child) => {
    child.userData.sharedTemplateAsset = true;
  });
}

/**
 * Safely disposes Three.js object hierarchies while strictly sparing GPU geometries/materials/textures
 * owned by cached GLB templates in `ModelAssetLibrary`.
 */
export function safeDisposeObject(obj: THREE.Object3D): void {
  obj.traverse((child) => {
    if (child.userData?.sharedTemplateAsset) return;
    const mesh = child as THREE.Mesh;
    if (mesh.geometry && typeof mesh.geometry.dispose === 'function') {
      mesh.geometry.dispose();
    }
    const mat = mesh.material;
    if (mat) {
      const list = Array.isArray(mat) ? mat : [mat];
      for (const m of list) {
        if (m && typeof m.dispose === 'function') {
          m.dispose();
        }
      }
    }
  });
}

export class ModelAssetLibrary {
  private manifest: ModelManifest | null = null;
  private entriesByKey = new Map<string, ModelAssetEntry>();
  private templates = new Map<string, LoadedGlbTemplate>();
  private inFlight = new Map<string, Promise<LoadedGlbTemplate | null>>();
  private overrides: Partial<Record<CustomModelSlot, string>> = {};
  private localBlobUrls = new Map<CustomModelSlot, string>();
  private listeners = new Set<() => void>();
  private initPromise: Promise<ModelManifest | null> | null = null;
  private loader: GLTFLoader | null = null;

  constructor() {
    THREE.Cache.enabled = true;
  }

  private getLoader(): GLTFLoader {
    if (!this.loader) {
      const draco = new DRACOLoader();
      this.loader = new GLTFLoader().setDRACOLoader(draco);
    }
    return this.loader;
  }

  subscribe(cb: () => void): () => void {
    this.listeners.add(cb);
    return () => {
      this.listeners.delete(cb);
    };
  }

  private notify(): void {
    for (const cb of this.listeners) {
      try {
        cb();
      } catch (err) {
        console.warn('ModelAssetLibrary subscriber error', err);
      }
    }
  }

  async init(): Promise<ModelManifest | null> {
    if (this.manifest) return this.manifest;
    if (this.initPromise) return this.initPromise;

    this.initPromise = (async () => {
      if (typeof window === 'undefined' || typeof fetch !== 'function') {
        return null;
      }
      try {
        const url = `${resolveBaseUrl()}assets/models/manifest.json`;
        const res = await fetch(url);
        if (!res.ok) return null;
        const data = (await res.json()) as ModelManifest;
        this.manifest = data;
        this.entriesByKey.clear();
        for (const item of data.models) {
          this.entriesByKey.set(keyFor(item.category, item.id), item);
        }
        this.notify();
        return data;
      } catch {
        return null;
      }
    })();

    return this.initPromise;
  }

  getManifest(): ModelManifest | null {
    return this.manifest;
  }

  getEntries(category?: ModelCategory): ModelAssetEntry[] {
    const all = Array.from(this.entriesByKey.values());
    if (!category) return all;
    return all.filter((e) => e.category === category);
  }

  getEntry(category: ModelCategory, id: string): ModelAssetEntry | undefined {
    return this.entriesByKey.get(keyFor(category, id));
  }

  isModelLoaded(category: ModelCategory, id: string): boolean {
    return this.templates.has(keyFor(category, id));
  }

  getOverride(slot: CustomModelSlot): string | undefined {
    return this.overrides[slot];
  }

  getActiveOverrides(): Partial<Record<CustomModelSlot, string>> {
    return { ...this.overrides };
  }

  setSlotOverride(slot: CustomModelSlot, modelId: string | null): void {
    if (!modelId) {
      delete this.overrides[slot];
    } else {
      this.overrides[slot] = modelId;
      const cat = SLOT_TO_CATEGORY[slot];
      if (!this.templates.has(keyFor(cat, modelId))) {
        void this.loadModel(cat, modelId);
      }
    }
    this.notify();
  }

  clearCustomOverrides(): void {
    this.overrides = {};
    for (const [, url] of this.localBlobUrls) {
      if (typeof URL !== 'undefined' && URL.revokeObjectURL) {
        URL.revokeObjectURL(url);
      }
    }
    this.localBlobUrls.clear();
    this.notify();
  }

  async preloadCore(): Promise<void> {
    await this.init();
    const priorityWave: [ModelCategory, string][] = [
      ['characters', 'cc0_pilot_ratri'],
      ['karts', 'cc0_kart_dawnblade'],
      ['items', 'item_box'],
      ['items', 'fragmen_ring'],
      ['items', 'cc0_item_coin_gold'],
      ['items', 'pelacak'],
      ['items', 'peluru_pantul'],
      ['items', 'ranjau'],
      ['items', 'jangkar_gravitasi'],
      ['props', 'grandstand_covered_cc0'],
      ['props', 'pits_garage_cc0'],
      ['props', 'racing_billboard_cc0'],
      ['props', 'overhead_lights_cc0'],
      ['props', 'flag_checkers_cc0'],
      ['props', 'garage_cc0'],
      ['props', 'trophy_cc0'],
      ['props', 'tents_cc0'],
      ['props', 'flag_cc0'],
      ['props', 'banner_cc0'],
      ['props', 'trees_cc0'],
      ['props', 'finish_arch_cc0'],
    ];
    await Promise.allSettled(priorityWave.map(([cat, id]) => this.loadModel(cat, id)));

    const districtWave: [ModelCategory, string][] = [
      ['props', 'grandstand_cc0'],
      ['props', 'banner_tower_red_cc0'],
      ['props', 'banner_tower_green_cc0'],
      ['props', 'space_crystal_cc0'],
      ['props', 'space_dish_cc0'],
      ['props', 'trees_tall_cc0'],
      ['props', 'forest_cc0'],
      ['props', 'arena_tree_cc0'],
      ['props', 'fountain_cc0'],
      ['props', 'cloud_cc0'],
      ['props', 'building_a_cc0'],
      ['props', 'building_b_cc0'],
      ['props', 'building_c_cc0'],
      ['props', 'building_d_cc0'],
      ['props', 'lightposts_cc0'],
      ['props', 'column_cc0'],
      ['props', 'statue_cc0'],
      ['props', 'wall_gate_cc0'],
      ['props', 'drone_cc0'],
    ];
    void Promise.allSettled(districtWave.map(([cat, id]) => this.loadModel(cat, id)));
  }

  async loadModel(category: ModelCategory, id: string): Promise<LoadedGlbTemplate | null> {
    const key = keyFor(category, id);
    const cached = this.templates.get(key);
    if (cached) return cached;

    const existing = this.inFlight.get(key);
    if (existing) return existing;

    if (typeof window === 'undefined') return null;

    const promise = (async () => {
      await this.init();
      const entry = this.entriesByKey.get(key);
      if (!entry) return null;

      try {
        const url = `${resolveBaseUrl()}assets/models/${entry.file}`;
        const gltf = await this.getLoader().loadAsync(url);
        const scene = gltf.scene;
        const hasSkinning = harmonizeLoadedScene(scene);
        scene.updateMatrixWorld(true);
        const bounds = new THREE.Box3().setFromObject(scene);
        const template: LoadedGlbTemplate = {
          entry,
          scene,
          animations: gltf.animations ?? [],
          bounds,
          hasSkinning,
        };
        this.templates.set(key, template);
        this.notify();
        return template;
      } catch (err) {
        console.warn(`Failed loading GLB ${category}/${id}:`, err);
        return null;
      } finally {
        this.inFlight.delete(key);
      }
    })();

    this.inFlight.set(key, promise);
    return promise;
  }

  cloneModel(category: ModelCategory, id: string, opts: CloneOptions = {}): ClonedGlbInstance | null {
    const key = keyFor(category, id);
    const template = this.templates.get(key);
    if (!template) {
      if (!this.inFlight.has(key) && typeof window !== 'undefined') {
        void this.loadModel(category, id);
      }
      return null;
    }

    const clonedObj = (template.hasSkinning ? SkeletonUtils.clone(template.scene) : template.scene.clone(true)) as THREE.Group;
    const { entry } = template;
    clonedObj.scale.setScalar(entry.scale);
    clonedObj.rotation.y = entry.rotationY;
    clonedObj.position.set(entry.offset[0], entry.offset[1], entry.offset[2]);

    const wrapper = new THREE.Group();
    wrapper.name = `glb_${category}_${id}`;
    wrapper.add(clonedObj);
    tagSharedAsset(wrapper);

    let mixer: THREE.AnimationMixer | undefined;
    const shouldAnimate = opts.enableAnimation ?? entry.animated;
    if (shouldAnimate && template.animations.length > 0) {
      mixer = new THREE.AnimationMixer(clonedObj);
      let clip: THREE.AnimationClip | undefined;
      if (opts.preferredClipNames?.length) {
        for (const wanted of opts.preferredClipNames) {
          const low = wanted.toLowerCase();
          clip = template.animations.find((a) => a.name.toLowerCase() === low);
          if (clip) break;
        }
      }
      if (!clip) {
        const clipIdx = Math.min(template.animations.length - 1, opts.clipIndex ?? (template.animations.length > 1 ? 1 : 0));
        clip = template.animations[clipIdx];
      }
      if (clip) {
        mixer.clipAction(clip).play();
      }
    }

    return { root: wrapper, mixer, template };
  }

  async registerLocalGlbFile(slot: CustomModelSlot, file: File): Promise<{ id: string; name: string }> {
    const category = SLOT_TO_CATEGORY[slot];
    const customId = `local_${slot}`;
    const key = keyFor(category, customId);

    const prevUrl = this.localBlobUrls.get(slot);
    if (prevUrl && typeof URL !== 'undefined' && URL.revokeObjectURL) {
      URL.revokeObjectURL(prevUrl);
    }

    const url = URL.createObjectURL(file);
    this.localBlobUrls.set(slot, url);

    try {
      const gltf = await this.getLoader().loadAsync(url);
      const scene = gltf.scene;
      const hasSkinning = harmonizeLoadedScene(scene);
      scene.updateMatrixWorld(true);
      const bounds = new THREE.Box3().setFromObject(scene);
      const size = bounds.getSize(new THREE.Vector3());
      const center = bounds.getCenter(new THREE.Vector3());
      const maxDim = Math.max(size.x, size.y, size.z, 0.001);
      const scale = SLOT_TARGET_EXTENTS[slot] / maxDim;

      const offsetY = slot === 'tire' || slot === 'glider' ? -center.y * scale : -bounds.min.y * scale;
      const cleanName = file.name.replace(/\.(glb|gltf)$/i, '');

      const entry: ModelAssetEntry = {
        id: customId,
        name: `${cleanName} (Local)`,
        category,
        file: file.name,
        source: 'Local User Upload',
        license: 'Local',
        sizeBytes: file.size,
        scale,
        offset: [-center.x * scale, offsetY, -center.z * scale],
        rotationY: 0,
        animated: (gltf.animations?.length ?? 0) > 0,
        isLocal: true,
      };

      const template: LoadedGlbTemplate = {
        entry,
        scene,
        animations: gltf.animations ?? [],
        bounds,
        hasSkinning,
      };

      this.entriesByKey.set(key, entry);
      this.templates.set(key, template);
      this.overrides[slot] = customId;
      this.notify();

      return { id: customId, name: entry.name };
    } catch (err) {
      URL.revokeObjectURL(url);
      this.localBlobUrls.delete(slot);
      throw err;
    }
  }
}

export const modelLibrary = new ModelAssetLibrary();
