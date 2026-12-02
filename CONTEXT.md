# Project Context — Project Warpdrift (`Cart-X`)

> **READ THIS FIRST IN EVERY SESSION & UPDATE BEFORE PUSHING!**
> This file preserves architectural decisions, invariants, known quirks, and roadmap state so future sessions never lose context.

- **Working Title**: Project Warpdrift (`project-warpdrift`)
- **Repository**: `https://github.com/chenn19I/Carts-X` (branch: `main`)
- **Current Version**: `v1.4.0` (*3D CC0 Fleet, Animated Pilots & UI Glossy Overhaul*)
- **Visual & Audio IP Policy**: **100% Legal Original + CC0 1.0 Public Domain Pipeline** — Zero copyrighted Nintendo / *Mario Kart* / SEGA / Sonic Retro / GameBanana / Spriters Resource / AlphaCoders assets, logos, or names are distributed. Combines **verified CC0 1.0 KenneyNL** `.glb` models (expanded with **40 texture-embedded CC0 1.0 `.glb` assets** in v1.4.0 alongside prior v1.1–v1.3 CC0 models) + **36 verified CC0 1.0** `.ogg`/`.wav` SFX (`KenneyNL/*` & `Calinou/kenney-interface-sounds`) + **37 Original** Project Warpdrift welded `.glb` models, WebGL-rendered 3D PNG thumbnails, original key art, and an in-game `.glb`/`.gltf` uploader.
- **Tech Stack**: TypeScript `5.7.x` · Three.js `0.174.0` (`GLTFLoader` + `DRACOLoader` + `SkeletonUtils` + `GLTFExporter` + `mergeVertices` + PMREM studio IBL + `2×` MSAA EffectComposer + half-res UnrealBloomPass + dynamic DPR) · Vite `6.2.0` · Vitest `3.0.4` · Web Audio `AudioBuffer` SFX Engine + Synth Fallback · Broadcast Commentator (Web Speech API + Gemini TTS + ElevenLabs TTS) · CrossWorlds Crosstalk HUD · Browser Gamepad API
- **PRD Archive Policy**: Versioned PRDs (`v0.2.md` through `v1.4.md`) are stored locally in the gitignored `docs/prd-versions/` folder (`.gitignore` excludes `docs/prd-versions/` and `PRD*.md` so versioned PRD docs never clutter the repository).

---

## 1. Architecture Map

### Root, Scripts & Public Assets
- `.gitignore`: Excludes dependencies, build outputs, local env files, `docs/prd-versions/`, `PRD*.md`, logs, test reports, and OS/IDE temp artifacts.
- `package.json`: Version `1.4.0`; scripts `dev`, `build` (`tsc --noEmit && vite build`), `preview`, `test` (`vitest run`), and `export:models` (`node scripts/export-models.mjs`).
- `scripts/fetch-cc0-fleet.mjs` & `scripts/cc0-fleet-meta.json`: Fetches, normalizes (`scale`, `offset`, `rotationY`), and texture-embeds (`Textures/colormap.png` inside BIN chunk, zero external URIs) the **40 v1.4.0 CC0 1.0 KenneyNL `.glb` models**.
- `scripts/export-models.mjs`: Exports original welded `.glb` models and writes `public/assets/models/manifest.json` indexing all **106 binary `.glb` models**.
- `public/assets/models/`: **106 binary `.glb` assets** organized across `characters/`, `karts/`, `tires/`, `gliders/`, `items/`, `props/`, `manifest.json`, and `LICENSE.md` (`Section 1B` documents the 40 v1.4.0 CC0 models).
- `public/assets/thumbnails/`: WebGL-rendered `256×256` transparent PNG thumbnails (including **40 newly rendered v1.4.0 CC0 thumbnails** for `cc0_pilot_*`, `cc0_kart_*`, `cc0_wheel_*`, `cc0_item_*`, and stadium/biome `*_cc0` props).
- `public/assets/ui/hero_keyart.png`: Regenerated original 16:9 arcade racing key art banner.
- `public/assets/audio/`: **36 verified CC0 1.0 `.ogg`/`.wav` sound effects** inside `sfx/` indexed by `manifest.json` and documented in `LICENSE.md`.

### Data Layer (`src/data/`)
- `src/data/assets.ts`: Vite `BASE_URL`-safe visual manifest (`WORLD_ART_ASSETS`, `RACER_PORTRAIT_ASSETS`, `VEHICLE_THUMB_ASSETS` mapped to `cc0_kart_*.png`, `WHEEL_THUMB_ASSETS` mapped to `cc0_wheel_*.png`, `WING_THUMB_ASSETS`, `getModelThumbUrl`, `UI_ASSETS`).
- `src/data/cc0Defaults.ts`: Default CC0 rig mappings (`DEFAULT_CC0_CHARACTER_MODELS`, `DEFAULT_CC0_KART_MODELS` with per-cockpit `driverPos`/`driverScale`/`hideDriver`, and `DEFAULT_CC0_TIRE_MODELS`).
- `src/data/characters.ts` & `src/data/vehicles.ts`: **10 playable original characters** + **15 distinct vehicles** (each summing strictly to 28 stat points with zero-sum Wheels/Wings rigs and 15 unique abilities).
- `src/data/tracks.ts`: **6 redesigned ~2-minute grand circuits** (`5,794–6,141 m` each, 31–33 waypoints, straight start/ramp0 `|curvature| < 0.002`, `forkA`/`forkB` within `±1.2%`, 15 boost pads, 9 glider ramps, 10 item rows, 14 fragmen arcs, 12 hazards per track).
- `src/data/dimensions.ts`, `src/data/items.ts`, `src/data/lenses.ts`, `src/data/i18n.ts`: 7 dimensions, 12 items, 12 Lenses, complete `en` & `id` i18n copy.

### Game Simulation, Audio, Commentator, Crosstalk & 3D Engine (`src/game/`)
- `src/main.ts`: App bootstrap, exposes `window.__gameEngine = engine` debug interface for automated E2E inspection, URL showcase/modal routing (`?showcase=`, `?models=1`, `?commentator=1`, `?cc0=`).
- `src/game/types.ts` & `src/game/storage.ts`: `STORAGE_KEY = 'warpdrift_v12_progress'`, `steerAssist` defaults `false`, `overdriveJustPressed` on `RacerInput`, and `airTrickCount`, `airTrickCooldown`, `overdriveCharge`, `overdriveTimer` on `RacerState`.
- `src/game/spline.ts`: `TrackGeometryModel` (`sampleCount = 2000`) for meter-resolution curvature & road basis sampling across 6 km circuits.
- `src/game/physics.ts` & `src/game/ai.ts`: True manual cornering (`steerAssist: false`), Frenet `arcMetric`, manual yaw (`1.90` drift / `1.92` normal, `maxHeading = 1.45`), brake-drift tightening (`1.24×` yaw, `-16 * dt`), non-auto-turning wall-scrape, 3× Multi-Trick air stunts, and Cross-Boost Overdrive.
- `src/game/itemSystem.ts`: Fixed `kait_tarik` backward wrap across start/finish line; `ProjectileHitEvent` with optional 5th `onHit` callback.
- `src/game/crosstalk.ts` & `src/game/commentator.ts`: Live CrossWorlds-style radio dialogue (`CrosstalkManager`) and Gemini / ElevenLabs / Browser Web Speech commentator (`RaceCommentator`).
- `src/game/modelLoader.ts`: Two-wave `preloadCore()` (`priorityWave` + `districtWave` updated for v1.4.0 CC0 defaults & stadium props), `preferredClipNames` case-insensitive clip matching, and `envMapIntensity` (`0.85` / `0.72`) material tuning.
- `src/game/audio.ts` & `src/game/gamepad.ts`: 36 CC0 SFX preloader + synth fallback, `LB`/`L3` Overdrive mapping, `RB`/`X` Drift/Trick.
- `src/game/world.ts`, `src/game/meshes.ts`, `src/game/engine.ts`:
  - `world.ts`: Brighter arena lighting (`hemiLight: 0.78 / 1.18`, `sunLight: 1.65 / 1.98`) + v1.4.0 CC0 stadium props (`grandstand_covered_cc0`, `grandstand_cc0`, `pits_garage_cc0`, `racing_billboard_cc0`, `overhead_lights_cc0`, `flag_checkers_cc0`, `banner_tower_red_cc0`, `banner_tower_green_cc0`, `space_crystal_cc0`, `space_dish_cc0`) and `cc0_item_coin_gold` track pickups.
  - `meshes.ts`: Defaults Showroom and race rigs to animated `cc0_pilot_*` + `cc0_kart_*` + `cc0_wheel_*`, hides built-in `character` child nodes on `kart-oo*` hulls, detects `wheel-fl`/`wheelFrontLeft`/`wheel-front-left` wheel nodes, and suppresses external wheels on hover `cc0_kart_quantumnova`.
  - `engine.ts`: Clean Return-to-Menu teardown (`comingFromRace`, `isShowroomStageBuilt`), preloads Showroom active pilot/kart/tire and all 6 race participants' GLBs in `startRace`, debounced `glbRefreshTimer` (`180 ms`), `wallDt` countdown stepping, and `getDebugState()`.

### UI Layer (`src/ui/` & `src/style.css`)
- `src/ui/icons.ts` & `src/style.css`: Multi-layer gradient + outline glossy SVGs for all 12 items, metallic bevel sheen on `.prism-panel`, card framing on `.part-thumb-frame.kart`.
- `src/ui/HudController.ts`: Bottom-left `.crosstalk-card`, top-left `.rival-gap-strip`, top-center `.corner-warning-banner`, bottom-right `.overdrive-bar-row`, split-screen safe `.commentator-ticker`.
- `src/ui/MenuController.ts`: `isEquipped` matches `DEFAULT_CC0_*` defaults, eager-loads `.model-thumb-img` thumbnails (removed `loading="lazy"`), `Escape` isolation, `lastModelsModalKey` guard, `formatDurationMMSS`.

### Test Suite (`tests/`)
- `tests/voting.test.ts`, `tests/spline.test.ts`, `tests/items.test.ts`, `tests/physics.test.ts`, `tests/modelLoader.test.ts` (`>= 106` models + v1.4.0 CC0 entries), `tests/commentator.test.ts`, and `tests/crosstalk.test.ts`.

---

## 2. Non-Negotiable Invariants
1. **Strict IP & Licensing Compliance**: Only distribute **100% Original** Warpdrift assets or verified **CC0 1.0 Public Domain** packs (`KenneyNL`, `Calinou/kenney-interface-sounds`). Never scrape or redistribute *Mario Kart* / Nintendo / SEGA / Sonic Retro / GameBanana / Spriters Resource / AlphaCoders assets.
2. **Never Commit API Keys or PRDs**: Gemini & ElevenLabs API keys live strictly in browser `localStorage`; `docs/prd-versions/` and `PRD*.md` stay gitignored.
3. **True Manual Cornering & Non-Auto-Turning Wall Scrape**: `createDefaultSettings().steerAssist` must remain `false`; barrier scraping slows speed via `wallDragRate` without flipping `headingOffset` inward to auto-steer corners.
4. **Return-to-Menu Lifecycle Cleanup**: Leaving a race (Solo, Split-Screen, or `?showcase=race`) must clear racers, track children, voting state, scissor/viewport, and HUD before rebuilding the Showroom stage (`isShowroomStageBuilt = true`, `trackChildren === 0`, `racerCount === 0`).
5. **28-Point Vehicle Rig & Shared GLB Template Disposal Contract**: All rigs sum to 28 with zero-sum parts; never dispose `userData.sharedTemplateAsset = true` subtrees, and keep `Textures/colormap.png` embedded inside CC0 `.glb` BIN chunks (`zero` external image URIs).

---

## 3. Changelog
- **v0.2–v1.0.0**: Core engine, CrossWorlds visual/gameplay polish, hard guardrail boundaries, glider ramps, matte-fabric/rubber PBR materials.
- **v1.1.0**: Modular GLB pipeline (`52` GLBs, `42` thumbnails, `3D MODEL LIBRARY` modal + `.glb` uploader).
- **v1.2.0**: `steerAssist: false` default, 6 circuits (`~5.8–6.1 km`, `2,000`-sample splines), `14` CC0 props (`66` total GLBs + `56` thumbnails), `36` CC0 SFX, Broadcast Race Commentator.
- **v1.3.0**: Return-to-Menu 3D Showroom lifecycle fix, non-auto-turning barrier scrape drag, brake-drift tightening, Frenet `arcMetric`, 3× Multi-Trick air stunts, Cross-Boost Overdrive, `.crosstalk-card`, Rival Proximity Strip, Sharp Corner Warning.
- **v1.4.0 (*3D CC0 Fleet, Animated Pilots & UI Glossy Overhaul*)**:
  - Added **40 texture-embedded CC0 1.0 KenneyNL `.glb` models** (`10` animated pilots, `15` karts, `3` wheels, `2` items, `10` stadium/biome props) bringing the manifest to **106 GLB models** (`scripts/fetch-cc0-fleet.mjs`, `scripts/cc0-fleet-meta.json`, `public/assets/models/LICENSE.md` Section 1B).
  - Rendered **40 transparent `256×256` 3D PNG thumbnails** and wired **Machines & Parts** + **3D Models Library** UI (`src/data/assets.ts`, `src/ui/MenuController.ts`).
  - Wired animated CC0 pilots, karts, and wheels as Showroom and race defaults (`src/data/cc0Defaults.ts`, `src/game/meshes.ts`, `src/game/modelLoader.ts`, `src/game/engine.ts`).
  - Upgraded stadium trackside props, pickups (`cc0_item_coin_gold`), arena lighting (`hemiLight: 0.78 / 1.18`, `sunLight: 1.65 / 1.98`), regenerated original 16:9 `hero_keyart.png`, multi-layer gradient + outline 12-item SVGs (`src/ui/icons.ts`), and metallic `.prism-panel` bevel sheen (`src/style.css`).
