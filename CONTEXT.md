# Project Context — Project Warpdrift (`Cart-X`)

> **READ THIS FIRST IN EVERY SESSION & UPDATE BEFORE PUSHING!**
> This file preserves architectural decisions, invariants, known quirks, and roadmap state so future sessions never lose context.

- **Working Title**: Project Warpdrift (`project-warpdrift`)
- **Repository**: `https://github.com/chenn19I/Cart-X` (branch: `main`)
- **Current Version**: `v0.9.0` (*CrossWorlds Definitive*)
- **Visual Direction**: **CrossWorlds Definitive** (100% English arcade broadcast UI + `public/assets/` visual pack + studio HDR IBL `PMREMGenerator` + clearcoat PBR cars with steering dash, brake rotors & aero diffusers + bump-mapped wet asphalt + start-straight Spectator Grandstands & Course Jumbotron Billboards + half-res bloom & dynamic DPR smoothness pipeline)
- **Tech Stack**: TypeScript `5.7.x` · Three.js `0.174.0` (WebGL + PMREM studio IBL + 2× MSAA EffectComposer + half-res UnrealBloomPass + dynamic DPR + custom GLSL shaders) · Vite `6.2.0` · Vitest `3.0.4` · Procedural Web Audio Synth · Browser Gamepad API
- **PRD Archive Policy**: Versioned PRDs (`v0.2.md` through `v0.9.md`) are stored locally in the gitignored `docs/prd-versions/` folder (`.gitignore` excludes `docs/prd-versions/` and `PRD*.md` so versioned PRD docs never clutter the repository root).

---

## 1. Architecture Map

### Root & Public Assets
- `.gitignore`: Excludes dependencies, build outputs, local env files, `docs/prd-versions/`, `PRD*.md`, logs, test reports, and OS/IDE temp artifacts.
- `index.html`: App shell (`<html lang="en">`, `Project Warpdrift v0.9 — CrossWorlds Arcade Racer`) + Google Fonts (`Barlow Condensed`, `Plus Jakarta Sans`, `JetBrains Mono`) with system fallbacks.
- `package.json`: Version `0.9.0`; scripts `dev`, `build` (`tsc --noEmit && vite build`), `preview`, `test` (`vitest run`).
- `play.bat`: Windows one-click launcher (`dist/` static server on `:4173` or Vite dev server on `:5173`).
- `public/assets/`: Organized binary visual pack served under `${BASE}assets/`:
  - `worlds/*.png` (`512×288` for all 6 courses: `lembah_prisma`, `kaldera_cermin`, `menara_spektrum`, `gua_kristal`, `terumbu_cahaya`, `observatorium_bintang`)
  - `racers/*.png` (`256×256` portraits for all 10 racers: 8 AI-generated portraits + 2 high-detail 3D WebGL engine portraits for `raka` & `lintang`)
  - `ui/hero_keyart.png` (`960×540` 3D engine key art for Championship Results banner) & `ui/travel_ring_flare.png` (Travel Ring icon for Voting strip)
- `CONTEXT.md`: Persistent session memory (always read first and keep updated).
- `README.md`: Developer & player overview, controls, URL showcase hooks.

### Data Layer (`src/data/`) — Data-Driven, Ready for Unity `ScriptableObject`/JSON Export
- `src/data/assets.ts`: Vite `BASE_URL`-safe manifest exporting `WORLD_ART_ASSETS`, `RACER_PORTRAIT_ASSETS`, and `UI_ASSETS`.
- `src/data/characters.ts`: **10 playable character IDs** (`ratri`, `bayu`, `kirana`, `tala`, `gema`, `odo`, `surya`, `nirmala`, `raka`, `lintang`), each with `defaultVehicle` and distinct 3D silhouette key, plus `VEHICLE_ARCHETYPES` (`computeEffectiveStats`), and 3-part Vehicle Rig definitions (`WHEEL_PARTS`, `WING_PARTS`, `TRIM_PALETTES`, `resolveRigColors`).
- `src/data/vehicles.ts`: **15 distinct vehicles (`VEHICLES`, `VEHICLE_LIST`, `DEFAULT_VEHICLE_ID`)** decoupled from characters, mapping 1:1 to **15 unique gameplay abilities (`VehicleAbilityId`)**, strictly summing to **28 stat points** via `computeVehicleStats`.
- `src/data/dimensions.ts`: 7 dimensions (`base` + `kawah`, `glasir`, `lumut`, `hampa`, `fatamorgana`, `sirkuit`) with saturated spectral palettes, Okabe-Ito overrides, mutators, tunnel motifs, BPM & pentatonic scales.
- `src/data/tracks.ts`: **Full 6-Track Lite Roster & 2 Grand Prix Cups (`GRAND_PRIX_CUPS`)**:
  - *Prism Cup*: `lembah_prisma`, `kaldera_cermin`, `menara_spektrum`
  - *Horizon Cup*: `gua_kristal`, `terumbu_cahaya`, `observatorium_bintang`
- `src/data/items.ts`: **All 12 PRD items** (`cermin_prisma`, `magnet_fragmen`, `kabut_spektrum`, `petir_dimensi` + core 8), Okabe-Ito colors, strong-item flags.
- `src/data/lenses.ts`: 12 Lenses across 3 slots (`laju`, `tempur`, `spektrum`), 3 tiers (`redup`, `terang`, `berkilau`), Lumen costs (`120` / `280`).
- `src/data/i18n.ts`: Clean **100% English runtime UI dictionary** (`TRANSLATIONS.en` primary, plus preserved `TRANSLATIONS.id` schema parity for unit tests), `v0.9 · CrossWorlds Definitive`, English class archetypes (`Speed`, `Accel`, `Handling`, `Power`, `Boost`), `stalePopLabel`, `Arena: Shard Rush`, `Prime World`, `TRAVEL GATE VOTE`, and English item/callout strings.

### Game Simulation & 3D Engine (`src/game/`)
- `src/game/types.ts`, `src/game/spline.ts`, `src/game/physics.ts`, `src/game/itemSystem.ts`, `src/game/voting.ts`, `src/game/ai.ts`, `src/game/gamepad.ts`, `src/game/audio.ts`, `src/game/vfx.ts`: 60 Hz deterministic simulation, $C^1$ forks, 12 items, weighted Travel Gate voting, AI profiles, Gamepad API, 4-state Web Audio synthesizer, zero-GC `PrismParticlePool` (`InstancedMesh`).
- `src/game/storage.ts`: `localStorage` persistence (`STORAGE_KEY = 'warpdrift_v09_progress'`, `createDefaultSettings()` & `loadProgress()` force `language: 'en'`, preserving backward key compatibility on load if needed).
- `src/game/shaders.ts`: Procedural `createStudioEnvironmentMap(renderer)`, `createAsphaltRoadTextures()` now generating diffuse + roughness + **`bumpMap`**, `createCheckeredTexture()`, `createShieldBubbleMaterial()`, `createPrismRoadMaterial()` (`bumpScale: 0.04`), terrain rim shader, Golden Travel Ring portal shader, sky dome, water, boost/hazard, warp tunnel, speed lines, and `createUnderglowTexture`.
- `src/game/meshes.ts`: Smooth-normal-preserving `mergeColoredParts()` vehicles & drivers enriched with zero-extra-draw-call micro-details: steering column digital LED dash display, ventilated wheel brake rotors + caliper blocks + lug glow, checkered front nose inlay, chin winglet LED tips, 5 rear diffuser strakes, helmet chin-bar & glossy visor brow rim, and suit V-chevron chest stripes.
- `src/game/world.ts`: `RaceWorld3D` loading `WORLD_ART_ASSETS` into **2 Course Jumbotron Billboards** flanking `buildPrismaGate` alongside **Start-Straight Spectator Grandstands** (`s=20` & `s=48`), `3.5m` throttled `lastShadowFocus` sun shadow snapping, single-draw-call merged shard pickups (`fragCombinedGeo`), smooth terrain `groundGeo` normals before `toNonIndexed()`, zero shadow-casting overhead on item boxes/viaducts/pylons, shared `propMat` on Showroom columns & item outer cubes, and complete cleanup of `bumpMap` & billboard textures/materials inside `clearTrack()`.
- `src/game/engine.ts`: `GameEngine` featuring half-resolution `UnrealBloomPass` resized in `onResize()`, `samples: 2` MSAA target, EMA dynamic resolution scaler **`adaptiveScale`** (`0.72`–`1.0`, reset to `1.0` on `startRace()`), zero-allocation `sortedRacers` placement sort in `fixedStep()`, and direct `renderer.render()` fast path in `renderMenuPreview()` & `renderRace()` when quality is `'low'` or (`!bloomPass.enabled && boostIntensity < 0.05`).

### UI Layer (`src/ui/` & `src/style.css`)
- `src/ui/icons.ts`: Custom SVG badges (`CROSSWORLDS // V0.9`), Dimension/Lens/Item/UI icons, `renderVehicleSilhouette`, `renderStatRadarSvg`, plus exported vector helpers kept for test validation.
- `src/ui/HudController.ts`: Zero-`innerHTML`-churn English HUD rendering racer portrait (`driverAvatar` synced via `RACER_PORTRAIT_ASSETS`) beside `driverTag`, `UI_ASSETS.travelRingFlare` inside `updateVotingStrip()`, HDR speedometer gauge, minimap, and F3 telemetry.
- `src/ui/MenuController.ts`: 100% English 4-tab Garage (`t('en')`, `ID → EN` toggle removed), displaying `WORLD_ART_ASSETS` course photos, `RACER_PORTRAIT_ASSETS` across Driver cards/P2 cards/Hero Dossier/Podium, `UI_ASSETS.heroKeyArt` banner in Championship Results, localized `tr.archetypes[...]` badges & filters, `tr.results.stalePopLabel`, and `CrossWorlds Definitive v0.9` footer.
- `src/style.css`: CrossWorlds broadcast styles with live `backdrop-filter: blur(...)` removed from `.cw-frame`, `.menu-topbar`, and `.prism-panel` for smooth frame times, plus `.world-art-img`, `.racer-portrait-frame` (`.hero` / `.podium`), `.hud-driver-avatar`, `.vote-ring-icon`, and `.results-hero-banner`.
- `src/main.ts`: App bootstrap, UI click audio wiring, and URL showcase hooks.

### Test Suite (`tests/`)
- `tests/spline.test.ts`, `tests/voting.test.ts`, `tests/items.test.ts`: Track geometry, voting, and 12-item verification.
- `tests/physics.test.ts`: 20 total tests across the 4 suites, including `v0.9` English defaults (`createDefaultSettings().language === 'en'`, zero Indonesian archetype labels in EN) and full `WORLD_ART_ASSETS` (6 worlds), `RACER_PORTRAIT_ASSETS` (10 racers), and `UI_ASSETS` coverage.

---

## 2. Non-Negotiable Invariants
1. **Strict 28-Point Vehicle & Rig Budget**: Every vehicle in `VEHICLES` (all 15) and every archetype in `VEHICLE_ARCHETYPES` sums to `28`. All `WHEEL_PARTS` and `WING_PARTS` stat modifiers must be strictly zero-sum.
2. **10-Driver & 15-Unique-Ability Roster Integrity**: `CHARACTER_LIST` contains 10 characters whose `defaultVehicle` resolves in `VEHICLES`; `VEHICLE_LIST` contains 15 vehicles mapping 1:1 to 15 unique `VehicleAbilityId`s; race grids stay capped at **6 slots**. Display names come cleanly from `getCharacterName('en', charId)`.
3. **100% English Runtime UI & Clean `public/assets/`**: Keep UI strictly in English; keep binary visual assets exclusively in `public/assets/` mapped through `src/data/assets.ts`, without redistributing third-party trademarked/copyrighted files.
4. **Repo PRD Archive Policy**: Never commit `PRD*.md` or `docs/prd-versions/` to Git; keep versioned PRDs locally inside `docs/prd-versions/`.
5. **Fork $C^1$ Continuity & ±10% Length**: `forkA` and `forkB` on every track must use `sin²(πu)` and remain within `±10%` of `mainSpline.totalLength` (enforced by `tests/spline.test.ts`).
6. **Three.js Smooth Normals & Disposal Contracts**: Compute vertex normals on indexed geometry **before** converting to non-indexed (`toNonIndexed()`). Distinct `onBeforeCompile` materials need unique `customProgramCacheKey()` values. Track-allocated textures (`bumpMap`, `billboardTexs`, `billboardMats`) must always dispose inside `clearTrack()`, while constructor-allocated persistent geometries stay outside `disposableGeos`.
7. **Zero Per-Frame Garbage & Smooth UI Compositing**: Reuse scratch objects and `sortedRacers` arrays; never allocate/rewrite `innerHTML` per frame in HUDs, and avoid expensive `backdrop-filter: blur(...)` on HUD/menu overlay containers.
8. **Windows Tooling Note**: On this machine, `pnpm`, `git add/commit`, and `git push` require `BypassSandbox: true`; PowerShell requires `;` rather than `&&`. Headless Edge screenshots run reliably via CDP (`Page.captureScreenshot`) rather than `--virtual-time-budget`.

---

## 3. Changelog
- **v0.2–v0.5**: Progressive builds from Lite PRD through WebGL Vertical Slice (`v0.3`), Hero Garage & 3-part Rig (`v0.4`), and complete 6-track Lite + 12 items + `gate_dash` + Prism Launch + Gamepad + Quality Presets (`v0.5`).
- **v0.6 (*Prisma Overdrive*)**: Expanded to 10 characters × 15 vehicles with 15 unique gameplay abilities, `PrismParticlePool` VFX, 6 animated worlds, 4-state adaptive arena audio, and 4-tab Garage.
- **v0.7 (*Chromatic Apex*)**: Moved PRDs to gitignored `docs/prd-versions/`, renamed 10 drivers to non-cliché English names, added `Prisma Lit v3`, Motorsport Prism Atelier UI, 5-axis radar, and 3-column podium.
- **v0.8 (*CrossWorlds Overdrive*)**: Rebuilt UI & 3D stage to eliminate "AI slop" styling with SEGA CrossWorlds broadcast frames, HDR Studio IBL, smooth vertex normals, Golden Travel Ring portals, Fresnel shields, clearcoat car paint, streamlined Showroom dock, and HDR speedometer gauge.
- **v0.9 (*CrossWorlds Definitive*)**:
  - Generated & optimized bespoke visual asset pack in `public/assets/` (`worlds/`, `racers/`, `ui/`) wired via `src/data/assets.ts` into World Select, Driver Roster, Hero Dossier, Podium Results, HUD Driver Chip, Travel Gate Vote header, and live 3D **Course Jumbotron Billboards**.
  - Standardized 100% English runtime UI & storage (`warpdrift_v09_progress`, removed `ID → EN` switcher, replaced lingering Indonesian labels/terms).
  - Engineered GPU/CPU smoothness upgrades: half-res `UnrealBloomPass`, `2×` MSAA, EMA `adaptiveScale` dynamic DPR (`0.72`–`1.0`), direct `renderer.render()` fast path, zero-alloc placement sorting, `3.5m` throttled shadow focus, merged single-draw-call shards, smooth terrain normals, and zero live `backdrop-filter` blur.
  - Added 3D craft detail: road `bumpMap`, ventilated brake rotors/calipers, steering dash display, checkered front inlay, winglets, 5-strake diffusers, helmet chin-bar/brow rim, suit V-chevrons, and Start-Straight Spectator Grandstands.

---

## 4. Next Roadmap / Backlog (For v1.0+)
1. **3–4 Player Local Split-Screen**: Extend viewport partitioning and gamepad slots `0..3` with automatic Low-preset quadrant scaling.
2. **Custom Keybind & Gamepad Remapper**: Interactive binding editor persisted inside `AccessibilitySettings`.
3. **Showroom Photo Mode & Slow-Mo Replay Buffer**: Instant PNG snapshot export & lap highlight playback.
4. **Online Relay Lobby & Deterministic Snapshot Prototype**: WebRTC/WebSocket 8-player lobby proof-of-concept.
5. **Unity 6 + URP JSON Export Pipeline**: CLI script converting `src/data/*.ts` directly to Unity `ScriptableObject` JSON bundles.
