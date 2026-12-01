# Project Context — Project Warpdrift (`Cart-X`)

> **READ THIS FIRST IN EVERY SESSION & UPDATE BEFORE PUSHING!**
> This file preserves architectural decisions, invariants, known quirks, and roadmap state so future sessions never lose context.

- **Working Title**: Project Warpdrift (`project-warpdrift`)
- **Repository**: `https://github.com/chenn19I/Cart-X` (branch: `main`)
- **Current Version**: `v0.7.0` (*Chromatic Apex*)
- **Visual Direction**: **Prisma Datar — Chromatic Apex** (flat-shaded faceted geometry, custom GLSL Fresnel rim + road micro-grain + terrain contour + hex portal shaders, 3-point dynamic lighting, obsidian mirror showroom, pooled crystal 3D VFX, zero external binary textures)
- **Tech Stack**: TypeScript `5.7.x` · Three.js `0.174.0` (WebGL + EffectComposer MSAA + UnrealBloomPass + custom shaders) · Vite `6.2.0` · Vitest `3.0.4` · Procedural Web Audio Synth · Browser Gamepad API
- **PRD Archive Policy**: Versioned PRDs (`v0.2.md` through `v0.7.md`) are stored locally in the gitignored `docs/prd-versions/` folder (`.gitignore` excludes `docs/prd-versions/` and `PRD*.md` so versioned PRD docs never clutter the repository root).

---

## 1. Architecture Map

### Root Files
- `.gitignore`: Excludes dependencies, build outputs, local env files, `docs/prd-versions/`, `PRD*.md`, logs, test reports, and OS/IDE temp artifacts.
- `index.html`: App shell + Google Fonts (`Orbitron`, `Chakra Petch`, `JetBrains Mono`) with safe system fallbacks.
- `package.json`: Scripts `dev`, `build` (`tsc --noEmit && vite build`), `preview`, `test` (`vitest run`).
- `play.bat`: Windows one-click launcher (`dist/` static server on `:4173` or Vite dev server on `:5173`).
- `CONTEXT.md`: Persistent session memory (always read first and keep updated).
- `README.md`: Developer & player overview, controls, URL showcase hooks.

### Data Layer (`src/data/`) — Data-Driven, Ready for Unity `ScriptableObject`/JSON Export
- `src/data/characters.ts`: **10 playable character IDs** (`ratri`, `bayu`, `kirana`, `tala`, `gema`, `odo`, `surya`, `nirmala`, `raka`, `lintang`), each with `defaultVehicle` and distinct 3D silhouette key, plus legacy `VEHICLE_ARCHETYPES` (`computeEffectiveStats`), and 3-part Vehicle Rig definitions (`WHEEL_PARTS`, `WING_PARTS`, `TRIM_PALETTES`, `resolveRigColors`).
- `src/data/vehicles.ts`: **15 distinct vehicles (`VEHICLES`, `VEHICLE_LIST`, `DEFAULT_VEHICLE_ID`)** decoupled from characters, mapping 1:1 to **15 unique gameplay abilities (`VehicleAbilityId`)**, strictly summing to **28 stat points** via `computeVehicleStats`.
- `src/data/dimensions.ts`: 7 dimensions (`base` + 4 Lite: `kawah`, `glasir`, `lumut`, `hampa` + 2 extended: `fatamorgana`, `sirkuit`) with spectral palettes, Okabe-Ito overrides, mutators, tunnel motifs, BPM & pentatonic scales.
- `src/data/tracks.ts`: **Full 6-Track Lite Roster & 2 Grand Prix Cups (`GRAND_PRIX_CUPS`)**:
  - *Prism Cup*: `lembah_prisma` (`nusantara`), `kaldera_cermin` (`kaldera`), `menara_spektrum` (`skyline`)
  - *Horizon Cup*: `gua_kristal` (`cavern`), `terumbu_cahaya` (`reef`), `observatorium_bintang` (`astral`)
- `src/data/items.ts`: **All 12 PRD items** (8 core Lite + `cermin_prisma`, `magnet_fragmen`, `kabut_spektrum`, `petir_dimensi`), Okabe-Ito colors, strong-item flags.
- `src/data/lenses.ts`: 12 Lenses across 3 slots (`laju`, `tempur`, `spektrum`), 3 tiers (`redup`, `terang`, `berkilau`), Lumen costs (`120` / `280`).
- `src/data/i18n.ts`: Complete bilingual (`id` / `en`) localization dictionary featuring **10 distinctive non-cliché English character names & callsigns** (**Vespera**, **Bramwell**, **Elowen**, **Kestrel**, **Cadence**, **Orpheus**, **Aurelian**, **Isolde**, **Calder**, **Oriel** via `getCharacterName`), 15 vehicles & abilities, localized `statLabels`, `poses`, `liveStageLabel`, and `podiumTitle`.

### Game Simulation & 3D Engine (`src/game/`)
- `src/game/types.ts`: Core TypeScript interfaces (`CharacterId`, `VehicleId`, `VehicleAbilityId`, `VehicleDef`, `RacerState`, `VehicleRig`, `TrackDef`, `CupId`, `QualityPreset`, `VotingState`, `ActiveProjectile`, `WorldVfxBurst`, `TelemetrySnapshot`, `RaceConfig`, `PlayerProgress`).
- `src/game/spline.ts`: Closed Catmull-Rom spline with 720-sample arc-length LUT, right-handed orthonormal frame (`T`, `R`, `U`), and $C^1$ continuous Fork A / Fork B (`sin²(πu)` envelope) + Lap-3 Shortcut chords.
- `src/game/physics.ts`: 60 Hz kinematic simulation (`FIXED_DT = 1/60`), 3-level Drift Mini-Turbo, Seam Graze (`+35%` / `+55%` with `seam_resonance`), Prism Slipstream (`slipstream_surge`), Glider & Facet Spin Air Trick (`zephyr_glide`, `trick_ascend`), 2-Layer Spectrum Lens, vehicle passives (`frost_carve`, `offroad_nomad`, `starlight_top`, `reef_snap`, `beat_overdrive`, `solar_flare`, `crystal_siphon`, `juggernaut_ram`), soft bump impulses, `magnetTimer` 18m Fragmen pull, `landedFromJump` & `abilityTriggered` events, lap split delta tracking, and visual suspension bounce (`suspensionDip`).
- `src/game/itemSystem.ts`: Gap-weighted anti-sandbagging rolls across all 12 items, Item Basi (>20s warning, >30s auto mini-sprint), Gate Filter (`Prism Burst`: +38% 2.2s & +3 Fragmen), `cermin_prisma` projectile reflection (`stepProjectiles` returning reflection signal), `magma_armor` stun mitigation + counter-boost, `petir_dimensi` lightning strike, `kabut_spektrum` mist, and fork-aware projectiles.
- `src/game/voting.ts`: Position-weighted Gate Voting (1.0 rank 1 → 2.0 last rank + `+0.35` Spectrum Lens affinity), lowest-rank tie-breaker, deterministic seeded fallback.
- `src/game/ai.ts`: 4 difficulty profiles (`santai`, `normal`, `cepat`, `master`), spline racing line + boost pad targeting + hazard dodging + 12-item AI logic + affinity voting.
- `src/game/gamepad.ts`: Zero-dependency Browser Gamepad API polling for P1 & P2 (Xbox / DualSense / Steam Deck standard mapping with deadzones & edge-triggered action buttons).
- `src/game/audio.ts`: Zero-asset Web Audio procedural synthesizer featuring **4 music modes** (`menu`, `pre_race`, 4-layer `race`, `results`), reusable noise buffer, pre-race **Arena Intro fanfare**, **3-2-1-GO chord countdown**, Prism Launch rev pitch, dual-oscillator harmonic engine, continuous bandpass-filtered tire drift screech, ability/Gate Dash/victory/UI click SFX.
- `src/game/vfx.ts`: Zero-GC `PrismParticlePool` rendering up to 180 spinning low-poly octahedron particles in one GPU `InstancedMesh` (drift sparks, landing dust, character living auras, ability bursts, victory fireworks).
- `src/game/storage.ts`: `localStorage` persistence (`warpdrift_v06_progress` persisting `vehicleId`, with fallback migration from `v05`/`v04`/`v03`).
- `src/game/shaders.ts`: Custom GLSL shaders (`Prisma Lit v3` Fresnel + metallic glint, **`createPrismRoadMaterial`** carbon micro-grain & wet sheen, **`createPrismTerrainMaterial`** topographic elevation contours, **`createPrismaPortalMaterial`** swirling hex portal, upgraded dual-band aurora sky dome, caustic mirror water, ambient particles, boost pad, hazard, warp tunnel, speed lines) plus canvas radial `createUnderglowTexture`.
- `src/game/meshes.ts`: Decoupled `buildVehicleChassisParts` (**15 sculpted chassis** with front splitter endplates, neon side skirts, 3-fin rear diffusers, LED lens trim & exhaust turbo rings) + `buildDriverParts` (**10 articulated drivers** with shoulder pauldrons & collar rims), translucent tinted **`canopyMesh`** aero windscreen (`canopyMat`), custom wheels with neon rim rings & brake calipers, `underglowMesh`, headlight beams, pulsing `abilityRing`, `mirrorShell`, `magnetRing`, `brakeLight`, `suspensionDip` bounce, sleeker `TrailRibbon` & `syncKartVisual`.
- `src/game/world.ts`: `RaceWorld3D` managing `persistentGeos` vs `disposableGeos`, mounted `PrismParticlePool` (`this.vfx`), **`roadMat`/`groundMat`/`portalMat`/`canopyMat`**, **3-point race lighting** (`sunLight` soft shadows + chromatic `backLight` + hemisphere fill), instanced trackside glowing light pylons (`buildTrackLightPylons`), **Obsidian Mirror Showroom Stage**, upgraded **hex-vortex Prisma Gate portal**, enriched **6-world animated landmarks** (Astral ringed exoplanet + 3-axis armillary spheres, Reef twin lighthouse searchlight cones, Cavern stalactites, Kaldera magma shards, Nusantara lanterns, Skyline holographic arches), `sonic_ring` & `firework` bursts, and quality-preset `2048`/`1024` shadow scaling.
- `src/game/engine.ts`: `GameEngine` orchestrating `PCFSoftShadowMap`, tuned `UnrealBloomPass`, EffectComposer (`RenderPass` → `UnrealBloomPass` → `SpeedLinesPass` → `OutputPass`), Quality Presets, decoupled 10-driver/15-vehicle grid using localized display names (`getCharacterName` + `tr.youTag`), deterministic 6-racer cup rivals, `garageFramed` camera offset for right-center hero framing in Menu Garage, live drift sparks/aura preview, `apex_launch` & `warp_echo` abilities, pre-race Arena Intro + 4-mode music transitions, F3 telemetry, and Showcase/Flyover modes.

### UI Layer (`src/ui/` & `src/style.css`)
- `src/ui/icons.ts`: Custom faceted SVG emblem & illustration suite: `renderUiIcon` (all UI icons including `star`, `close`, `spark`, `podium`), **`renderCharacterEmblem`** (10 character crests), **`renderVehicleSilhouette`** (5 class blueprints), **`renderTrackHorizonArt`** (6 world panoramas), **`renderStatRadarSvg`** (5-axis Pentagon Radar Chart), plus dimension, item, and lens SVGs (zero raw emojis in UI).
- `src/ui/HudController.ts`: True zero-`innerHTML`-churn HUD controller (Solo, Split-Screen, and F3 Perf overlay) with ordinal rank badges (`1ST/2ND/3RD` Gold/Silver/Bronze), calibrated dual-arc speedometer SVG, localized Driver×Machine tag, Vehicle Ability Pill, Arena Intro Banner, radial stale-item ring, incoming threat alert, lap split delta, accessible mist overlay, and cached-bounds minimap.
- `src/ui/MenuController.ts`: Bespoke Motorsport Prism Atelier 4-tab Garage (`Race`, `Driver`, `Vehicle`, `Lensa`) with custom World Horizon Cards, Driver Crest Cards, Machine Blueprint Cards, Right Hero Dossier with 5-Axis Radar Pentagon + glowing Launch sweep CTA, floating **Live Stage Pose & Dimension Dock**, Showroom switcher, and Results screen with **3-Column Victory Podium**.
- `src/style.css`: Non-template dark atelier surface (`--surface-carbon`), dynamic `--char-accent` & `--veh-accent` theming, chamfered telemetry geometry, smooth cubic-bezier interactions, focus-visible AA outlines, reduced-motion / high-contrast hooks.
- `src/main.ts`: App bootstrap, UI click audio wiring, and URL showcase hooks (`?vehicle=`, `?char=`, `?action=`, etc.).

### Test Suite (`tests/`)
- `tests/spline.test.ts`: Closed loop continuity, orthonormal right-handed frames, $C^1$ fork continuity & ±10% length invariant across all 6 tracks in `TRACKS`, plus `GRAND_PRIX_ORDER` uniqueness.
- `tests/voting.test.ts`: Linear weights + Spectrum `+0.35` bonus, lowest-rank tie-break, seeded abstain.
- `tests/items.test.ts`: Anti-sandbagging roll gates, stale item auto-pop, Gate Filter `Prism Burst`, fork propagation, `cermin_prisma` reflection & return flag, `magma_armor` stun mitigation + recovery boost, `petir_dimensi` rules, `magnet_fragmen` & `kabut_spektrum`.
- `tests/physics.test.ts`: 10-driver English display names & non-empty metadata, bespoke SVG generators (`renderCharacterEmblem`, `renderVehicleSilhouette`, `renderTrackHorizonArt`, `renderStatRadarSvg`), 15-unique-ability roster check, 28-pt base vehicle + rig combo stats, active ability physics (`seam_resonance`, `offroad_nomad`, `starlight_top`, `crystal_siphon`, `juggernaut_ram`), Seam Graze +35% charge rate, Mini-Turbo trigger, 2-layer Spectrum Lens effects, and 18m magnet Fragmen pull.

---

## 2. Non-Negotiable Invariants
1. **Strict 28-Point Vehicle & Rig Budget**: Every vehicle in `VEHICLES` (all 15) and every archetype in `VEHICLE_ARCHETYPES` sums to `28`. All `WHEEL_PARTS` and `WING_PARTS` stat modifiers must be strictly zero-sum so `computeVehicleStats` and `computeEffectiveStats` preserve competitive balance.
2. **10-Driver & 15-Unique-Ability Roster Integrity**: `CHARACTER_LIST` contains 10 characters whose `defaultVehicle` resolves in `VEHICLES`; `VEHICLE_LIST` contains 15 vehicles mapping 1:1 to 15 unique `VehicleAbilityId`s; race grids stay capped at **6 slots** to match Start-Grid markings (`s = 7..28`). Display names come strictly from `getCharacterName(lang, charId)` (`i18n.ts`), never raw IDs in UI.
3. **Repo PRD Archive Policy**: Never commit `PRD*.md` or `docs/prd-versions/` to Git; keep versioned PRDs locally inside `docs/prd-versions/`.
4. **Fork $C^1$ Continuity & ±10% Length**: `forkA` and `forkB` on every track must use `sin²(πu)` and remain within `±10%` of `mainSpline.totalLength` (enforced by `tests/spline.test.ts`).
5. **Three.js `mergeColoredParts` & Shader Cache Contracts**: Every geometry passed to `mergeColoredParts()` must pass through `bakeVertexColor()` (non-indexed, `uv` deleted, `normal` + `color` present). Distinct `onBeforeCompile` materials must define unique `customProgramCacheKey()` values.
6. **Separate Persistent vs Track Geometries**: Never push constructor-allocated geometries (`skyDome`, `cloudGeo`, `ambientParticles`, `warpTunnel`, `PrismParticlePool`) into `disposableGeos` cleared by `clearTrack()`.
7. **Zero Per-Frame Garbage & Zero `innerHTML` Thrash**: Reuse scratch `Vector3`/`Color`/`Matrix4` objects and the `180`-slot `PrismParticlePool`; never rewrite `innerHTML` per frame in Solo, Split-Screen, or F3 Perf overlay.
8. **Colorblind & Accessibility Discipline**: Every gameplay cue pairs color with shape/motion/audio; `kabut_spektrum` overlay caps opacity ≤ 0.55 and auto-disables under `highContrast`/`reducedMotion`.
9. **Windows Verification Note**: In sandboxed agent shells on this machine, `pnpm test`, `pnpm build`, `git add/commit`, and `git push` require `BypassSandbox: true`, and PowerShell requires `;` rather than `&&`.

---

## 3. Changelog
- **v0.2–v0.5**: Progressive builds from Lite PRD through WebGL Vertical Slice (`v0.3`), Hero Garage & 3-part Rig (`v0.4`), and complete 6-track Lite + 12 items + `gate_dash` + Prism Launch + Gamepad + Quality Presets (`v0.5`).
- **v0.6 (*Prisma Overdrive*)**: Expanded to 10 characters × 15 vehicles with 15 unique gameplay abilities, `PrismParticlePool` (`InstancedMesh`) VFX, 6 animated worlds, 4-state adaptive arena audio + countdown fanfare, and 4-tab Garage.
- **v0.7 (*Chromatic Apex*)**:
  - Updated `.gitignore` to exclude `PRD*.md` and local `docs/prd-versions/`, moved all versioned PRDs (`v0.2.md`–`v0.7.md`) into local `docs/prd-versions/`, and untracked root PRD files from git.
  - Renamed all 10 playable characters in `i18n.ts` to distinctive non-cliché English names & callsigns (**Vespera**, **Bramwell**, **Elowen**, **Kestrel**, **Cadence**, **Orpheus**, **Aurelian**, **Isolde**, **Calder**, **Oriel**) and localized in-race HUD/Standings racer names via `getCharacterName`.
  - Elevated 3D rendering (`shaders.ts`, `meshes.ts`, `world.ts`, `engine.ts`): `Prisma Lit v3`, road micro-grain/wet sheen, terrain elevation contours, swirling hex-vortex Prisma Gate portal shader, dynamic 3-point race lighting (`backLight`), instanced trackside light pylons, Obsidian Mirror Showroom stage, translucent aerodynamic cockpit canopies (`canopyMat`), 3-strake diffusers/splitters/brake calipers across 15 chassis & 10 drivers, Astral ringed exoplanet + Reef rotating searchlights + Cavern stalactites, `PCFSoftShadowMap`, and `garageFramed` camera framing.
  - Overhauled UI (`icons.ts`, `style.css`, `MenuController.ts`, `HudController.ts`) into a non-template Motorsport Prism Atelier experience: World Horizon panoramas, 10 Character Crests, 5 Vehicle Blueprints, 5-axis Pentagon Stat Radar Chart, Live Stage Pose & Dimension Dock in Garage, 3-Column Victory Podium, Gold/Silver/Bronze ordinal HUD rank badges, calibrated SVG tachometer ticks, and Driver×Machine callout.

---

## 4. Next Roadmap / Backlog (For v0.8+)
1. **3–4 Player Local Split-Screen**: Extend viewport partitioning and gamepad slots `0..3` with automatic Low-preset quadrant scaling.
2. **Custom Keybind & Gamepad Remapper**: Interactive binding editor persisted inside `AccessibilitySettings`.
3. **Showroom Photo Mode & Slow-Mo Replay Buffer**: Instant PNG snapshot export & lap highlight playback.
4. **Online Relay Lobby & Deterministic Snapshot Prototype**: WebRTC/WebSocket 8-player lobby proof-of-concept.
5. **Unity 6 + URP JSON Export Pipeline**: CLI script converting `src/data/*.ts` directly to Unity `ScriptableObject` JSON bundles.
