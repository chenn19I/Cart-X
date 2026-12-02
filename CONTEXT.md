# Project Context — Project Warpdrift (`Cart-X`)

> **READ THIS FIRST IN EVERY SESSION & UPDATE BEFORE PUSHING!**
> This file preserves architectural decisions, invariants, known quirks, and roadmap state so future sessions never lose context.

- **Working Title**: Project Warpdrift (`project-warpdrift`)
- **Repository**: `https://github.com/chenn19I/Carts-X` (branch: `main`)
- **Current Version**: `v1.3.0` (*Manual Cornering Physics, Return-to-Menu Fix, Cross-Boost Overdrive & Crosstalk HUD*)
- **Visual & Audio IP Policy**: **100% Legal Original + CC0 1.0 Public Domain Pipeline** — Zero copyrighted Nintendo / *Mario Kart* / SEGA / Sonic Retro / GameBanana / Spriters Resource / AlphaCoders assets, logos, or names are distributed. Combines **29 verified CC0 1.0 KenneyNL** `.glb` models + **36 verified CC0 1.0** `.ogg`/`.wav` SFX (`KenneyNL/*` & `Calinou/kenney-interface-sounds`) alongside **37 Original** Project Warpdrift welded `.glb` models, rendered 3D PNG thumbnails, and an in-game `.glb`/`.gltf` uploader.
- **Tech Stack**: TypeScript `5.7.x` · Three.js `0.174.0` (`GLTFLoader` + `DRACOLoader` + `SkeletonUtils` + `GLTFExporter` + `mergeVertices` + PMREM studio IBL + `2×` MSAA EffectComposer + half-res UnrealBloomPass + dynamic DPR) · Vite `6.2.0` · Vitest `3.0.4` · Web Audio `AudioBuffer` SFX Engine + Synth Fallback · Broadcast Commentator (Web Speech API + Gemini TTS + ElevenLabs TTS) · CrossWorlds Crosstalk HUD · Browser Gamepad API
- **PRD Archive Policy**: Versioned PRDs (`v0.2.md` through `v1.3.md`) are stored locally in the gitignored `docs/prd-versions/` folder (`.gitignore` excludes `docs/prd-versions/` and `PRD*.md` so versioned PRD docs never clutter the repository).

---

## 1. Architecture Map

### Root, Scripts & Public Assets
- `.gitignore`: Excludes dependencies, build outputs, local env files, `docs/prd-versions/`, `PRD*.md`, logs, test reports, and OS/IDE temp artifacts.
- `package.json`: Version `1.3.0`; scripts `dev`, `build` (`tsc --noEmit && vite build`), `preview`, `test` (`vitest run`), and `export:models` (`node scripts/export-models.mjs`).
- `scripts/export-models.mjs`: Exports all 37 original welded `.glb` models and writes `public/assets/models/manifest.json` indexing all **66 binary `.glb` models**.
- `public/assets/models/`: **66 binary `.glb` assets** organized across `characters/`, `karts/`, `tires/`, `gliders/`, `items/`, `props/`, `manifest.json`, and `LICENSE.md`.
- `public/assets/thumbnails/`: **56 WebGL-rendered `256×256` transparent PNG thumbnails** (`characters/kenney_character_cc0.png`, 20 `karts/`, 3 `tires/`, 3 `gliders/`, 6 `items/`, 23 `props/`).
- `public/assets/audio/`: **36 verified CC0 1.0 `.ogg`/`.wav` sound effects** inside `sfx/` indexed by `manifest.json` and documented in `LICENSE.md`.

### Data Layer (`src/data/`)
- `src/data/assets.ts`: Vite `BASE_URL`-safe visual manifest (`WORLD_ART_ASSETS`, `RACER_PORTRAIT_ASSETS`, `VEHICLE_THUMB_ASSETS`, `WHEEL_THUMB_ASSETS`, `WING_THUMB_ASSETS`, `getModelThumbUrl`, `UI_ASSETS`).
- `src/data/characters.ts` & `src/data/vehicles.ts`: **10 playable original characters** + **15 distinct vehicles** (each summing strictly to 28 stat points with zero-sum Wheels/Wings rigs and 15 unique abilities).
- `src/data/tracks.ts`: **6 redesigned ~2-minute grand circuits** (`5,794–6,141 m` each, 31–33 waypoints, straight start/ramp0 `|curvature| < 0.002`, `forkA`/`forkB` within `±1.2%`, 15 boost pads, 9 glider ramps, 10 item rows, 14 fragmen arcs, 12 hazards per track).
- `src/data/dimensions.ts`, `src/data/items.ts`, `src/data/lenses.ts`, `src/data/i18n.ts`: 7 dimensions, 12 items, 12 Lenses, complete `en` & `id` i18n copy including `overdrive`, `overdriveReady`, `sharpLeft`, `sharpRight`, callouts, and `Q`/`LB` Overdrive controls help.

### Game Simulation, Audio, Commentator, Crosstalk & 3D Engine (`src/game/`)
- `src/main.ts`: App bootstrap, exposes `window.__gameEngine = engine` debug interface for automated E2E inspection, URL showcase/modal routing (`?showcase=`, `?models=1`, `?commentator=1`, `?cc0=`).
- `src/game/types.ts` & `src/game/storage.ts`: `STORAGE_KEY = 'warpdrift_v12_progress'`, `steerAssist` defaults `false`, added `overdriveJustPressed` on `RacerInput` and `airTrickCount`, `airTrickCooldown`, `overdriveCharge`, `overdriveTimer` on `RacerState`.
- `src/game/spline.ts`: `TrackGeometryModel` (`sampleCount = 2000`) for meter-resolution curvature & road basis sampling across 6 km circuits.
- `src/game/physics.ts` & `src/game/ai.ts`: True manual cornering (`steerAssist: false`), Frenet `arcMetric`, manual yaw (`1.90` drift / `1.92` normal, `maxHeading = 1.45`), brake-drift tightening (`1.24×` yaw, `-16 * dt`), non-auto-turning wall-scrape (`!wasAtBarrier` impact + continuous `(18 + speed * wallDragRate) * dt` without flipping `headingOffset` inward or aborting active drifts), 3× Multi-Trick air stunts (`airTrickCount`), and Cross-Boost Overdrive charging & activation (`overdriveActivated`); AI uses feedforward inverse steering + 2× air tricks + straightaway Overdrive.
- `src/game/itemSystem.ts`: Fixed `kait_tarik` backward wrap across track start/finish line; exported `ProjectileHitEvent` with optional 5th `onHit` callback on `stepProjectiles` preserving boolean return.
- `src/game/crosstalk.ts`: `CrosstalkManager` managing 12 prioritized radio events across all 10 characters with rival-aware placeholders, priority overrides, cooldowns, and countdown anchor helper `extendActive()`.
- `src/game/commentator.ts`: `RaceCommentator` with multi-variant broadcast scripts including `overdrive_surge`, Gemini/ElevenLabs/Browser TTS, broadcast radio filter chain, `extendCaption()` countdown anchor, and readable caption visibility (`min 4800 ms` hold after speech ends).
- `src/game/modelLoader.ts`: Two-wave `preloadCore()` (`priorityWave` items + trackside props -> background `districtWave`), started asynchronously after `init()` in `GameEngine`.
- `src/game/audio.ts`: 36 CC0 `.ogg`/`.wav` SFX preloader + procedural synth fallback + `setMusicState` early-return idempotency + immediate gain application inside `ensureAmbienceLoop()`.
- `src/game/gamepad.ts`: Maps Overdrive (`overdriveJustPressed`) to `LB`/`L3` (`buttons[4]`/`[10]`), leaving `RB`/`X` (`buttons[5]`/`[2]`) on Drift/Trick.
- `src/game/world.ts`, `src/game/meshes.ts`, `src/game/engine.ts`:
  - `world.ts`: Exposed `isShowroomVisible()` and `getTrackChildCount()`.
  - `meshes.ts`: Forward-flip on 2nd air trick, 2× barrel roll on 3rd air trick, gold Overdrive trails/flames/ability ring.
  - `engine.ts`: Fixed Return-to-Menu (`comingFromRace`, `isShowroomStageBuilt`, full racer/track/config/voting/input clearing, split-screen scissor/viewport reset), debounced `glbRefreshTimer` (`180 ms`), `wallDt` countdown stepping (`Math.min(0.35, wallDt)` so low-FPS countdowns never stall), `extendActive`/`extendCaption` during countdown, camera heading follow (`0.58`/`0.78`), `+5` FOV kick, and `getDebugState()`.

### UI Layer (`src/ui/` & `src/style.css`)
- `src/ui/HudController.ts` & `src/style.css`: Fixed Split-Screen `.commentator-ticker` null safety + removed duplicate split refs; added bottom-left `.crosstalk-card` (flex column above minimap), top-left `.rival-gap-strip`, top-center `.corner-warning-banner`, and bottom-right `.overdrive-bar-row`.
- `src/ui/MenuController.ts`: Fixed `Escape` modal propagation (`stopImmediatePropagation`), modal flag resets inside `showMenu()`, `lastModelsModalKey` subscription guard preventing DOM thrashing on `?models=1`, and `formatDurationMMSS(sec)` for `>= 60 s` times.

### Test Suite (`tests/`)
- `tests/voting.test.ts`, `tests/spline.test.ts`, `tests/items.test.ts`, `tests/physics.test.ts`, `tests/modelLoader.test.ts`, `tests/commentator.test.ts`, and `tests/crosstalk.test.ts` (**7 test files / 33 tests passed**).

---

## 2. Non-Negotiable Invariants
1. **Strict IP & Licensing Compliance**: Only distribute **100% Original** Warpdrift assets or verified **CC0 1.0 Public Domain** packs (`KenneyNL`, `Calinou/kenney-interface-sounds`). Never scrape or redistribute *Mario Kart* / Nintendo / SEGA / Sonic Retro / GameBanana / Spriters Resource / AlphaCoders assets.
2. **Never Commit API Keys or PRDs**: Gemini & ElevenLabs API keys live strictly in browser `localStorage`; `docs/prd-versions/` and `PRD*.md` stay gitignored.
3. **True Manual Cornering & Non-Auto-Turning Wall Scrape**: `createDefaultSettings().steerAssist` must remain `false`; barrier scraping slows speed via `wallDragRate` without flipping `headingOffset` inward to auto-steer corners.
4. **Return-to-Menu Lifecycle Cleanup**: Leaving a race (Solo, Split-Screen, or `?showcase=race`) must clear racers, track children, voting state, scissor/viewport, and HUD before rebuilding the Showroom stage (`isShowroomStageBuilt = true`, `trackChildren === 0`, `racerCount === 0`).
5. **28-Point Vehicle Rig & Shared GLB Template Disposal Contract**: All rigs sum to 28 with zero-sum parts; never dispose `userData.sharedTemplateAsset = true` subtrees.

---

## 3. Changelog
- **v0.2–v1.0.0**: Core engine, CrossWorlds visual/gameplay polish, hard guardrail boundaries, glider ramps, matte-fabric/rubber PBR materials.
- **v1.1.0**: Modular GLB pipeline (`52` GLBs, `42` thumbnails, `3D MODEL LIBRARY` modal + `.glb` uploader).
- **v1.2.0 (*Grand Circuit, True Physics, CC0 SFX & AI Commentator*)**: `steerAssist: false` default, 6 circuits (`~5.8–6.1 km`, `2,000`-sample splines), `14` new CC0 world `.glb` props (`66` total GLBs + `56` thumbnails), `36` CC0 SFX, Broadcast Race Commentator (Browser/Gemini/ElevenLabs).
- **v1.3.0 (*Manual Cornering Physics, Return-to-Menu Fix, Cross-Boost Overdrive & Crosstalk HUD*)**:
  - Fixed Return-to-Menu 3D Showroom transition from Solo Pause/Results, 2P Split-Screen, and `?showcase=race` + scissor/viewport restore.
  - Upgraded physics with non-auto-turning barrier scrape drag, brake-drift tightening, Frenet `arcMetric`, 3× Multi-Trick air stunts, and Cross-Boost Overdrive (`[Q]` / `LB`).
  - Added CrossWorlds-style `.crosstalk-card`, top-left Rival Proximity Strip, top-center Sharp Corner Warning, Overdrive HUD bar, and countdown-anchored captions.
  - Fixed Split-Screen `.commentator-ticker` null-guard bug, Models modal DOM thrashing, debounced track GLB prop hydration, `kait_tarik` start-line wrap, `M:SS.dd` results formatting, and `Escape` modal propagation.
