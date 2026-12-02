import fs from 'node:fs';
import path from 'node:path';
import * as THREE from 'three';

const RAW_BASE = 'https://raw.githubusercontent.com/shorepine/kenney/main/';
const MODELS_DIR = path.resolve('public/assets/models');
const META_OUT = path.resolve('scripts/cc0-fleet-meta.json');

const KIT_TEXTURES = {
  car: '3d/car/Textures/colormap.png',
  toy: '3d/toy-car/Textures/colormap.png',
  mini: '3d/mini-characters/Textures/colormap.png',
};

const FLEET_SPECS = [
  // 10 Animated CC0 Pilots (Kenney Mini Characters 1)
  { id: 'cc0_pilot_ratri', name: 'Vespera Pilot (CC0)', category: 'characters', kit: 'mini', src: '3d/mini-characters/character-female-f.glb', source: 'Kenney Mini Characters 1', targetHeight: 1.08, rotationY: Math.PI, animated: true, isAlternateCc0: true },
  { id: 'cc0_pilot_bayu', name: 'Bramwell Pilot (CC0)', category: 'characters', kit: 'mini', src: '3d/mini-characters/character-male-a.glb', source: 'Kenney Mini Characters 1', targetHeight: 1.08, rotationY: Math.PI, animated: true, isAlternateCc0: true },
  { id: 'cc0_pilot_kirana', name: 'Elowen Pilot (CC0)', category: 'characters', kit: 'mini', src: '3d/mini-characters/character-female-b.glb', source: 'Kenney Mini Characters 1', targetHeight: 1.08, rotationY: Math.PI, animated: true, isAlternateCc0: true },
  { id: 'cc0_pilot_tala', name: 'Kestrel Pilot (CC0)', category: 'characters', kit: 'mini', src: '3d/mini-characters/character-female-c.glb', source: 'Kenney Mini Characters 1', targetHeight: 1.08, rotationY: Math.PI, animated: true, isAlternateCc0: true },
  { id: 'cc0_pilot_gema', name: 'Cadence Pilot (CC0)', category: 'characters', kit: 'mini', src: '3d/mini-characters/character-male-b.glb', source: 'Kenney Mini Characters 1', targetHeight: 1.08, rotationY: Math.PI, animated: true, isAlternateCc0: true },
  { id: 'cc0_pilot_odo', name: 'Orpheus Pilot (CC0)', category: 'characters', kit: 'mini', src: '3d/mini-characters/character-male-c.glb', source: 'Kenney Mini Characters 1', targetHeight: 1.08, rotationY: Math.PI, animated: true, isAlternateCc0: true },
  { id: 'cc0_pilot_surya', name: 'Helios Pilot (CC0)', category: 'characters', kit: 'mini', src: '3d/mini-characters/character-male-d.glb', source: 'Kenney Mini Characters 1', targetHeight: 1.08, rotationY: Math.PI, animated: true, isAlternateCc0: true },
  { id: 'cc0_pilot_nirmala', name: 'Seraphina Pilot (CC0)', category: 'characters', kit: 'mini', src: '3d/mini-characters/character-female-d.glb', source: 'Kenney Mini Characters 1', targetHeight: 1.08, rotationY: Math.PI, animated: true, isAlternateCc0: true },
  { id: 'cc0_pilot_raka', name: 'Garrick Pilot (CC0)', category: 'characters', kit: 'mini', src: '3d/mini-characters/character-male-e.glb', source: 'Kenney Mini Characters 1', targetHeight: 1.08, rotationY: Math.PI, animated: true, isAlternateCc0: true },
  { id: 'cc0_pilot_lintang', name: 'Lyra Pilot (CC0)', category: 'characters', kit: 'mini', src: '3d/mini-characters/character-female-e.glb', source: 'Kenney Mini Characters 1', targetHeight: 1.08, rotationY: Math.PI, animated: true, isAlternateCc0: true },

  // 15 CC0 Racing Vehicles (Kenney Car Kit, Toy Car Kit, Racing Kit, Space Kit)
  { id: 'cc0_kart_dawnblade', name: 'Dawnblade GP (CC0)', category: 'karts', kit: 'car', src: '3d/car/race.glb', source: 'Kenney Car Kit', targetLength: 2.62, rotationY: Math.PI, isAlternateCc0: true },
  { id: 'cc0_kart_bastion', name: 'Bastion Crusher (CC0)', category: 'karts', kit: 'toy', src: '3d/toy-car/vehicle-monster-truck.glb', source: 'Kenney Toy Car Kit', targetLength: 2.52, rotationY: 0, isAlternateCc0: true },
  { id: 'cc0_kart_flutewing', name: 'Flutewing Kart (CC0)', category: 'karts', kit: 'car', src: '3d/car/kart-oobi.glb', source: 'Kenney Car Kit', targetLength: 2.28, rotationY: Math.PI, isAlternateCc0: true },
  { id: 'cc0_kart_flashrocket', name: 'Flashrocket Dragster (CC0)', category: 'karts', kit: 'toy', src: '3d/toy-car/vehicle-drag-racer.glb', source: 'Kenney Toy Car Kit', targetLength: 2.65, rotationY: 0, isAlternateCc0: true },
  { id: 'cc0_kart_pulsator', name: 'Pulsator Future GT (CC0)', category: 'karts', kit: 'car', src: '3d/car/race-future.glb', source: 'Kenney Car Kit', targetLength: 2.64, rotationY: Math.PI, isAlternateCc0: true },
  { id: 'cc0_kart_monolith', name: 'Monolith Sprint Kart (CC0)', category: 'karts', kit: 'car', src: '3d/car/kart-oodi.glb', source: 'Kenney Car Kit', targetLength: 2.28, rotationY: Math.PI, isAlternateCc0: true },
  { id: 'cc0_kart_chariot', name: 'Solstice Speedster (CC0)', category: 'karts', kit: 'toy', src: '3d/toy-car/vehicle-speedster.glb', source: 'Kenney Toy Car Kit', targetLength: 2.56, rotationY: 0, isAlternateCc0: true },
  { id: 'cc0_kart_frostlotus', name: 'Frostlotus Aero Kart (CC0)', category: 'karts', kit: 'car', src: '3d/car/kart-ooli.glb', source: 'Kenney Car Kit', targetLength: 2.28, rotationY: Math.PI, isAlternateCc0: true },
  { id: 'cc0_kart_caldera', name: 'Caldera Formula (CC0)', category: 'karts', kit: 'racing', src: '3d/racing/raceCarOrange.glb', source: 'Kenney Racing Kit', targetLength: 2.60, rotationY: Math.PI, isAlternateCc0: true },
  { id: 'cc0_kart_starorbit', name: 'Starorbit Lowrider (CC0)', category: 'karts', kit: 'toy', src: '3d/toy-car/vehicle-racer-low.glb', source: 'Kenney Toy Car Kit', targetLength: 2.58, rotationY: 0, isAlternateCc0: true },
  { id: 'cc0_kart_reeftalon', name: 'Reeftalon Buggy Kart (CC0)', category: 'karts', kit: 'car', src: '3d/car/kart-oopi.glb', source: 'Kenney Car Kit', targetLength: 2.28, rotationY: Math.PI, isAlternateCc0: true },
  { id: 'cc0_kart_caverngleam', name: 'Caverngleam Kart (CC0)', category: 'karts', kit: 'car', src: '3d/car/kart-oozi.glb', source: 'Kenney Car Kit', targetLength: 2.28, rotationY: Math.PI, isAlternateCc0: true },
  { id: 'cc0_kart_skyarrow', name: 'Skyarrow Track Racer (CC0)', category: 'karts', kit: 'toy', src: '3d/toy-car/vehicle-racer.glb', source: 'Kenney Toy Car Kit', targetLength: 2.58, rotationY: 0, isAlternateCc0: true },
  { id: 'cc0_kart_sandstorm', name: 'Sandstorm Vintage GP (CC0)', category: 'karts', kit: 'toy', src: '3d/toy-car/vehicle-vintage-racer.glb', source: 'Kenney Toy Car Kit', targetLength: 2.55, rotationY: 0, isAlternateCc0: true },
  { id: 'cc0_kart_quantumnova', name: 'Quantum Nova StarCraft (CC0)', category: 'karts', kit: 'space', src: '3d/space/craft_racer.glb', source: 'Kenney Space Kit', targetLength: 2.60, rotationY: 0, isAlternateCc0: true },

  // 3 Real 3D CC0 Wheels (Kenney Car Kit)
  { id: 'cc0_wheel_racing', name: 'Slick GP Rim (CC0)', category: 'tires', kit: 'car', src: '3d/car/wheel-racing.glb', source: 'Kenney Car Kit', targetWheelDia: 0.72, rotationY: 0, centerYHub: true, isAlternateCc0: true },
  { id: 'cc0_wheel_dark', name: 'Stealth Alloy Tire (CC0)', category: 'tires', kit: 'car', src: '3d/car/wheel-dark.glb', source: 'Kenney Car Kit', targetWheelDia: 0.72, rotationY: 0, centerYHub: true, isAlternateCc0: true },
  { id: 'cc0_wheel_truck', name: 'Heavy Tread Tire (CC0)', category: 'tires', kit: 'car', src: '3d/car/wheel-truck.glb', source: 'Kenney Car Kit', targetWheelDia: 0.76, rotationY: 0, centerYHub: true, isAlternateCc0: true },

  // 2 CC0 Arcade Track Items (Kenney Toy Car Kit)
  { id: 'cc0_item_banana', name: 'Peel Hazard (CC0)', category: 'items', kit: 'toy', src: '3d/toy-car/item-banana.glb', source: 'Kenney Toy Car Kit', targetWidth: 1.25, rotationY: 0 },
  { id: 'cc0_item_coin_gold', name: 'Gold Medal Coin (CC0)', category: 'items', kit: 'toy', src: '3d/toy-car/item-coin-gold.glb', source: 'Kenney Toy Car Kit', targetHeight: 1.32, rotationY: 0, centerYHub: true },

  // 10 CC0 Stadium & Biome Props (Kenney Racing Kit + Space Kit)
  { id: 'grandstand_covered_cc0', name: 'Covered Stadium Grandstand (CC0)', category: 'props', kit: 'racing', src: '3d/racing/grandStandCovered.glb', source: 'Kenney Racing Kit', fixedScale: 16.0, rotationY: Math.PI },
  { id: 'grandstand_cc0', name: 'Open Tiered Grandstand (CC0)', category: 'props', kit: 'racing', src: '3d/racing/grandStand.glb', source: 'Kenney Racing Kit', fixedScale: 15.5, rotationY: Math.PI },
  { id: 'pits_garage_cc0', name: 'Trackside Pit Garage (CC0)', category: 'props', kit: 'racing', src: '3d/racing/pitsGarage.glb', source: 'Kenney Racing Kit', fixedScale: 14.5, rotationY: Math.PI },
  { id: 'racing_billboard_cc0', name: 'Grand Prix Billboard (CC0)', category: 'props', kit: 'racing', src: '3d/racing/billboard.glb', source: 'Kenney Racing Kit', fixedScale: 10.0, rotationY: Math.PI },
  { id: 'overhead_lights_cc0', name: 'Starting Gantry Floodlights (CC0)', category: 'props', kit: 'racing', src: '3d/racing/overheadLights.glb', source: 'Kenney Racing Kit', fixedScale: 12.0, rotationY: 0 },
  { id: 'flag_checkers_cc0', name: 'Checkered Marshal Flag (CC0)', category: 'props', kit: 'racing', src: '3d/racing/flagCheckers.glb', source: 'Kenney Racing Kit', fixedScale: 6.2, rotationY: 0 },
  { id: 'banner_tower_red_cc0', name: 'Crimson Sector Pylon (CC0)', category: 'props', kit: 'racing', src: '3d/racing/bannerTowerRed.glb', source: 'Kenney Racing Kit', fixedScale: 9.0, rotationY: 0 },
  { id: 'banner_tower_green_cc0', name: 'Emerald Sector Pylon (CC0)', category: 'props', kit: 'racing', src: '3d/racing/bannerTowerGreen.glb', source: 'Kenney Racing Kit', fixedScale: 9.0, rotationY: 0 },
  { id: 'space_crystal_cc0', name: 'Giant Prism Crystal Cluster (CC0)', category: 'props', kit: 'space', src: '3d/space/rock_crystalsLargeA.glb', source: 'Kenney Space Kit', fixedScale: 14.0, rotationY: 0 },
  { id: 'space_dish_cc0', name: 'Orbital Telemetry Dish (CC0)', category: 'props', kit: 'space', src: '3d/space/satelliteDish_large.glb', source: 'Kenney Space Kit', fixedScale: 15.0, rotationY: 0 },
];

function pad4(buf, padByte) {
  const rem = buf.length % 4;
  if (rem === 0) return buf;
  return Buffer.concat([buf, Buffer.alloc(4 - rem, padByte)]);
}

function parseGlb(buf) {
  if (buf.readUInt32LE(0) !== 0x46546c67 || buf.readUInt32LE(4) !== 2) {
    throw new Error('Invalid GLB v2 header');
  }
  const totalLen = buf.readUInt32LE(8);
  let off = 12;
  let jsonBuf = null;
  let binBuf = Buffer.alloc(0);
  while (off < totalLen && off + 8 <= buf.length) {
    const chunkLen = buf.readUInt32LE(off);
    const chunkType = buf.readUInt32LE(off + 4);
    const chunkData = buf.subarray(off + 8, off + 8 + chunkLen);
    if (chunkType === 0x4e4f534a) jsonBuf = Buffer.from(chunkData);
    else if (chunkType === 0x004e4942) binBuf = Buffer.from(chunkData);
    off += 8 + chunkLen;
  }
  if (!jsonBuf) throw new Error('Missing GLB JSON chunk');
  return {
    gltf: JSON.parse(jsonBuf.toString('utf8').trim()),
    bin: binBuf,
  };
}

function buildGlb(gltf, bin) {
  const paddedBin = bin.length > 0 ? pad4(bin, 0x00) : Buffer.alloc(0);
  if (gltf.buffers?.length && paddedBin.length > 0) {
    gltf.buffers[0].byteLength = paddedBin.length;
  }
  const jsonBuf = pad4(Buffer.from(JSON.stringify(gltf), 'utf8'), 0x20);
  const totalLen = 12 + 8 + jsonBuf.length + (paddedBin.length > 0 ? 8 + paddedBin.length : 0);

  const out = Buffer.alloc(totalLen);
  out.writeUInt32LE(0x46546c67, 0);
  out.writeUInt32LE(2, 4);
  out.writeUInt32LE(totalLen, 8);

  let pos = 12;
  out.writeUInt32LE(jsonBuf.length, pos);
  out.writeUInt32LE(0x4e4f534a, pos + 4);
  jsonBuf.copy(out, pos + 8);
  pos += 8 + jsonBuf.length;

  if (paddedBin.length > 0) {
    out.writeUInt32LE(paddedBin.length, pos);
    out.writeUInt32LE(0x004e4942, pos + 4);
    paddedBin.copy(out, pos + 8);
  }
  return out;
}

function embedColormapTexture(glbBuf, pngBuf) {
  const { gltf, bin } = parseGlb(glbBuf);
  if (!gltf.images || gltf.images.length === 0) return { buf: glbBuf, gltf };

  let curBin = bin;
  gltf.bufferViews = gltf.bufferViews || [];
  gltf.buffers = gltf.buffers?.length ? gltf.buffers : [{ byteLength: curBin.length }];

  let modified = false;
  for (const img of gltf.images) {
    if (img.uri && typeof img.bufferView !== 'number') {
      curBin = pad4(curBin, 0x00);
      const byteOffset = curBin.length;
      curBin = Buffer.concat([curBin, pngBuf]);
      const bvIndex = gltf.bufferViews.length;
      gltf.bufferViews.push({
        buffer: 0,
        byteOffset,
        byteLength: pngBuf.length,
      });
      img.bufferView = bvIndex;
      img.mimeType = 'image/png';
      delete img.uri;
      modified = true;
    }
  }

  if (!modified) return { buf: glbBuf, gltf };
  const rebuilt = buildGlb(gltf, curBin);
  return { buf: rebuilt, gltf };
}

function computeWorldBounds(gltf) {
  const nodes = gltf.nodes || [];
  const parents = new Array(nodes.length).fill(-1);
  nodes.forEach((n, i) => (n.children || []).forEach((c) => (parents[c] = i)));

  const localMat = (n) => {
    const m = new THREE.Matrix4();
    if (n.matrix) return m.fromArray(n.matrix);
    const p = new THREE.Vector3(...(n.translation || [0, 0, 0]));
    const q = new THREE.Quaternion(...(n.rotation || [0, 0, 0, 1]));
    const s = new THREE.Vector3(...(n.scale || [1, 1, 1]));
    return m.compose(p, q, s);
  };

  const cache = new Map();
  const worldMat = (i) => {
    if (cache.has(i)) return cache.get(i);
    const loc = localMat(nodes[i]);
    const wm = parents[i] >= 0 ? worldMat(parents[i]).clone().multiply(loc) : loc;
    cache.set(i, wm);
    return wm;
  };

  const box = new THREE.Box3();
  nodes.forEach((n, i) => {
    if (n.mesh == null) return;
    const wm = worldMat(i);
    const mesh = gltf.meshes?.[n.mesh];
    for (const prim of mesh?.primitives || []) {
      const acc = gltf.accessors?.[prim.attributes?.POSITION];
      if (!acc?.min || !acc?.max) continue;
      for (const x of [acc.min[0], acc.max[0]]) {
        for (const y of [acc.min[1], acc.max[1]]) {
          for (const z of [acc.min[2], acc.max[2]]) {
            box.expandByPoint(new THREE.Vector3(x, y, z).applyMatrix4(wm));
          }
        }
      }
    }
  });

  if (box.isEmpty()) {
    return {
      size: [1, 1, 1],
      min: [-0.5, 0, -0.5],
      max: [0.5, 1, 0.5],
      center: [0, 0.5, 0],
    };
  }
  const sz = box.getSize(new THREE.Vector3());
  const ctr = box.getCenter(new THREE.Vector3());
  return {
    size: [sz.x, sz.y, sz.z],
    min: [box.min.x, box.min.y, box.min.z],
    max: [box.max.x, box.max.y, box.max.z],
    center: [ctr.x, ctr.y, ctr.z],
  };
}

async function fetchBuffer(relUrl) {
  const url = `${RAW_BASE}${relUrl}`;
  const res = await fetch(url);
  if (!res.ok) throw new Error(`HTTP ${res.status} fetching ${url}`);
  return Buffer.from(await res.arrayBuffer());
}

async function main() {
  const textures = {};
  for (const [k, rel] of Object.entries(KIT_TEXTURES)) {
    textures[k] = await fetchBuffer(rel);
    console.log(`Loaded colormap [${k}]: ${textures[k].length} bytes`);
  }

  const metaList = [];
  for (const spec of FLEET_SPECS) {
    const raw = await fetchBuffer(spec.src);
    const tex = textures[spec.kit];
    const { buf, gltf } = tex ? embedColormapTexture(raw, tex) : { buf: raw, gltf: parseGlb(raw).gltf };

    // Assert zero external image URIs
    for (const img of gltf.images || []) {
      if (img.uri) throw new Error(`External URI remained in ${spec.id}: ${img.uri}`);
    }

    const outRel = `${spec.category}/${spec.id}.glb`;
    const outPath = path.join(MODELS_DIR, outRel);
    fs.mkdirSync(path.dirname(outPath), { recursive: true });
    fs.writeFileSync(outPath, buf);

    const b = computeWorldBounds(gltf);
    let scale = 1;
    if (spec.fixedScale) scale = spec.fixedScale;
    else if (spec.targetHeight) scale = spec.targetHeight / Math.max(0.05, b.size[1]);
    else if (spec.targetLength) scale = spec.targetLength / Math.max(0.05, b.size[2]);
    else if (spec.targetWidth) scale = spec.targetWidth / Math.max(0.05, Math.max(b.size[0], b.size[2]));
    else if (spec.targetWheelDia) scale = spec.targetWheelDia / Math.max(0.05, Math.max(b.size[1], b.size[2]));
    scale = +scale.toFixed(4);

    const rY = spec.rotationY ?? 0;
    const cx = b.center[0];
    const cz = b.center[2];
    const rx = cx * Math.cos(rY) + cz * Math.sin(rY);
    const rz = -cx * Math.sin(rY) + cz * Math.cos(rY);
    const offY = spec.centerYHub ? -b.center[1] * scale : -b.min[1] * scale;
    const offset = [+(-rx * scale).toFixed(4), +offY.toFixed(4), +(-rz * scale).toFixed(4)];

    metaList.push({
      id: spec.id,
      name: spec.name,
      category: spec.category,
      file: outRel,
      source: spec.source,
      license: 'CC0 1.0',
      scale,
      offset,
      rotationY: rY,
      animated: Boolean(spec.animated),
      ...(spec.isAlternateCc0 ? { isAlternateCc0: true } : {}),
    });

    console.log(
      `Saved ${outRel} (${Math.round(buf.length / 1024)} KB) | scale=${scale} | off=${JSON.stringify(offset)} | rawSz=${b.size.map((v) => v.toFixed(2)).join('x')}`,
    );
  }

  fs.writeFileSync(META_OUT, JSON.stringify(metaList, null, 2));
  console.log(`\nSuccessfully downloaded & embedded ${metaList.length} CC0 1.0 GLBs + wrote ${META_OUT}`);
}

await main();
