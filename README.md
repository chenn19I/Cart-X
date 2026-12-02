# Project Warpdrift v1.1 — *CrossWorlds Evolution* Arcade Kart Racer

> **“One track, six dimensions to conquer.”**

A fast, tactile 60 Hz WebGL 3D arcade kart racer built with **Three.js**, **TypeScript**, **Vite**, and **Vitest**, featuring a **modular runtime `.glb` / `glTF` asset pipeline (`GLTFLoader` + `DRACOLoader` + `SkeletonUtils`)**, **52 binary `.glb` models** (combining verified **CC0 1.0 Public Domain** KenneyNL packs with **100% Original** Warpdrift designs), rendered **3D PNG UI thumbnails**, an in-game **`3D Assets` library + local `.GLB` uploader**, hard guardrail physics, sloped 3D wedge glider ramps, cheering NPC crowds, and adaptive 60 FPS rendering.

---

## Key Features (v1.1.0)

- **Modular `.glb` / `glTF` Pipeline (`src/game/modelLoader.ts` & `public/assets/models/`)**:
  - Runtime `ModelAssetLibrary` (`GLTFLoader` + `DRACOLoader` + `SkeletonUtils` + `THREE.Cache`) loading models from [`public/assets/models/manifest.json`](./public/assets/models/manifest.json) across 6 categories: `characters/`, `karts/`, `tires/`, `gliders/`, `items/`, and `props/`.
  - Includes **52 verified binary `.glb` models** ([`public/assets/models/LICENSE.md`](./public/assets/models/LICENSE.md)):
    - **15 CC0 1.0 KenneyNL `.glb` assets** (with matching CC0 `colormap.png` palettes embedded directly inside each binary `.glb`): *Blocky Pilot*, *Super Moto*, 4 utility rigs, *Prism Item Block*, *Fragmen Coin*, *Pit Lane Garage*, *Paddock Team Tents*, *Circuit Pennant Flag*, *Timberline Grove*, *Forest Cluster*, *Grand Plaza Fountain*, and *Skyline Cloud Mass*.
    - **37 Original Project Warpdrift `.glb` models** exported via `pnpm export:models` ([`scripts/export-models.mjs`](./scripts/export-models.mjs)) with welded indexed geometry: all 10 drivers, all 15 vehicles, 3 wheels, 3 gliders, 4 projectiles, broadcast blimp, and glider wedge ramp.
  - **In-Game `3D Assets` Modal & Local `.GLB` Importer (`src/ui/MenuController.ts`)**: Browse all 52 models with rendered 3D thumbnails and license badges (`CC0 1.0` / `Original` / `Local`), swap CC0 or original characters/vehicles/parts on the live turntable with `EQUIP` / `ACTIVE`, or import custom local `.glb`/`.gltf` files directly into any slot (`character`, `kart`, `tire`, `glider`).
  - **Real 3D Rendered UI Thumbnails (`public/assets/thumbnails/` & `src/game/thumbStudio.ts`)**: All machine, wheel, wing, item, prop, and CC0 character cards display WebGL studio-rendered `256×256` PNG thumbnails mapped in [`src/data/assets.ts`](./src/data/assets.ts).
- **True Arena Boundaries & Sloped Wedge Glider Ramp Physics (`src/game/physics.ts`)**:
  - Tight outer guardrail boundary collision (`TRACK_BARRIER_MARGIN = 0.15`) inside `stepRacerPhysics` & `applyBumpImpulses` with metallic wall sparks (`emitWallSparks`), inward deflection, and scrape audio (`playWallScrape`).
  - Continuous `12m` sloped ramp climb (`RAMP_LIP_HEIGHT = 2.65m`), crisp lip launch (`events.rampLaunched`), dynamic pitch (`rampPitch`), auto-deploying Glider Wings with wingtip trails, air-trick stunts, landing shockwave rings, and 4 ramps placed per circuit (including an immediate early ramp at `fraction: 0.095`).
- **Hard-Surface Non-Jelly 3D Visuals & Expressive Stylized Drivers (`src/game/shaders.ts` & `src/game/meshes.ts`)**:
  - Matte vulcanized rubber tires (`rubberMat`) with procedural chevron tread bump/roughness maps (`createTireTreadTexture`), machined chassis shutline detail, sharp angular Formula aero nose cowlings, and matte-satin scenery materials.
  - Integrated Kenney wheel & fork animation support (`wheel-front`, `wheel-back`, `fork`, `wheel-front-left`..`wheel-back-right`) plus `AnimationMixer` playback for rigged `.glb` pilots.
- **10 Original Drivers, 15 Unique-Ability Machines, 6 Worlds & 12 Items**:
  - **10 Drivers**: **Vespera**, **Bramwell**, **Elowen**, **Kestrel**, **Cadence**, **Orpheus**, **Aurelian**, **Isolde**, **Calder**, **Oriel** (+ **Blocky Pilot CC0**).
  - **15 Vehicles (28-pt Stat Budget)** (+ **Super Moto** & 4 **Utility Rigs CC0**), **3-part Wheels/Wings/Trim Rigs**, across **Prism Cup** (**Prism Valley**, **Mirror Caldera**, **Spectrum Spire**) and **Horizon Cup** (**Crystal Cavern**, **Radiant Reef**, **Star Observatory**).

---

## Quick Start

```bash
pnpm install
pnpm dev            # Start dev server on http://localhost:5173
pnpm test           # Run Vitest unit suite (5 files / 25 tests)
pnpm build          # Typecheck + production bundle to dist/
pnpm export:models  # Re-export original welded .glb models + manifest.json
```

Windows users can also launch directly via [`play.bat`](./play.bat).

### URL Showcase Hooks
- **3D Assets Modal**: `?models=1`
- **CC0 Showroom (Kenney Super Moto + Blocky Pilot)**: `?showcase=kart&cc0=moto&action=boost`
- **3D Kart Showroom**: `?showcase=kart&char=surya&vehicle=kuantum_nova&dim=base&action=boost`
- **Track Flyover**: `?showcase=track&track=observatorium_bintang&dim=hampa`
- **Instant Race**: `?showcase=race&track=lembah_prisma&char=ratri&vehicle=belati_fajar`
- **Thumbnail Studio Mode (Headless WebGL)**: `?thumb=1`

---

## Controls

| Action | Solo (P1) | Split-Screen P1 | Split-Screen P2 | Gamepad (P1 / P2) |
|---|---|---|---|---|
| Steer / Gas / Brake | `WASD` or `Arrows` | `W A S D` | `Arrow Keys` | `Left Stick` / `RT` / `LT` (`A`/`B`) |
| Drift / Air Trick | `Space` or `Left Shift` | `Space` | `Right Shift` or `/` | `RB` / `LB` / `X` |
| Use Item | `E`, `F`, or `Enter` | `E` or `F` | `.` or `M` | `Y` |
| Gate Vote | `1` `2` `3` or `V` | `1` `2` or `V` | `9` `0` or `O` | `D-Pad Up` / `View` |
| Pause / F3 Telemetry | `Esc` or `P` / `F3` | `Esc` or `P` / `F3` | — | `Start` |

---

## Documentation
- **[CONTEXT.md](./CONTEXT.md)** — Persistent architecture & session memory (always read first and keep updated).
- **[public/assets/models/LICENSE.md](./public/assets/models/LICENSE.md)** — CC0 1.0 licensing record and custom `.glb` drop-in replacement guide.
- Local versioned PRDs (`v0.2.md`–`v1.1.md`) are kept locally inside the gitignored `docs/prd-versions/` folder to keep the repository clean.
