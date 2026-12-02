# Project Context — Project Warpdrift (`Cart-X`)

> **READ THIS FIRST IN EVERY SESSION & UPDATE BEFORE PUSHING!**
> This file preserves architectural decisions, invariants, known quirks, and roadmap state so future sessions never lose context.

- **Working Title**: Project Warpdrift (`project-warpdrift`)
- **Repository**: `https://github.com/chenn19I/Cart-X` (branch: `main`)
- **Current Version**: `v1.1.0` (*CrossWorlds Evolution — Modular GLB Pipeline*)
- **Visual Direction & IP Policy**: **100% Legal Original + CC0 1.0 Public Domain Pipeline** — Zero copyrighted Nintendo / SEGA / Spriters Resource assets or character names are distributed. Combines 15 verified **CC0 1.0 KenneyNL** `.glb` models (with embedded colormaps) alongside 37 **100% Original** Project Warpdrift welded `.glb` models, rendered 3D PNG thumbnails, and an in-game `.glb`/`.gltf` uploader.
- **Tech Stack**: TypeScript `5.7.x` · Three.js `0.174.0` (`GLTFLoader` + `DRACOLoader` + `SkeletonUtils` + `GLTFExporter` + `mergeVertices` + PMREM studio IBL + `2×` MSAA EffectComposer + half-res UnrealBloomPass + dynamic DPR) · Vite `6.2.0` · Vitest `3.0.4` · Procedural Web Audio Synth · Browser Gamepad API
- **PRD Archive Policy**: Versioned PRDs (`v0.2.md` through `v1.1.md`) are stored locally in the gitignored `docs/prd-versions/` folder (`.gitignore` excludes `docs/prd-versions/` and `PRD*.md` so versioned PRD docs never clutter the repository).

---

## 1. Architecture Map

### Root, Scripts & Public Assets
- `.gitignore`: Excludes dependencies, build outputs, local env files, `docs/prd-versions/`, `PRD*.md`, logs, test reports, and OS/IDE temp artifacts.
- `index.html`: App shell (`<html lang="en">`) + Google Fonts (`Barlow Condensed`, `Plus Jakarta Sans`, `JetBrains Mono`) with system fallbacks. Note: in offline headless environments the external Google Fonts `<link>` blocks module execution until timeout (~3.5s).
- `package.json`: Version `1.1.0`; scripts `dev`, `build` (`tsc --noEmit && vite build`), `preview`, `test` (`vitest run`), and `export:models` (`node scripts/export-models.mjs`).
- `scripts/export-models.mjs`: Vite SSR + Node `FileReader` polyfill + `mergeVertices` script that exports all 37 original welded `.glb` models from `meshes.ts`, clamps vertex colors `[0..1]`, and writes `public/assets/models/manifest.json` indexing all 52 models.
- `play.bat`: Windows one-click launcher (`dist/` static server on `:4173` or Vite dev server on `:5173`).
- `public/assets/models/`: 52 binary `.glb` assets organized across `characters/`, `karts/`, `tires/`, `gliders/`, `items/`, `props/`, `manifest.json`, and `LICENSE.md`.
  - All 15 CC0 KenneyNL `.glb` files (`kenney_character_cc0`, `kenney_motorcycle_cc0`, `kenney_truck_*_cc0`, `item_box`, `fragmen_ring`, `flag_cc0`, `cloud_cc0`, `forest_cc0`, `tents_cc0`, `garage_cc0`, `trees_cc0`, `fountain_cc0`) embed their exact repo's `colormap.png` as an internal `bufferView` PNG to eliminate cross-pack texture collisions and extra HTTP requests. All Kenney characters/vehicles face `+Z` and carry `rotationY: Math.PI` in `manifest.json` to match Warpdrift's `-Z` forward axis.
- `public/assets/thumbnails/`: 42 WebGL-rendered `256×256` transparent PNG thumbnails (`characters/kenney_character_cc0.png`, all 20 `karts/`, 3 `tires/`, 3 `gliders/`, 6 `items/`, 9 `props/`) generated via `?thumb=1` (`src/game/thumbStudio.ts`).
- `public/assets/`: World banners (`worlds/`), 10 racer portraits (`racers/`), and UI art (`ui/`).
- `CONTEXT.md` & `README.md`: Persistent architecture memory & player/developer overview.

### Data Layer (`src/data/`)
- `src/data/assets.ts`: Vite `BASE_URL`-safe manifest exporting `WORLD_ART_ASSETS`, `RACER_PORTRAIT_ASSETS`, `VEHICLE_THUMB_ASSETS`, `WHEEL_THUMB_ASSETS`, `WING_THUMB_ASSETS`, `getModelThumbUrl(category, id)`, and `UI_ASSETS`.
- `src/data/characters.ts`: **10 playable original characters** + `VEHICLE_ARCHETYPES` + 3-part Vehicle Rig definitions (`WHEEL_PARTS`, `WING_PARTS`, `TRIM_PALETTES`, `resolveRigColors`).
- `src/data/vehicles.ts`: **15 distinct vehicles** mapping 1:1 to **15 unique gameplay abilities (`VehicleAbilityId`)**, strictly summing to **28 stat points**.
- `src/data/dimensions.ts`, `src/data/tracks.ts`, `src/data/items.ts`, `src/data/lenses.ts`, `src/data/i18n.ts`: 7 dimensions, 6 tracks (4 glider ramps each, early ramp at `0.095`), 12 items, 12 Lenses, and concise English arcade copy including `modelsBtn` & `modelsModal` strings (with parity in `id` locale for type safety).

### Game Simulation & 3D Engine (`src/game/`)
- `src/game/modelLoader.ts`: Singleton `modelLibrary` (`ModelAssetLibrary`) with `GLTFLoader`, `DRACOLoader`, `SkeletonUtils`, `THREE.Cache.enabled = true`, non-jelly roughness/SRGB harmonization (`envMapIntensity = 0.55–0.65`, min `roughness = 0.40`), `preloadCore()` for track items/props, `isModelLoaded()`, `cloneModel()` tagging shared template subtrees with `userData.sharedTemplateAsset = true`, `safeDisposeObject()`, `setSlotOverride()`, `clearCustomOverrides()`, and local `.glb`/`.gltf` uploader (`registerLocalGlbFile` auto-normalizing bounding boxes per slot).
- `src/game/thumbStudio.ts`: Code-split lazy `?thumb=1` studio renderer exposing `window.__renderModelThumb(file, rotY)` (`256×256` transparent PNG).
- `src/game/types.ts`, `src/game/spline.ts`, `src/game/itemSystem.ts`, `src/game/voting.ts`, `src/game/ai.ts`, `src/game/gamepad.ts`, `src/game/audio.ts`, `src/game/vfx.ts`, `src/game/storage.ts`: Simulation, spline, items, AI, Web Audio synth, particle pool, `localStorage`.
- `src/game/physics.ts`: `TRACK_BARRIER_MARGIN = 0.15`, `RAMP_LENGTH = 12.0`, `RAMP_HALF_WIDTH = 4.7`, `RAMP_LIP_HEIGHT = 2.65`, hard guardrail boundary clamping, and continuous wedge glider ramp physics.
- `src/game/shaders.ts`: Procedural studio IBL, tarmac bump/roughness maps, chevron tire tread maps, chassis shutlines, matte `createPrismaLitMaterial`, Fresnel shields, shaders.
- `src/game/meshes.ts`:
  - Standalone export builders (`createGlbExportMaterials`, `exportDriverGroup`, `exportKartChassisGroup`, `exportWheelGroup`, `exportGliderGroup`, `exportProjectileGroup`, `exportPropGroup`) consumed directly by `scripts/export-models.mjs`.
  - Modular `KartVisual` slots (`driverGlbSlot`, `chassisGlbSlot`, `wheelGlbSlots`, `wingGlbSlot`), `driverBaseY` preservation across motorcycle/truck/kart mounts, integrated Kenney wheel/fork detection (`wheel-front-left`..`fork`), `AnimationMixer` update loop (`dt`), and `syncGlbAttachments(lib)`.
- `src/game/world.ts`: `RaceWorld3D` with `glbWorldGroup`, `refreshGlbWorldModels()` (hydrating `itemBoxNodes` with `item_box.glb`, `fragmenNodes` with `fragmen_ring.glb`, projectiles via `buildProjectileVisual()`, and clearance-guarded CC0 trackside props: `garage_cc0`, `tents_cc0`, `flag_cc0`, `fountain_cc0`, `trees_cc0`, `forest_cc0`, `cloud_cc0`), guardrails, 3D wedge ramps, cheering NPCs, flag marshals, blimps, drones, and `safeDisposeObject` cleanup.
- `src/game/engine.ts`: `GameEngine` initializing `modelLibrary.init()` eagerly (deferring `preloadCore()` until `startRace()` / track flyover so active Showroom/Garage GLBs never compete with world props), subscribing live to `modelLibrary` updates, syncing `KartVisual` GLB attachments & passing `dt` to visual sync loops.

### UI Layer (`src/ui/` & `src/style.css`)
- `src/ui/icons.ts`, `src/ui/HudController.ts`: Crisp vector icons and zero-churn HUD.
- `src/ui/MenuController.ts` & `src/style.css`: Topbar `3D Assets` trigger, real 3D `.glb` thumbnails on Machines/Wheels/Wings cards (`.part-thumb-frame`), interactive `3D MODEL LIBRARY (.GLB)` modal (`.models-modal-box`, `grid-auto-rows: max-content`, `96px` thumbnails, `CC0`/`Original`/`Local` license pills, `EQUIP`/`ACTIVE` toggles, Local `.GLB` import buttons, Reset).
- `src/main.ts`: App bootstrap supporting `?thumb=1`, `?models=1`, `?cc0=1|moto`, and `?showcase=...` URL hooks plus `window.__modelLibrary` diagnostic handle.

### Test Suite (`tests/`)
- `tests/voting.test.ts`, `tests/spline.test.ts`, `tests/items.test.ts`, `tests/physics.test.ts`, and **`tests/modelLoader.test.ts`** (**5 test files / 25 tests passed** — validates `manifest.json`, disk `.glb` `glTF` v2 magic bytes, disk PNG magic bytes on thumbnails, and `ModelAssetLibrary` overrides/subscribers).

---

## 2. Non-Negotiable Invariants
1. **Strict IP & Licensing Compliance**: Only distribute **100% Original** Warpdrift assets or verified **CC0 1.0 Public Domain** packs (KenneyNL). Never fetch from spriters-resource or redistribute Mario Kart 8 / SEGA assets/trademarks.
2. **Strict 28-Point Vehicle & Rig Budget**: Every vehicle in `VEHICLES` (all 15) and every archetype in `VEHICLE_ARCHETYPES` sums to `28`. All `WHEEL_PARTS` and `WING_PARTS` stat modifiers must be strictly zero-sum.
3. **10-Driver & 15-Unique-Ability Roster Integrity**: `CHARACTER_LIST` (10) resolves 1:1 to `VEHICLES` (15 unique abilities); race grids stay capped at **6 slots**.
4. **Hard Arena Containment & Continuous Ramp Geometry**: Outer kart lateral offset `racer.d` must stay clamped within `±(halfWidth + TRACK_BARRIER_MARGIN)` whenever `!racer.onShortcut`. Ramp visual dimensions remain imported directly from `physics.ts`.
5. **Shared Template GPU Buffer Disposal Contract**: Every cloned `.glb` subtree from `ModelAssetLibrary` MUST stay tagged `userData.sharedTemplateAsset = true`, and cleanup code (`safeDisposeObject`, `KartVisual.dispose`, `clearTrack`, `updateVisuals`) MUST NEVER dispose geometry/materials/textures on shared template clones.
6. **Zero Per-Frame Garbage & Zero AI-Slop UI**: Preserve pooled particles / sorted arrays / zero HUD `innerHTML` churn / concise console UI labels.
7. **Repo PRD Archive Policy**: Never commit `PRD*.md` or `docs/prd-versions/` to Git.
8. **Windows Tooling Note**: On this machine, `pnpm`, `node` (on some commands), `git add/commit`, and `git push` require `BypassSandbox: true`; PowerShell requires `;` rather than `&&`. Headless Edge screenshots run via CDP (`Page.captureScreenshot`), and offline Google Fonts stylesheet timeouts take ~3.5s so CDP automation should await explicit DOM/model readiness (`window.__modelLibrary.isModelLoaded(...)`).

---

## 3. Changelog
- **v0.2–v0.9**: Core engine, 6 tracks, 12 items, 10×15 roster, CrossWorlds broadcast overhaul, organized `public/assets/`, 100% English localization, half-res bloom, adaptive DPR.
- **v1.0.0 (*CrossWorlds Evolution*)**: Tight guardrail collision + continuous `12m` wedge glider ramps, non-jelly matte-fabric/chevron-tread materials & stylized mascot drivers, solid guardrails/NPCs/blimps/drones, and zero AI-slop UI.
- **v1.1.0 (*Modular GLB Pipeline & 3D Asset Library*)**:
  - Added 15 verified CC0 1.0 KenneyNL `.glb` models (with embedded colormaps) and exported all 37 Original Warpdrift `.glb` models via `scripts/export-models.mjs` (`mergeVertices`, 11.29 MB total) + `public/assets/models/manifest.json` + `LICENSE.md`.
  - Built runtime `ModelAssetLibrary` (`src/game/modelLoader.ts`) with `GLTFLoader`, `DRACOLoader`, `SkeletonUtils`, material harmonization, slot overrides, and local browser `.glb`/`.gltf` uploader.
  - Wired `.glb` slots, integrated Kenney wheel/fork kinematics, `driverBaseY`, `AnimationMixer`, world item boxes/coins/projectiles/paddock props into `meshes.ts`, `world.ts`, and `engine.ts`.
  - Added code-split `?thumb=1` WebGL studio (`thumbStudio.ts`), rendered 42 `256×256` PNG thumbnails (`public/assets/thumbnails/`), upgraded Garage Machines/Parts cards & added the `3D MODEL LIBRARY (.GLB)` modal (`MenuController.ts`, `style.css`), plus `tests/modelLoader.test.ts` (25/25 unit tests passing).

---

## 4. Next Roadmap / Backlog (For v1.2+)
1. **GLB Rig Auto-Animation Retargeting**: Optional wheel spin auto-detection by node naming convention for community uploaded `.glb` karts.
2. **Persist Custom Slot Overrides in IndexedDB**: Save imported local `.glb` binaries across browser reloads.
3. **3–4 Player Local Split-Screen & Keybind Remapper**: Multi-viewport split + custom input binding UI.
4. **Showroom Photo Mode & Replay Buffer**: Instant PNG snapshot export & highlight playback.
