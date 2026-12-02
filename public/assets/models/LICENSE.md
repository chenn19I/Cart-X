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

## 1B. CC0 1.0 Universal (Public Domain) — Kenney v1.4.0 Fleet, Animated Pilots & Stadium Kits

40 additional `.glb` models sourced from official CC0 Kenney libraries ([kenney.nl](https://kenney.nl) / `shorepine/kenney` CC0 mirror) with kit `colormap.png` textures embedded directly inside each binary `.glb` (`scripts/fetch-cc0-fleet.mjs`):

- **10 Animated Pilots (`Kenney Mini Characters 1`)**: `characters/cc0_pilot_ratri.glb` .. `characters/cc0_pilot_lintang.glb` (`character-female-b..f`, `character-male-a..e`, embedded skeletal `drive`, `sit`, `idle`, `walk`, `jump`, `emote` clips).
- **15 Racing Vehicles (`Kenney Car Kit`, `Toy Car Kit`, `Racing Kit`, `Space Kit`)**: `karts/cc0_kart_dawnblade.glb` (`race`), `cc0_kart_bastion.glb` (`vehicle-monster-truck`), `cc0_kart_flutewing.glb` (`kart-oobi`), `cc0_kart_flashrocket.glb` (`vehicle-drag-racer`), `cc0_kart_pulsator.glb` (`race-future`), `cc0_kart_monolith.glb` (`kart-oodi`), `cc0_kart_chariot.glb` (`vehicle-speedster`), `cc0_kart_frostlotus.glb` (`kart-ooli`), `cc0_kart_caldera.glb` (`raceCarOrange`), `cc0_kart_starorbit.glb` (`vehicle-racer-low`), `cc0_kart_reeftalon.glb` (`kart-oopi`), `cc0_kart_caverngleam.glb` (`kart-oozi`), `cc0_kart_skyarrow.glb` (`vehicle-racer`), `cc0_kart_sandstorm.glb` (`vehicle-vintage-racer`), `cc0_kart_quantumnova.glb` (`craft_racer`).
- **3 Real 3D Tires (`Kenney Car Kit`)**: `tires/cc0_wheel_racing.glb`, `tires/cc0_wheel_dark.glb`, `tires/cc0_wheel_truck.glb`.
- **2 Arcade Items (`Kenney Toy Car Kit`)**: `items/cc0_item_banana.glb`, `items/cc0_item_coin_gold.glb`.
- **10 Stadium & Biome Props (`Kenney Racing Kit`, `Kenney Space Kit`)**: `props/grandstand_covered_cc0.glb`, `props/grandstand_cc0.glb`, `props/pits_garage_cc0.glb`, `props/racing_billboard_cc0.glb`, `props/overhead_lights_cc0.glb`, `props/flag_checkers_cc0.glb`, `props/banner_tower_red_cc0.glb`, `props/banner_tower_green_cc0.glb`, `props/space_crystal_cc0.glb`, `props/space_dish_cc0.glb`.

## 2. Project Warpdrift Original Models (`Original`)

All remaining models (`ratri.glb`..`lintang.glb`, `belati_fajar.glb`..`kuantum_nova.glb`, `standard.glb`..`prism_grip.glb`, `delta.glb`..`crystal_halo.glb`, `pelacak.glb`..`jangkar_gravitasi.glb`, `blimp.glb`, `glider_ramp.glb`) are 100% original Project Warpdrift geometries exported via Three.js `GLTFExporter` (`pnpm export:models`).

## 3. Drop-In Replacement Guide (Replacing Any Model Without Code Changes)

You can customize any character, kart, tire, glider, item, or trackside prop in two ways:

1. **In-Game Browser Upload**: Open the **3D ASSETS** modal from the top bar and use **Import Local .GLB** to test any `.glb`/`.gltf` model immediately on the live 3D vehicle preview.
2. **Permanent Disk Drop-In**:
   - Export your model from Blender as binary **`.glb`** (forward axis `-Z`, grounded at `Y = 0`).
   - Replace the target `.glb` path listed in `public/assets/models/manifest.json` (for example `public/assets/models/karts/belati_fajar.glb`), optionally adjust `scale`, `offset`, and `rotationY` in `manifest.json`, and run `pnpm dev` / `pnpm build`.
