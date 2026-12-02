import fs from 'node:fs';
import path from 'node:path';
import * as THREE from 'three';
import { GLTFExporter } from 'three/addons/exporters/GLTFExporter.js';
import { mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';
import { createServer } from 'vite';

// Node.js FileReader polyfill for Three.js GLTFExporter binary (.glb) serialization
if (typeof globalThis.FileReader === 'undefined') {
  globalThis.FileReader = class NodeFileReader {
    result = null;
    onloadend = null;
    onerror = null;
    readAsArrayBuffer(blob) {
      blob
        .arrayBuffer()
        .then((buf) => {
          this.result = buf;
          if (typeof this.onloadend === 'function') this.onloadend({ target: this });
        })
        .catch((err) => {
          if (typeof this.onerror === 'function') this.onerror(err);
        });
    }
  };
}

const MODELS_DIR = path.resolve('public/assets/models');
const CATEGORIES = ['characters', 'karts', 'tires', 'gliders', 'items', 'props'];
for (const cat of CATEGORIES) {
  fs.mkdirSync(path.join(MODELS_DIR, cat), { recursive: true });
}

function clampVertexColors(root) {
  root.traverse((child) => {
    if (!child.isMesh || !child.geometry) return;
    const colAttr = child.geometry.getAttribute('color');
    if (colAttr) {
      const arr = colAttr.array;
      for (let i = 0; i < arr.length; i++) {
        if (arr[i] > 1.0) arr[i] = 1.0;
        else if (arr[i] < 0.0) arr[i] = 0.0;
      }
      colAttr.needsUpdate = true;
    }
    if (!child.geometry.index) {
      child.geometry = mergeVertices(child.geometry, 1e-4);
    }
  });
}

const exporter = new GLTFExporter();

async function writeGlb(relPath, group) {
  clampVertexColors(group);
  group.updateMatrixWorld(true);
  const ab = await exporter.parseAsync(group, { binary: true, onlyVisible: true });
  const outPath = path.join(MODELS_DIR, relPath);
  const buf = Buffer.from(ab);
  fs.writeFileSync(outPath, buf);
  return buf.length;
}

const server = await createServer({
  server: { middlewareMode: true },
  appType: 'custom',
  logLevel: 'silent',
});

try {
  const meshesMod = await server.ssrLoadModule('/src/game/meshes.ts');
  const charsMod = await server.ssrLoadModule('/src/data/characters.ts');
  const vehiclesMod = await server.ssrLoadModule('/src/data/vehicles.ts');
  const i18nMod = await server.ssrLoadModule('/src/data/i18n.ts');

  const tr = i18nMod.t('en');
  const mats = meshesMod.createGlbExportMaterials();

  const manifestItems = [];
  const registerEntry = (entry) => {
    const full = path.join(MODELS_DIR, entry.file);
    const stat = fs.statSync(full);
    manifestItems.push({ ...entry, sizeBytes: stat.size });
  };

  // 1. Export all 10 Original Characters
  for (const ch of charsMod.CHARACTER_LIST) {
    const grp = meshesMod.exportDriverGroup(ch.id, mats);
    const file = `characters/${ch.id}.glb`;
    await writeGlb(file, grp);
    registerEntry({
      id: ch.id,
      name: tr.characters[ch.id]?.name ?? ch.id,
      category: 'characters',
      file,
      source: 'Project Warpdrift Original',
      license: 'Original',
      scale: 1,
      offset: [0, 0, 0],
      rotationY: 0,
      animated: false,
    });
  }

  // Register verified CC0 Character
  if (fs.existsSync(path.join(MODELS_DIR, 'characters/kenney_character_cc0.glb'))) {
    registerEntry({
      id: 'kenney_character_cc0',
      name: 'Blocky Pilot (CC0)',
      category: 'characters',
      file: 'characters/kenney_character_cc0.glb',
      source: 'Kenney Starter Kit 3D Platformer',
      license: 'CC0 1.0',
      scale: 0.96,
      offset: [0, -0.2, 0.05],
      rotationY: Math.PI,
      animated: true,
      isAlternateCc0: true,
    });
  }

  // 2. Export all 15 Original Karts
  for (const veh of vehiclesMod.VEHICLE_LIST) {
    const grp = meshesMod.exportKartChassisGroup(veh.id, mats);
    const file = `karts/${veh.id}.glb`;
    await writeGlb(file, grp);
    registerEntry({
      id: veh.id,
      name: tr.vehicles[veh.id]?.name ?? veh.id,
      category: 'karts',
      file,
      source: 'Project Warpdrift Original',
      license: 'Original',
      scale: 1,
      offset: [0, 0, 0],
      rotationY: 0,
      animated: false,
    });
  }

  // Register verified CC0 Vehicles
  const cc0Karts = [
    ['kenney_motorcycle_cc0', 'Super Moto (CC0)', 1.32],
    ['kenney_truck_red_cc0', 'Crimson Utility Rig (CC0)', 1.28],
    ['kenney_truck_yellow_cc0', 'Solar Hauler (CC0)', 1.28],
    ['kenney_truck_green_cc0', 'Emerald Carrier (CC0)', 1.28],
    ['kenney_truck_purple_cc0', 'Amethyst Roadster (CC0)', 1.28],
  ];
  for (const [id, name, scale] of cc0Karts) {
    const file = `karts/${id}.glb`;
    if (fs.existsSync(path.join(MODELS_DIR, file))) {
      registerEntry({
        id,
        name,
        category: 'karts',
        file,
        source: 'Kenney Starter Kit Racing',
        license: 'CC0 1.0',
        scale,
        offset: [0, 0, 0],
        rotationY: Math.PI,
        animated: false,
        isAlternateCc0: true,
      });
    }
  }

  // 3. Export all 3 Original Tires
  for (const wheelId of charsMod.WHEEL_PART_LIST) {
    const grp = meshesMod.exportWheelGroup(wheelId, mats);
    const file = `tires/${wheelId}.glb`;
    await writeGlb(file, grp);
    registerEntry({
      id: wheelId,
      name: tr.wheels[wheelId]?.name ?? wheelId,
      category: 'tires',
      file,
      source: 'Project Warpdrift Original',
      license: 'Original',
      scale: 1,
      offset: [0, 0, 0],
      rotationY: 0,
      animated: false,
    });
  }

  // 4. Export all 3 Original Gliders
  for (const wingId of charsMod.WING_PART_LIST) {
    const grp = meshesMod.exportGliderGroup(wingId, mats);
    const file = `gliders/${wingId}.glb`;
    await writeGlb(file, grp);
    registerEntry({
      id: wingId,
      name: tr.wings[wingId]?.name ?? wingId,
      category: 'gliders',
      file,
      source: 'Project Warpdrift Original',
      license: 'Original',
      scale: 1,
      offset: [0, 0, 0],
      rotationY: 0,
      animated: false,
    });
  }

  // 5. Register CC0 Items + Export Original Projectiles
  const cc0Items = [
    ['item_box', 'Prism Item Block (CC0)', 1.56, [0, -0.78, 0], 'Kenney Starter Kit 3D Platformer'],
    ['fragmen_ring', 'Fragmen Coin (CC0)', 3.1, [0, -0.64, 0], 'Kenney Starter Kit 3D Platformer'],
  ];
  for (const [id, name, scale, offset, source] of cc0Items) {
    const file = `items/${id}.glb`;
    if (fs.existsSync(path.join(MODELS_DIR, file))) {
      registerEntry({
        id,
        name,
        category: 'items',
        file,
        source,
        license: 'CC0 1.0',
        scale,
        offset,
        rotationY: 0,
        animated: false,
      });
    }
  }

  const origItems = [
    ['pelacak', 'Homing Dart'],
    ['peluru_pantul', 'Ricochet Pulse'],
    ['ranjau', 'Prism Mine'],
    ['jangkar_gravitasi', 'Gravity Anchor'],
  ];
  for (const [id, name] of origItems) {
    const grp = meshesMod.exportProjectileGroup(id, mats);
    const file = `items/${id}.glb`;
    await writeGlb(file, grp);
    registerEntry({
      id,
      name,
      category: 'items',
      file,
      source: 'Project Warpdrift Original',
      license: 'Original',
      scale: 1,
      offset: [0, 0, 0],
      rotationY: 0,
      animated: false,
    });
  }

  // 6. Register CC0 Track Props + Export Original Track Props
  const cc0Props = [
    ['garage_cc0', 'Pit Lane Garage (CC0)', 11.5, [0, 0, 0], 'Kenney Starter Kit City Builder'],
    ['tents_cc0', 'Paddock Team Tents (CC0)', 1.45, [0, 0, 0], 'Kenney Starter Kit Racing'],
    ['flag_cc0', 'Circuit Pennant Flag (CC0)', 3.6, [0, 0, 0], 'Kenney Starter Kit 3D Platformer'],
    ['trees_cc0', 'Timberline Grove (CC0)', 9.5, [0, 0, 0], 'Kenney Starter Kit City Builder'],
    ['forest_cc0', 'Trackside Forest Cluster (CC0)', 2.2, [0, 0, 0], 'Kenney Starter Kit Racing'],
    ['fountain_cc0', 'Grand Plaza Fountain (CC0)', 13.0, [0, 0, 0], 'Kenney Starter Kit City Builder'],
    ['cloud_cc0', 'Skyline Cloud Mass (CC0)', 14.0, [0, -7.0, 0], 'Kenney Starter Kit 3D Platformer'],
    ['building_a_cc0', 'District Tower A (CC0)', 13.0, [0, 0, 0], 'Kenney Starter Kit City Builder'],
    ['building_b_cc0', 'District Tower B (CC0)', 14.0, [0, 0, 0], 'Kenney Starter Kit City Builder'],
    ['building_c_cc0', 'Commercial Block C (CC0)', 14.5, [0, 0, 0], 'Kenney Starter Kit City Builder'],
    ['building_d_cc0', 'Metro Pavilion D (CC0)', 13.5, [0, 0, 0], 'Kenney Starter Kit City Builder'],
    ['trees_tall_cc0', 'Tall Woodland Grove (CC0)', 11.5, [0, 0, 0], 'Kenney Starter Kit City Builder'],
    ['lightposts_cc0', 'Boulevard Lightposts (CC0)', 8.5, [0, 0, 0], 'Kenney Starter Kit City Builder'],
    ['banner_cc0', 'Arena Pennant Banner (CC0)', 4.8, [0, 0, 0], 'Kenney Starter Kit Basic Scene'],
    ['column_cc0', 'Grand Citadel Column (CC0)', 9.0, [0, 0, 0], 'Kenney Starter Kit Basic Scene'],
    ['statue_cc0', 'Victory Monument Statue (CC0)', 7.5, [0, 0, 0], 'Kenney Starter Kit Basic Scene'],
    ['trophy_cc0', 'Grand Prix Trophy Monument (CC0)', 5.2, [0, 0, 0], 'Kenney Starter Kit Basic Scene'],
    ['wall_gate_cc0', 'Fortress Sector Gate (CC0)', 11.5, [0, 0, 0], 'Kenney Starter Kit Basic Scene'],
    ['arena_tree_cc0', 'Sanctuary Tree (CC0)', 7.5, [0, 0, 0], 'Kenney Starter Kit Basic Scene'],
    ['drone_cc0', 'Broadcast Recon Drone (CC0)', 2.2, [0, 0, 0], 'Kenney Starter Kit FPS'],
    ['finish_arch_cc0', 'Circuit Sector Arch (CC0)', 1.85, [0, 0, 0], 'Kenney Starter Kit Racing'],
  ];
  for (const [id, name, scale, offset, source] of cc0Props) {
    const file = `props/${id}.glb`;
    if (fs.existsSync(path.join(MODELS_DIR, file))) {
      registerEntry({
        id,
        name,
        category: 'props',
        file,
        source,
        license: 'CC0 1.0',
        scale,
        offset,
        rotationY: 0,
        animated: false,
      });
    }
  }

  const origProps = [
    ['blimp', 'Broadcast Blimp'],
    ['glider_ramp', 'Glider Wedge Ramp'],
  ];
  for (const [id, name] of origProps) {
    const grp = meshesMod.exportPropGroup(id, mats);
    const file = `props/${id}.glb`;
    await writeGlb(file, grp);
    registerEntry({
      id,
      name,
      category: 'props',
      file,
      source: 'Project Warpdrift Original',
      license: 'Original',
      scale: 1,
      offset: [0, 0, 0],
      rotationY: 0,
      animated: false,
    });
  }

  // 7. Register v1.4.0 CC0 1.0 Fleet, Animated Pilots, Wheels, Items & Stadium Props
  const fleetMetaPath = path.resolve('scripts/cc0-fleet-meta.json');
  if (fs.existsSync(fleetMetaPath)) {
    const fleetEntries = JSON.parse(fs.readFileSync(fleetMetaPath, 'utf8'));
    for (const entry of fleetEntries) {
      if (fs.existsSync(path.join(MODELS_DIR, entry.file))) {
        registerEntry(entry);
      }
    }
  }

  // Dispose temporary materials cleanly
  Object.values(mats).forEach((m) => m?.dispose?.());

  const manifest = {
    version: '1.4.0',
    generatedAt: new Date().toISOString(),
    totalModels: manifestItems.length,
    models: manifestItems,
  };

  fs.writeFileSync(path.join(MODELS_DIR, 'manifest.json'), JSON.stringify(manifest, null, 2));
  console.log(`Generated ${manifestItems.length} GLB models and public/assets/models/manifest.json`);
} finally {
  await server.close();
}
