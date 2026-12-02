# 3D Model Library License & Drop-In Guide

All `.glb` models in `public/assets/models/` fall strictly under one of two legal licenses:

## 1. CC0 1.0 Universal (Public Domain) — KenneyNL Starter Kits

The following `.glb` files were sourced from official open-source [KenneyNL](https://kenney.nl) repositories (`Starter-Kit-Racing`, `Starter-Kit-3D-Platformer`, `Starter-Kit-City-Builder`, `Starter-Kit-Basic-Scene`, and `Starter-Kit-FPS`) with their matching CC0 colormap textures embedded inside each binary `.glb` for zero-dependency offline loading:

- **Characters**: `characters/kenney_character_cc0.glb` (from `KenneyNL/Starter-Kit-3D-Platformer`)
- **Vehicles**: `karts/kenney_motorcycle_cc0.glb`, `karts/kenney_truck_red_cc0.glb`, `karts/kenney_truck_yellow_cc0.glb`, `karts/kenney_truck_green_cc0.glb`, `karts/kenney_truck_purple_cc0.glb` (from `KenneyNL/Starter-Kit-Racing`)
- **Items**: `items/item_box.glb`, `items/fragmen_ring.glb` (from `KenneyNL/Starter-Kit-3D-Platformer`)
- **Props**:
  - `props/flag_cc0.glb`, `props/cloud_cc0.glb` (`KenneyNL/Starter-Kit-3D-Platformer`)
  - `props/forest_cc0.glb`, `props/tents_cc0.glb`, `props/finish_arch_cc0.glb` (`KenneyNL/Starter-Kit-Racing`)
  - `props/garage_cc0.glb`, `props/trees_cc0.glb`, `props/fountain_cc0.glb`, `props/building_a_cc0.glb`, `props/building_b_cc0.glb`, `props/building_c_cc0.glb`, `props/building_d_cc0.glb`, `props/trees_tall_cc0.glb`, `props/lightposts_cc0.glb` (`KenneyNL/Starter-Kit-City-Builder`)
  - `props/banner_cc0.glb`, `props/column_cc0.glb`, `props/statue_cc0.glb`, `props/trophy_cc0.glb`, `props/wall_gate_cc0.glb`, `props/arena_tree_cc0.glb` (`KenneyNL/Starter-Kit-Basic-Scene`)
  - `props/drone_cc0.glb` (`KenneyNL/Starter-Kit-FPS`)

License: [Creative Commons CC0 1.0 Universal](https://creativecommons.org/publicdomain/zero/1.0/) — no copyright claims, free for commercial and non-commercial use.

## 2. Project Warpdrift Original Models (`Original`)

All remaining models (`ratri.glb`..`lintang.glb`, `belati_fajar.glb`..`kuantum_nova.glb`, `standard.glb`..`prism_grip.glb`, `delta.glb`..`crystal_halo.glb`, `pelacak.glb`..`jangkar_gravitasi.glb`, `blimp.glb`, `glider_ramp.glb`) are 100% original Project Warpdrift geometries exported via Three.js `GLTFExporter` (`pnpm export:models`).

## 3. Drop-In Replacement Guide (Replacing Any Model Without Code Changes)

You can customize any character, kart, tire, glider, item, or trackside prop in two ways:

1. **In-Game Browser Upload**: Open the **3D ASSETS** modal from the top bar and use **Import Local .GLB** to test any `.glb`/`.gltf` model immediately on the live 3D vehicle preview.
2. **Permanent Disk Drop-In**:
   - Export your model from Blender as binary **`.glb`** (forward axis `-Z`, grounded at `Y = 0`).
   - Replace the target `.glb` path listed in `public/assets/models/manifest.json` (for example `public/assets/models/karts/belati_fajar.glb`), optionally adjust `scale`, `offset`, and `rotationY` in `manifest.json`, and run `pnpm dev` / `pnpm build`.
