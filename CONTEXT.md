# Project Context — Project Warpdrift (`Cart-X`)

> **READ THIS FIRST IN EVERY SESSION & UPDATE BEFORE PUSHING!**
> This file preserves architectural decisions, invariants, known quirks, and roadmap state so future sessions never lose context.

- **Working Title**: Project Warpdrift (`project-warpdrift`)
- **Repository**: `https://github.com/chenn19I/Cart-X` (branch: `main`)
- **Current Version**: `v1.0.0` (*CrossWorlds Evolution*)
- **Visual Direction**: **CrossWorlds Evolution** (100% original CrossWorlds/kart-racer-inspired arcade aesthetic — non-jelly hard-surface Formula vehicles with vulcanized treaded rubber tires, expressive matte-fabric mascot racers with sclera/iris eyes & goggles, solid continuous track guardrails, sloped 3D wedge glider ramps with glowing arches, cheering grandstand NPCs, flag marshals, broadcast blimps, Course Jumbotrons, and clean console-grade UI with zero AI-slop prose)
- **Tech Stack**: TypeScript `5.7.x` · Three.js `0.174.0` (WebGL + PMREM studio IBL + 2× MSAA EffectComposer + half-res UnrealBloomPass + dynamic DPR + custom GLSL shaders) · Vite `6.2.0` · Vitest `3.0.4` · Procedural Web Audio Synth · Browser Gamepad API
- **PRD Archive Policy**: Versioned PRDs (`v0.2.md` through `v1.0.md`) are stored locally in the gitignored `docs/prd-versions/` folder (`.gitignore` excludes `docs/prd-versions/` and `PRD*.md` so versioned PRD docs never clutter the repository).

---

## 1. Architecture Map

### Root & Public Assets
- `.gitignore`: Excludes dependencies, build outputs, local env files, `docs/prd-versions/`, `PRD*.md`, logs, test reports, and OS/IDE temp artifacts.
- `index.html`: App shell (`<html lang="en">`, `Project Warpdrift v0.9 — CrossWorlds Arcade Racer` / clean page shell) + Google Fonts (`Barlow Condensed`, `Plus Jakarta Sans`, `JetBrains Mono`) with system fallbacks.
- `package.json`: Version `1.0.0`; scripts `dev`, `build` (`tsc --noEmit && vite build`), `preview`, `test` (`vitest run`).
- `play.bat`: Windows one-click launcher (`dist/` static server on `:4173` or Vite dev server on `:5173`).
- `public/assets/`: Organized visual pack served under `${BASE}assets/` (`worlds/` 6 banners, `racers/` 10 portraits, `ui/hero_keyart.png` & `ui/travel_ring_flare.png`). `raka.png`, `lintang.png`, `observatorium_bintang.png`, and `hero_keyart.png` are custom WebGL 3D renders from our upgraded engine; the rest are bespoke AI-generated arcade artworks (no third-party copyrighted SEGA/Sonic trademarked assets redistributed).
- `CONTEXT.md` & `README.md`: Persistent architecture memory & player/developer overview.

### Data Layer (`src/data/`) — Data-Driven, Ready for Unity `ScriptableObject`/JSON Export
- `src/data/assets.ts`: Vite `BASE_URL`-safe manifest exporting `WORLD_ART_ASSETS`, `RACER_PORTRAIT_ASSETS`, and `UI_ASSETS`.
- `src/data/characters.ts`: **10 playable original characters** (`ratri`, `bayu`, `kirana`, `tala`, `gema`, `odo`, `surya`, `nirmala`, `raka`, `lintang`) + `VEHICLE_ARCHETYPES` + 3-part Vehicle Rig definitions (`WHEEL_PARTS`, `WING_PARTS`, `TRIM_PALETTES`, `resolveRigColors`).
- `src/data/vehicles.ts`: **15 distinct vehicles** decoupled from characters, mapping 1:1 to **15 unique gameplay abilities (`VehicleAbilityId`)**, strictly summing to **28 stat points**.
- `src/data/dimensions.ts`: 7 dimensions (`base` + 6 playable dimension shifts) with saturated palettes, Okabe-Ito overrides, mutators, tunnel motifs, BPM & pentatonic scales.
- `src/data/tracks.ts`: **6 Tracks & 2 Grand Prix Cups (`GRAND_PRIX_CUPS`)**; every track now places **4 glider jump ramps** (`isGlider: true`), including an early showcase launch ramp at **`fraction: 0.095`**.
- `src/data/items.ts`, `src/data/lenses.ts`, `src/data/i18n.ts`: 12 items, 12 Lenses (3 tiers), and 100% English runtime localization dictionary with concise arcade labels (verbose prose removed from `en` mode subtitles/prompts, crisp `"HOLD GAS ON 2"` launch hint, preserved `id` schema parity for unit tests).

### Game Simulation & 3D Engine (`src/game/`)
- `src/game/types.ts`: Core TypeScript interfaces (`TrackFeatureZone.isGlider`, `RacerState.rampPitch`, etc.).
- `src/game/spline.ts`, `src/game/itemSystem.ts`, `src/game/voting.ts`, `src/game/ai.ts`, `src/game/gamepad.ts`: Closed Catmull-Rom spline with $C^1$ forks, 12-item combat & reflection, weighted Travel Gate voting, 4 AI profiles, Gamepad API.
- `src/game/physics.ts`: Exported constants `TRACK_BARRIER_MARGIN = 0.15`, `RAMP_LENGTH = 12.0`, `RAMP_HALF_WIDTH = 4.7`, `RAMP_LIP_HEIGHT = 2.65`, and `PhysicsStepEvents` (`rampLaunched`, `wallHit`). Enforces hard outer guardrail boundary (`±(halfWidth + TRACK_BARRIER_MARGIN)`) in both `stepRacerPhysics` and `applyBumpImpulses`; implements continuous sloped wedge ramp climbing, lip launch (`vy >= 19`), `rampPitch` tracking, `0.85m` air-trick threshold, and smooth glider lift.
- `src/game/audio.ts`: Procedural Web Audio synthesizer (`4` music states, harmonic engine, tire drift screech, plus `playRampLaunch()`, `playLandingThud()`, and throttled `playWallScrape()`).
- `src/game/vfx.ts`: Zero-GC `PrismParticlePool` (`180`-slot `InstancedMesh`) with enhanced multi-spark `emitDriftSparks`, metallic `emitWallSparks`, and golden-cyan `emitRampLaunchBurst`.
- `src/game/storage.ts`: `localStorage` persistence (`STORAGE_KEY = 'warpdrift_v09_progress'`, forcing `language: 'en'`).
- `src/game/shaders.ts`: Procedural `createStudioEnvironmentMap`, `createAsphaltRoadTextures` (`bumpScale: 0.055`, sharper tarmac grain), `createTireTreadTexture` (chevron vulcanized tread bump + roughness maps), `createChassisDetailTexture` (machined shutlines & carbon weave), matte-satin `createPrismaLitMaterial` (`roughness: 0.68`, `metalness: 0.08`), `createShieldBubbleMaterial`, `createPrismaPortalMaterial`, sky/water/boost/hazard/tunnel shaders.
- `src/game/meshes.ts`: Normalized UV retention inside `bakeVertexColor` so procedural textures map across all merged parts; `fabricMat` & `rubberMat` bucket pipeline; angular `buildAeroCowlGeo` hard-surface Formula nose cowlings & intake louvers; overhauled all 10 mascot racers (`fabricMat` tailored suits, vector-connected arms to white gloves, sculpted muzzle/nose, expressive sclera/iris/catchlight eyes, forehead racing goggles, swept quills/horns/ears, turn-looking animation); chevron-treaded rubber wheels; `rampPitch` tilt & glider wingtip trails inside `syncKartVisual`.
- `src/game/world.ts`: `RaceWorld3D` wiring `fabricMat`, `rubberMat`, `propMat` landmarks & conifer pine trees; **continuous `buildTrackGuardrails`** across `main`/`forkA`/`forkB` spans; **solid `ExtrudeGeometry` 3D wedge glider ramps** + animated `boostPadMat` deck + overhead Glider Launch Arches; **`buildNpcsAndAccessories`** (48 cheering grandstand spectators, 3 waving flag marshals, start-straight pennants, 2 orbiting broadcast blimps, 3 camera drones); Course Jumbotron Billboards (`WORLD_ART_ASSETS`); `3.5m` throttled sun shadows; single-draw-call shards; smooth terrain normals; `spawnLandingRingVfx`; full disposal cleanup in `clearTrack()`.
- `src/game/engine.ts`: `GameEngine` with half-res `UnrealBloomPass`, `2×` MSAA, EMA `adaptiveScale` dynamic DPR (`0.72`–`1.0`), direct `renderer.render()` fast path, zero-alloc `sortedRacers` sort, wired `rampLaunched`/`wallHit`/`landedFromJump` VFX & SFX, and dynamic airborne FOV kick in `updateCamera()`.

### UI Layer (`src/ui/` & `src/style.css`)
- `src/ui/icons.ts`: Custom CrossWorlds SVG vectors (`CROSSWORLDS` sub-badge), Dimension/Lens/Item/UI icons, `renderVehicleSilhouette`, `renderStatRadarSvg`.
- `src/ui/HudController.ts`: Zero-`innerHTML`-churn English HUD with racer portrait avatar, Travel Ring voting icon, HDR gradient SVG speedometer (no `SPD` cap clutter), punchy `HOLD GAS ON 2` launch hint, compact pre-race banner, and sleek frameless bottom-left minimap.
- `src/ui/MenuController.ts`: Clean console-arcade 4-tab Garage (`Race`, `Drivers`, `Machines`, `Lenses`) with full-bleed course cards, decluttered mode/driver/vehicle cards, floating bottom-center Live Stage pose pill bar (`.garage-stage-floating`), clean Hero Dossier, streamlined Showroom, and clean Results podium.
- `src/style.css`: CrossWorlds broadcast styles without live `backdrop-filter: blur(...)`, full-bleed `.world-card` overlay typography, `52×52` racer portrait frames, and responsive `.garage-stage-floating`.
- `src/main.ts`: App bootstrap, UI click audio wiring, and URL showcase hooks.

### Test Suite (`tests/`)
- `tests/spline.test.ts`, `tests/voting.test.ts`, `tests/items.test.ts`: Track geometry, voting, and 12-item verification.
- `tests/physics.test.ts`: 22 total tests across all 4 suites, including hard guardrail boundary clamping (wall hit + bump clamp), continuous sloped wedge ramp climbing, glider launch + landing, English v0.9/v1.0 defaults, and `assets.ts` manifest coverage.

---

## 2. Non-Negotiable Invariants
1. **Strict 28-Point Vehicle & Rig Budget**: Every vehicle in `VEHICLES` (all 15) and every archetype in `VEHICLE_ARCHETYPES` sums to `28`. All `WHEEL_PARTS` and `WING_PARTS` stat modifiers must be strictly zero-sum.
2. **10-Driver & 15-Unique-Ability Roster Integrity**: Keep characters/assets original (never distribute third-party copyrighted assets or names); `CHARACTER_LIST` (10) resolves to `VEHICLES` (15, 1:1 unique abilities); race grids stay capped at **6 slots**.
3. **Hard Arena Containment & Continuous Ramp Geometry**: Outer kart lateral offset `racer.d` must stay clamped within `±(halfWidth + TRACK_BARRIER_MARGIN)` whenever `!racer.onShortcut` (both in `stepRacerPhysics` and `applyBumpImpulses`). Ramp visual dimensions in `world.ts` (`RAMP_LENGTH`, `RAMP_HALF_WIDTH`, `RAMP_LIP_HEIGHT`) must remain imported from `physics.ts` so visuals and collision stay locked 1:1.
4. **Repo PRD Archive Policy**: Never commit `PRD*.md` or `docs/prd-versions/` to Git; keep versioned PRDs locally inside `docs/prd-versions/`.
5. **Fork $C^1$ Continuity & ±10% Length**: `forkA` and `forkB` on every track must use `sin²(πu)` and remain within `±10%` of `mainSpline.totalLength` (enforced by `tests/spline.test.ts`).
6. **Three.js Smooth Normals, UV Retention & Disposal Contracts**: Preserve normalized UVs inside `bakeVertexColor()` so procedural tread/panel bump maps sample cleanly across merged parts; compute vertex normals BEFORE `toNonIndexed()`; dispose track-allocated textures (`bumpMap`, `treadTex`, `chassisBumpTex`, `billboardTexs`) inside `clearTrack()` while keeping constructor-allocated geometries outside `disposableGeos`.
7. **Zero Per-Frame Garbage & Zero AI-Slop UI**: Reuse `sortedRacers` & `PrismParticlePool`; never rewrite HUD `innerHTML` per frame; keep UI free of verbose filler prose or live `backdrop-filter: blur(...)`.
8. **Windows Tooling Note**: On this machine, `pnpm`, `git add/commit`, and `git push` require `BypassSandbox: true`; PowerShell requires `;` rather than `&&`. Headless Edge screenshots run reliably via CDP (`Page.captureScreenshot`) rather than `--virtual-time-budget`.

---

## 3. Changelog
- **v0.2–v0.8**: Core engine, 6 tracks, 12 items, 10 characters × 15 vehicles, CrossWorlds broadcast overhaul, Studio HDR IBL, Golden Travel Rings, streamlined Showroom.
- **v0.9 (*CrossWorlds Definitive*)**: Organized `public/assets/`, 100% English localization (`warpdrift_v09_progress`), half-res bloom, `2×` MSAA, dynamic DPR `adaptiveScale`, direct render fast path, asphalt `bumpMap`, Grandstands & Course Jumbotrons.
- **v1.0.0 (*CrossWorlds Evolution*)**:
  - **Physics Fixes**: Tight guardrail boundary collision (`TRACK_BARRIER_MARGIN = 0.15` + bump clamp + wall deflection/sparks/audio) eliminating out-of-bounds escapes; continuous `12m` sloped wedge ramp climbing, lip takeoff (`rampLaunched`, `vy >= 19`), glider wing deployment (`gliderBlend`), and 4 ramps per track with an immediate ramp at `fraction: 0.095`.
  - **Hard-Surface Non-Jelly 3D & Mascot Racers**: Procedural tire tread & chassis shutline bump maps, `rubberMat` & matte `fabricMat`, angular Formula aero cowlings, vector-connected arms to white racing gloves, expressive stylized arcade faces/eyes/goggles, swept quills/manes/horns, corner-looking heads, and wingtip windstreams.
  - **Guardrails, NPCs & World Life**: Continuous solid red/white & neon guardrails across main & fork routes, extruded 3D wedge ramps with overhead glider arches, 48 cheering grandstand spectators, 3 waving flag marshals, trackside pennants, 2 orbiting broadcast blimps, 3 camera drones, conifer pine trees, and landing shockwave rings.
  - **Zero-Slop Arcade UI**: Full-bleed world banners, decluttered mode/driver/vehicle cards, floating bottom-center Live Stage dock, frameless minimap, and punchy arcade HUD cues.

---

## 4. Next Roadmap / Backlog (For v1.1+)
1. **3–4 Player Local Split-Screen**: Extend viewport partitioning and gamepad slots `0..3`.
2. **Custom Keybind & Gamepad Remapper**: Interactive binding editor persisted inside `AccessibilitySettings`.
3. **Showroom Photo Mode & Slow-Mo Replay Buffer**: Instant PNG snapshot export & lap highlight playback.
4. **Online Relay Lobby & Deterministic Snapshot Prototype**: WebRTC/WebSocket 8-player lobby proof-of-concept.
