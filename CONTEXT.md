# Project Context — Project Warpdrift (`Cart-X`)

> **READ THIS FIRST IN EVERY SESSION & UPDATE BEFORE PUSHING!**
> This file preserves architectural decisions, invariants, known quirks, and roadmap state so future sessions never lose context.

- **Working Title**: Project Warpdrift (`project-warpdrift`)
- **Repository**: `https://github.com/chenn19I/Cart-X` (branch: `main`)
- **Current Version**: `v0.8.0` (*CrossWorlds Overdrive*)
- **Visual Direction**: **CrossWorlds Overdrive** (vivid daylight arcade racing + Royal Cobalt/Neon Cyan/Championship Gold/Hyper-Magenta broadcast UI, studio HDR IBL `PMREMGenerator`, smooth vertex-normal clearcoat PBR cars & helmeted racers, UV-mapped wet-sheen asphalt + alternating kerbs + checkered finish strips, Golden Travel Ring portals, Fresnel-only shields, zero external binary textures)
- **Tech Stack**: TypeScript `5.7.x` · Three.js `0.174.0` (WebGL + PMREM studio IBL + EffectComposer MSAA + UnrealBloomPass + custom GLSL shaders) · Vite `6.2.0` · Vitest `3.0.4` · Procedural Web Audio Synth · Browser Gamepad API
- **PRD Archive Policy**: Versioned PRDs (`v0.2.md` through `v0.8.md`) are stored locally in the gitignored `docs/prd-versions/` folder (`.gitignore` excludes `docs/prd-versions/` and `PRD*.md` so versioned PRD docs never clutter the repository root).

---

## 1. Architecture Map

### Root Files
- `.gitignore`: Excludes dependencies, build outputs, local env files, `docs/prd-versions/`, `PRD*.md`, logs, test reports, and OS/IDE temp artifacts.
- `index.html`: App shell (`Project Warpdrift v0.8 — CrossWorlds Arcade Racer`) + Google Fonts (`Barlow Condensed` 700/800/900 normal & italic, `Plus Jakarta Sans`, `JetBrains Mono`) with system fallbacks.
- `package.json`: Version `0.8.0`; scripts `dev`, `build` (`tsc --noEmit && vite build`), `preview`, `test` (`vitest run`).
- `play.bat`: Windows one-click launcher (`dist/` static server on `:4173` or Vite dev server on `:5173`).
- `CONTEXT.md`: Persistent session memory (always read first and keep updated).
- `README.md`: Developer & player overview, controls, URL showcase hooks.

### Data Layer (`src/data/`) — Data-Driven, Ready for Unity `ScriptableObject`/JSON Export
- `src/data/characters.ts`: **10 playable character IDs** (`ratri`, `bayu`, `kirana`, `tala`, `gema`, `odo`, `surya`, `nirmala`, `raka`, `lintang`), each with `defaultVehicle` and distinct 3D silhouette key, plus `VEHICLE_ARCHETYPES` (`computeEffectiveStats`), and 3-part Vehicle Rig definitions (`WHEEL_PARTS`, `WING_PARTS`, `TRIM_PALETTES`, `resolveRigColors`).
- `src/data/vehicles.ts`: **15 distinct vehicles (`VEHICLES`, `VEHICLE_LIST`, `DEFAULT_VEHICLE_ID`)** decoupled from characters, mapping 1:1 to **15 unique gameplay abilities (`VehicleAbilityId`)**, strictly summing to **28 stat points** via `computeVehicleStats`.
- `src/data/dimensions.ts`: 7 dimensions (`base` with vivid SEGA daylight sky/track tones `#32b8ff`/`#0633a8`/`#2b9c5c`/`#23304d` + `kawah`, `glasir`, `lumut`, `hampa`, `fatamorgana`, `sirkuit`) with saturated spectral palettes, Okabe-Ito overrides, mutators, tunnel motifs, BPM & pentatonic scales.
- `src/data/tracks.ts`: **Full 6-Track Lite Roster & 2 Grand Prix Cups (`GRAND_PRIX_CUPS`)**:
  - *Prism Cup*: `lembah_prisma` (`nusantara`), `kaldera_cermin` (`kaldera`), `menara_spektrum` (`skyline`)
  - *Horizon Cup*: `gua_kristal` (`cavern`), `terumbu_cahaya` (`reef`), `observatorium_bintang` (`astral`)
- `src/data/items.ts`: **All 12 PRD items** (`cermin_prisma`, `magnet_fragmen`, `kabut_spektrum`, `petir_dimensi` + core 8), Okabe-Ito colors, strong-item flags.
- `src/data/lenses.ts`: 12 Lenses across 3 slots (`laju`, `tempur`, `spektrum`), 3 tiers (`redup`, `terang`, `berkilau`), Lumen costs (`120` / `280`).
- `src/data/i18n.ts`: Complete bilingual (`id` / `en`) localization dictionary featuring **10 distinctive non-cliché English character names & callsigns** (**Vespera**, **Bramwell**, **Elowen**, **Kestrel**, **Cadence**, **Orpheus**, **Aurelian**, **Isolde**, **Calder**, **Oriel** via `getCharacterName`), 15 vehicles & abilities, `showroomCats` for the minimalist single-category Showroom dock, localized `statLabels`, `poses`, `liveStageLabel`, and `podiumTitle`.

### Game Simulation & 3D Engine (`src/game/`)
- `src/game/types.ts`: Core TypeScript interfaces (`CharacterId`, `VehicleId`, `VehicleAbilityId`, `VehicleDef`, `RacerState`, `VehicleRig`, `TrackDef`, `CupId`, `QualityPreset`, `VotingState`, `ActiveProjectile`, `WorldVfxBurst`, `TelemetrySnapshot`, `RaceConfig`, `PlayerProgress`).
- `src/game/spline.ts`: Closed Catmull-Rom spline with 720-sample arc-length LUT, right-handed orthonormal frame (`T`, `R`, `U`), and $C^1$ continuous Fork A / Fork B (`sin²(πu)` envelope) + Lap-3 Shortcut chords.
- `src/game/physics.ts`: 60 Hz kinematic simulation (`FIXED_DT = 1/60`), 3-level Drift Mini-Turbo, Seam Graze (`+35%` / `+55%` with `seam_resonance`), Prism Slipstream (`slipstream_surge`), Glider & Facet Spin Air Trick (`zephyr_glide`, `trick_ascend`), 2-Layer Spectrum Lens, vehicle passives (`frost_carve`, `offroad_nomad`, `starlight_top`, `reef_snap`, `beat_overdrive`, `solar_flare`, `crystal_siphon`, `juggernaut_ram`), soft bump impulses, `magnetTimer` 18m Fragmen pull, `landedFromJump` & `abilityTriggered` events, lap split delta tracking, and visual suspension bounce (`suspensionDip`).
- `src/game/itemSystem.ts`: Gap-weighted anti-sandbagging rolls across all 12 items, Item Basi (>20s warning, >30s auto mini-sprint), Gate Filter (`Prism Burst`: +38% 2.2s & +3 Fragmen), `cermin_prisma` projectile reflection, `magma_armor` stun mitigation + counter-boost, `petir_dimensi` lightning strike, `kabut_spektrum` mist, and fork-aware projectiles.
- `src/game/voting.ts`: Position-weighted Gate Voting (1.0 rank 1 → 2.0 last rank + `+0.35` Spectrum Lens affinity), lowest-rank tie-breaker, deterministic seeded fallback.
- `src/game/ai.ts`: 4 difficulty profiles (`santai`, `normal`, `cepat`, `master`), spline racing line + boost pad targeting + hazard dodging + 12-item AI logic + affinity voting.
- `src/game/gamepad.ts`: Zero-dependency Browser Gamepad API polling for P1 & P2.
- `src/game/audio.ts`: Zero-asset Web Audio procedural synthesizer featuring **4 music modes** (`menu`, `pre_race`, 4-layer `race`, `results`), reusable noise buffer, pre-race **Arena Intro fanfare**, **3-2-1-GO chord countdown**, Prism Launch rev pitch, dual-oscillator harmonic engine, continuous bandpass-filtered tire drift screech, ability/Gate Dash/victory/UI click SFX.
- `src/game/vfx.ts`: Zero-GC `PrismParticlePool` rendering up to 180 spinning octahedron particles in one GPU `InstancedMesh`.
- `src/game/storage.ts`: `localStorage` persistence (`warpdrift_v06_progress` persisting `vehicleId`, with fallback migration).
- `src/game/shaders.ts`: Procedural **`createStudioEnvironmentMap(renderer)`** (`PMREMGenerator` studio softboxes + Royal Cobalt dome), **`createAsphaltRoadTextures()`** 512×512 tarmac + wheel grooves + dashed centerline + cyan guides, **`createCheckeredTexture()`**, **`createShieldBubbleMaterial()`** (Fresnel-only so karts remain clear inside shields/mirrors), smooth `MeshStandardMaterial` road/terrain PBR with elevation contours & rim shader, swirling **Golden Travel Ring** circular portal shader (`createPrismaPortalMaterial`), gradient sky dome (`createSkyDomeMaterial`), caustic mirror water, boost pad, hazard, warp tunnel, speed lines, and `createUnderglowTexture`.
- `src/game/meshes.ts`: Fixed smooth normal baking (`computeVertexNormals()` BEFORE `toNonIndexed()` inside `bakeVertexColor`/`transformed` while preserving normals in `mergeColoredParts`), expanded `SharedSceneMaterials` (`kartPaintMat` clearcoat `MeshPhysicalMaterial`, `chromeMat`, `carbonMat`, `ledGlowMat` HDR un-tonemapped, `visorMat`, `checkeredMat`, `shieldBubbleMat`, `mirrorBubbleMat`); 15 sculpted smooth chassis + 10 smooth helmeted/gloved drivers + Orpheus sentinel + lathe wheels + extruded wings + ground headlight glow pools (`underglowMat`).
- `src/game/world.ts`: `RaceWorld3D` managing UV-mapped `createRoadSegmentGeometry` with vibrant alternating red/white or blue/gold kerbs + road tint balancing (`#ffffff` lerped `0.48` toward `currRoad`), `setupEnvironment(renderer)` studio IBL, smooth `SphereGeometry` clouds, **Royal Cobalt 3D Broadcast Showroom Arena** (matte `carbonMat` dark floor + checkered turntable pedestal + 360° light columns + spinning Giant Golden Travel Ring centerpiece + balanced front-right key / back-left rim lighting), monumental Golden Travel Ring start portal + checkered strip, rounded countdown gantry spheres, animated smooth-dome 6-world landmarks, and `shieldBubbleMat`/`mirrorBubbleMat` `uTime` animation.
- `src/game/engine.ts`: `GameEngine` initializing `this.world.setupEnvironment(this.renderer)`, `THREE.PCFShadowMap`, `toneMappingExposure = 1.12`, selective `UnrealBloomPass(w, h, 0.28, 0.36, 0.95)`, `EffectComposer` (`RenderPass` → `UnrealBloomPass` → `SpeedLinesPass` → `OutputPass`), Quality Presets, `orbitYaw = 2.52` front-3/4 hero showcase angle & tight `garageFramed` framing, localized driver/vehicle grid (`getCharacterName`), pre-race Arena Intro & 4-mode music transitions, F3 telemetry, and Showcase/Flyover hooks.

### UI Layer (`src/ui/` & `src/style.css`)
- `src/ui/icons.ts`: Custom SEGA-inspired CrossWorlds vector suite: **`renderWarpdriftLogoSvg()`** (slanted metallic `WARPDRIFT` crest + Golden Travel Ring + cyan/gold checkered bar), glossy cobalt-gradient **`renderCharacterEmblem`** badges (10 characters), **`renderVehicleSilhouette`** (5 classes), vivid **`renderTrackHorizonArt`** (6 worlds with `world-art-svg`), **`renderStatRadarSvg`** (retained & exported with `stat-radar-svg`), plus dimension, item, and UI icons.
- `src/ui/HudController.ts`: True zero-`innerHTML`-churn HUD controller (Solo, Split-Screen, and F3 Perf overlay) with CrossWorlds metallic slanted `1ST/2ND/3RD` Gold/Silver/Bronze rank badges, Electric Blue lap/world header, neon `.minimap-frame` + cyan glow track line, **HDR multi-stop gradient SVG speedometer (`#1139ff` → `#00ccff` → `#fdd600` → `#fb2669`)**, checkered `Arena Intro` banner, cleanly offset bottom launch meter (`bottom: 118px`), radial stale-item ring, incoming threat alert, lap split delta, and Voting monitor.
- `src/ui/MenuController.ts`: Full **CrossWorlds Overdrive** 4-tab Garage (`Race`, `Driver`, `Vehicle`, `Lensa`) with single-row topbar (`WARPDRIFT`, Lumen badge, yellow Showroom CTA, utilities), `.cw-frame` neon cyan double-beveled cards with gold corner L-brackets & dot-mesh, `.cw-title-block` Ghost-Watermark checkered headers, Hero Dossier with **5 segmented arcade stat bars** + Hyper-Magenta `>> START RACE >>` CTA, minimalist **single-category 3D Showroom dock** (`showroomCategory` leaving >80% viewport clear), and styled Podium Results & Modals.
- `src/style.css`: Complete SEGA CrossWorlds CSS system (`#020320` midnight, `#112275`/`#1733a1` cobalt, `#00ccff` cyan, `#fdd600` gold drop plates, `#c60651→#fb2669` Hero CTA, `Barlow Condensed` italic display + `Plus Jakarta Sans` + `JetBrains Mono`), responsive breakpoints, reduced-motion / high-contrast hooks.
- `src/main.ts`: App bootstrap, UI click audio wiring, and URL showcase hooks.

### Test Suite (`tests/`)
- `tests/spline.test.ts`: Closed loop continuity, orthonormal right-handed frames, $C^1$ fork continuity & ±10% length invariant across all 6 tracks in `TRACKS`, plus `GRAND_PRIX_ORDER` uniqueness.
- `tests/voting.test.ts`: Linear weights + Spectrum `+0.35` bonus, lowest-rank tie-break, seeded abstain.
- `tests/items.test.ts`: Anti-sandbagging roll gates, stale item auto-pop, Gate Filter `Prism Burst`, fork propagation, `cermin_prisma` reflection & return flag, `magma_armor` stun mitigation + recovery boost, `petir_dimensi` rules, `magnet_fragmen` & `kabut_spektrum`.
- `tests/physics.test.ts`: 10-driver English display names & non-empty metadata, SVG generators (`renderCharacterEmblem`, `renderVehicleSilhouette`, `renderTrackHorizonArt`, `renderStatRadarSvg`), 15-unique-ability roster check, 28-pt base vehicle + rig combo stats, active ability physics, Seam Graze +35% charge rate, Mini-Turbo trigger, 2-layer Spectrum Lens effects, and 18m magnet Fragmen pull.

---

## 2. Non-Negotiable Invariants
1. **Strict 28-Point Vehicle & Rig Budget**: Every vehicle in `VEHICLES` (all 15) and every archetype in `VEHICLE_ARCHETYPES` sums to `28`. All `WHEEL_PARTS` and `WING_PARTS` stat modifiers must be strictly zero-sum.
2. **10-Driver & 15-Unique-Ability Roster Integrity**: `CHARACTER_LIST` contains 10 characters whose `defaultVehicle` resolves in `VEHICLES`; `VEHICLE_LIST` contains 15 vehicles mapping 1:1 to 15 unique `VehicleAbilityId`s; race grids stay capped at **6 slots**. Display names come strictly from `getCharacterName(lang, charId)`.
3. **Repo PRD Archive Policy**: Never commit `PRD*.md` or `docs/prd-versions/` to Git; keep versioned PRDs locally inside `docs/prd-versions/`.
4. **Fork $C^1$ Continuity & ±10% Length**: `forkA` and `forkB` on every track must use `sin²(πu)` and remain within `±10%` of `mainSpline.totalLength` (enforced by `tests/spline.test.ts`).
5. **Three.js Smooth Normals & `mergeColoredParts` Contracts**: Compute vertex normals on indexed geometry **before** converting to non-indexed (`toNonIndexed()`) inside `bakeVertexColor`/`transformed` so smooth spherical/cylindrical normals stay intact through `mergeColoredParts()`. Distinct `onBeforeCompile` materials must define unique `customProgramCacheKey()` values.
6. **Separate Persistent vs Track Geometries**: Never push constructor-allocated geometries (`skyDome`, `cloudGeo`, `ambientParticles`, `warpTunnel`, `PrismParticlePool`) into `disposableGeos` cleared by `clearTrack()`.
7. **Zero Per-Frame Garbage & Zero `innerHTML` Thrash**: Reuse scratch `Vector3`/`Color`/`Matrix4` objects and the `180`-slot `PrismParticlePool`; never rewrite `innerHTML` per frame in Solo, Split-Screen, or F3 Perf overlay.
8. **Colorblind & Accessibility Discipline**: Every gameplay cue pairs color with shape/motion/audio; `kabut_spektrum` overlay caps opacity ≤ 0.55 and auto-disables under `highContrast`/`reducedMotion`.
9. **Windows Tooling Note**: On this machine, `pnpm test`, `pnpm build`, `git add/commit`, and `git push` require `BypassSandbox: true`; PowerShell requires `;` rather than `&&`. Headless Edge screenshots run reliably via CDP (`Page.captureScreenshot`) rather than `--virtual-time-budget`.

---

## 3. Changelog
- **v0.2–v0.5**: Progressive builds from Lite PRD through WebGL Vertical Slice (`v0.3`), Hero Garage & 3-part Rig (`v0.4`), and complete 6-track Lite + 12 items + `gate_dash` + Prism Launch + Gamepad + Quality Presets (`v0.5`).
- **v0.6 (*Prisma Overdrive*)**: Expanded to 10 characters × 15 vehicles with 15 unique gameplay abilities, `PrismParticlePool` (`InstancedMesh`) VFX, 6 animated worlds, 4-state adaptive arena audio + countdown fanfare, and 4-tab Garage.
- **v0.7 (*Chromatic Apex*)**: Moved PRDs to gitignored `docs/prd-versions/`, renamed 10 drivers to non-cliché English names, added `Prisma Lit v3`, 3-point lighting, Motorsport Prism Atelier UI, 5-axis radar, and 3-column podium.
- **v0.8 (*CrossWorlds Overdrive*)**:
  - Replaced dark-slate/orange "AI slop" palette & boxy geometry across the entire UI and 3D renderer with authentic CrossWorlds broadcast styling (`#020320`, `#112275`/`#1733a1`, `#00ccff`, `#fdd600`, `#c60651→#fb2669`, `Barlow Condensed` italic + `Plus Jakarta Sans` + `JetBrains Mono`).
  - Fixed smooth vertex normal preservation in `meshes.ts`/`world.ts`, added procedural Studio HDR IBL (`PMREMGenerator`), `createAsphaltRoadTextures()` wet-sheen asphalt + alternating kerbs, `createCheckeredTexture()`, `createShieldBubbleMaterial()` Fresnel-only domes, Giant Golden Travel Ring start portals & Showroom backdrop centerpiece, `MeshPhysicalMaterial` clearcoat car paint, and front-3/4 hero camera framing.
  - Overhauled `icons.ts`, `style.css`, `MenuController.ts`, and `HudController.ts` with `renderWarpdriftLogoSvg()`, `.cw-frame` neon corner-bracket monitor cards, `.cw-title-block` Ghost-Watermark headers, 5 segmented arcade stat bars, single-row Garage topbar, minimalist single-category 3D Showroom dock (>80% clear viewport), HDR multi-stop gradient SVG speedometer, and non-overlapping countdown/launch layout.

---

## 4. Next Roadmap / Backlog (For v0.9+)
1. **3–4 Player Local Split-Screen**: Extend viewport partitioning and gamepad slots `0..3` with automatic Low-preset quadrant scaling.
2. **Custom Keybind & Gamepad Remapper**: Interactive binding editor persisted inside `AccessibilitySettings`.
3. **Showroom Photo Mode & Slow-Mo Replay Buffer**: Instant PNG snapshot export & lap highlight playback.
4. **Online Relay Lobby & Deterministic Snapshot Prototype**: WebRTC/WebSocket 8-player lobby proof-of-concept.
5. **Unity 6 + URP JSON Export Pipeline**: CLI script converting `src/data/*.ts` directly to Unity `ScriptableObject` JSON bundles.
