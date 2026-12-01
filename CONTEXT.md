# Project Context — Project Warpdrift (`Cart-X`)

> **READ THIS FIRST IN EVERY SESSION & UPDATE BEFORE PUSHING!**
> This file preserves architectural decisions, invariants, known quirks, and roadmap state so future sessions never lose context.

- **Working Title**: Project Warpdrift (`project-warpdrift`)
- **Repository**: `https://github.com/chenn19I/Cart-X` (branch: `main`)
- **Current Version**: `v0.6.0` (*Prisma Overdrive*)
- **Visual Direction**: **Prisma Datar** (flat-shaded low-poly, vertex-colored + Fresnel rim shader `Prisma Lit`, spectral dimension palettes, glowing Warp Seams, pooled crystal 3D VFX, zero external binary textures)
- **Tech Stack**: TypeScript `5.7.x` · Three.js `0.174.0` (WebGL + EffectComposer MSAA + UnrealBloomPass + custom shaders) · Vite `6.2.0` · Vitest `3.0.4` · Procedural Web Audio Synth · Browser Gamepad API
- **Active PRDs**:
  - [PRD v0.2 (Edisi Ringan)](./PRD%20%E2%80%94%20Project%20Warpdrift%20v0.2%20(Edisi%20Ringan).md)
  - [PRD v0.3 (Kritik & Evolusi)](./PRD%20%E2%80%94%20Project%20Warpdrift%20v0.3%20(Kritik%20%26%20Evolusi).md)
  - [PRD v0.4 (Kritik v0.3 & Evolusi Visual-Struktur)](./PRD%20%E2%80%94%20Project%20Warpdrift%20v0.4%20(Kritik%20v0.3%20%26%20Evolusi%20Visual-Struktur).md)
  - [PRD v0.5 (Kritik v0.4 & Kelengkapan Edisi Lite)](./PRD%20%E2%80%94%20Project%20Warpdrift%20v0.5%20(Kritik%20v0.4%20%26%20Kelengkapan%20Edisi%20Lite).md)
  - [PRD v0.6 (Kritik v0.5, 10 Karakter, 15 Kendaraan, VFX 3D & Audio Arena)](./PRD%20%E2%80%94%20Project%20Warpdrift%20v0.6%20(Kritik%20v0.5%2C%2010%20Karakter%2C%2015%20Kendaraan%2C%20VFX%203D%20%26%20Audio%20Arena).md)

---

## 1. Architecture Map

### Root Files
- `index.html`: App shell + Google Fonts (`Orbitron`, `Chakra Petch`, `JetBrains Mono`) with safe system fallbacks.
- `package.json`: Scripts `dev`, `build` (`tsc --noEmit && vite build`), `preview`, `test` (`vitest run`).
- `play.bat`: Windows one-click launcher (`dist/` static server on `:4173` or Vite dev server on `:5173`).
- `CONTEXT.md`: Persistent session memory (always read first and keep updated).
- `README.md`: Developer & player overview, controls, URL showcase hooks.

### Data Layer (`src/data/`) — Data-Driven, Ready for Unity `ScriptableObject`/JSON Export
- `src/data/characters.ts`: **10 playable characters** (`ratri`, `bayu`, `kirana`, `tala`, `gema`, `odo`, `surya`, `nirmala`, `raka`, `lintang`), each with `defaultVehicle` and distinct silhouette key (`scarf`, `helmet`, `antenna`, `rocket`, `speaker`, `crystal`, `suncrest`, `halo_crown`, `forge_horns`, `astral_cowl`), plus legacy `VEHICLE_ARCHETYPES` (`computeEffectiveStats`), and 3-part Vehicle Rig definitions (`WHEEL_PARTS`, `WING_PARTS`, `TRIM_PALETTES`, `resolveRigColors`).
- `src/data/vehicles.ts`: **15 distinct vehicles (`VEHICLES`, `VEHICLE_LIST`, `DEFAULT_VEHICLE_ID`)** decoupled from characters, mapping 1:1 to **15 unique gameplay abilities (`VehicleAbilityId`)**, with every base vehicle + zero-sum rig strictly summing to **28 stat points** via `computeVehicleStats`.
- `src/data/dimensions.ts`: 7 dimensions (`base` + 4 Lite: `kawah`, `glasir`, `lumut`, `hampa` + 2 extended: `fatamorgana`, `sirkuit`) with spectral palettes, Okabe-Ito overrides, mutators, tunnel motifs, BPM & pentatonic scales.
- `src/data/tracks.ts`: **Full 6-Track Lite Roster & 2 Grand Prix Cups (`GRAND_PRIX_CUPS`)**:
  - *Prism Cup*: `lembah_prisma` (`nusantara`), `kaldera_cermin` (`kaldera`), `menara_spektrum` (`skyline`)
  - *Horizon Cup*: `gua_kristal` (`cavern`), `terumbu_cahaya` (`reef`), `observatorium_bintang` (`astral`)
- `src/data/items.ts`: **All 12 PRD items** (8 core Lite + `cermin_prisma`, `magnet_fragmen`, `kabut_spektrum`, `petir_dimensi`), Okabe-Ito colors, strong-item flags.
- `src/data/lenses.ts`: 12 Lenses across 3 slots (`laju`, `tempur`, `spektrum`), 3 tiers (`redup`, `terang`, `berkilau`), Lumen costs (`120` / `280`).
- `src/data/i18n.ts`: Complete bilingual (`id` / `en`) localization dictionary covering all 10 characters, 15 vehicles & abilities, 4-tab garage labels, Arena Intro & ability callouts.

### Game Simulation & 3D Engine (`src/game/`)
- `src/game/types.ts`: Core TypeScript interfaces (`CharacterId`, `VehicleId`, `VehicleAbilityId`, `VehicleDef`, `RacerState`, `VehicleRig`, `TrackDef`, `CupId`, `QualityPreset`, `VotingState`, `ActiveProjectile`, `WorldVfxBurst`, `TelemetrySnapshot`, `RaceConfig`, `PlayerProgress`).
- `src/game/spline.ts`: Closed Catmull-Rom spline with 720-sample arc-length LUT, right-handed orthonormal frame (`T`, `R`, `U`), and $C^1$ continuous Fork A / Fork B (`sin²(πu)` envelope) + Lap-3 Shortcut chords.
- `src/game/physics.ts`: 60 Hz kinematic simulation (`FIXED_DT = 1/60`), 3-level Drift Mini-Turbo, Seam Graze (`+35%` / `+55%` with `seam_resonance`), Prism Slipstream (`slipstream_surge`), Glider & Facet Spin Air Trick (`zephyr_glide`, `trick_ascend`), 2-Layer Spectrum Lens, vehicle passives (`frost_carve`, `offroad_nomad`, `starlight_top`, `reef_snap`, `beat_overdrive`, `solar_flare`, `crystal_siphon`, `juggernaut_ram`), soft bump impulses, `magnetTimer` 18m Fragmen pull, `landedFromJump` & `abilityTriggered` events, lap split delta tracking, and visual suspension bounce (`suspensionDip`).
- `src/game/itemSystem.ts`: Gap-weighted anti-sandbagging rolls across all 12 items, Item Basi (>20s warning, >30s auto mini-sprint), Gate Filter (`Prism Burst`: +38% 2.2s & +3 Fragmen), `cermin_prisma` projectile reflection (`stepProjectiles` returning reflection signal), `magma_armor` stun mitigation + counter-boost, `petir_dimensi` lightning strike, `kabut_spektrum` mist, and fork-aware projectiles.
- `src/game/voting.ts`: Position-weighted Gate Voting (1.0 rank 1 → 2.0 last rank + `+0.35` Spectrum Lens affinity), lowest-rank tie-breaker, deterministic seeded fallback.
- `src/game/ai.ts`: 4 difficulty profiles (`santai`, `normal`, `cepat`, `master`), spline racing line + boost pad targeting + hazard dodging + 12-item AI logic + affinity voting.
- `src/game/gamepad.ts`: Zero-dependency Browser Gamepad API polling for P1 & P2 (Xbox / DualSense / Steam Deck standard mapping with deadzones & edge-triggered action buttons).
- `src/game/audio.ts`: Zero-asset Web Audio procedural synthesizer featuring **4 music modes** (`menu`, `pre_race`, 4-layer `race`, `results`), reusable noise buffer, pre-race **Arena Intro fanfare**, **3-2-1-GO chord countdown**, Prism Launch rev pitch, dual-oscillator harmonic engine (`triangle` + `sawtooth` harmonics), continuous bandpass-filtered tire drift screech, vehicle ability / Gate Dash / victory / UI click SFX.
- `src/game/vfx.ts`: Zero-GC `PrismParticlePool` rendering up to 180 spinning low-poly octahedron particles in one GPU `InstancedMesh` (drift sparks, landing dust, character living auras, ability bursts, victory fireworks).
- `src/game/storage.ts`: `localStorage` persistence (`warpdrift_v06_progress` persisting `vehicleId`, with fallback migration from `v05`/`v04`/`v03`).
- `src/game/shaders.ts`: Custom GLSL shaders (`Prisma Lit` with tuned Fresnel rim, 3-color + dual-band aurora sky dome, mirror water, ambient particles, boost pad, hazard, warp tunnel, speed lines) plus canvas radial `createUnderglowTexture`.
- `src/game/meshes.ts`: Decoupled `buildVehicleChassisParts` (**15 distinct sculpted chassis silhouettes**) + `buildDriverParts` (**10 articulated drivers** with animated living silhouettes), 4 wishbone suspension arms, cockpit, animated steering wheel, custom wheel/wing parts, neon underglow mesh, twin translucent headlight cones, pulsing `abilityRing`, `mirrorShell`, `magnetRing`, `brakeLight`, `suspensionDip` bounce, zero-alloc `TrailRibbon` & `syncKartVisual`, and `ShowroomAction` `'ability'`.
- `src/game/world.ts`: `RaceWorld3D` managing `persistentGeos` vs `disposableGeos`, mounted `PrismParticlePool` (`this.vfx`), `Prisma Lit` textured road sheen & high-contrast alternating curbs, shimmering **Prisma Gate** energy curtain, animated biome landmarks across all **6 worlds** (floating Nusantara sky-lanterns, Kaldera/Cavern spinning crystal shards, Reef rotating lighthouse beam, Skyline rotating holographic rings, Astral 3-axis spinning Armillary Spheres), `sonic_ring` & `firework` bursts, independent 3D hazard bursts, multi-part pickups/projectiles, Gate Dash portal, and quality preset scaling.
- `src/game/engine.ts`: `GameEngine` orchestrating main loop, EffectComposer (`RenderPass` → `UnrealBloomPass` → `SpeedLinesPass` → `OutputPass`), Quality Presets (`low`/`medium`/`high`), decoupled 10-char/15-vehicle grid with deterministic 6-racer cup rivals, `apex_launch` & `warp_echo` abilities, pre-race Arena Intro + 4-mode music transitions, continuous drift screech & launch charge audio, pooled 3D VFX emissions, 6 modes + Split-Screen + Gamepad merge, F3 telemetry, and Showcase/Flyover orbit camera.

### UI Layer (`src/ui/` & `src/style.css`)
- `src/ui/icons.ts`: Faceted geometric Prisma Datar SVG icon library including `'driver'`, `'kart'`, `'world'`, and `'ability'` icons (zero raw emojis in UI).
- `src/ui/HudController.ts`: True zero-`innerHTML`-churn HUD controller (Solo, Split-Screen, and F3 Perf overlay) with pre-race **Arena Intro Banner**, active **Vehicle Ability Pill**, curved SVG speed/drift gauge, radial stale-item countdown SVG ring, incoming threat indicator, lap split delta badge, accessible Spectrum Mist overlay, Prism Launch prompt, Gate Dash HUD & minimap target, and cached-bounds minimap.
- `src/ui/MenuController.ts`: Hero-centric **4-tab Garage** (`Race`, `Driver` [10 characters], `Vehicle` [15 vehicles with archetype filter + 3-part Rig], `Lensa`) with live Ability Card & 28-pt stat bars, 6 tracks, 2 GP Cups, 6 modes, Gamepad indicator, Quality Preset selector, 3D Showroom/Flyover dock (live driver/vehicle switching & `'ability'` pose), localized Accessibility & Controls modals, and Results/Telemetry screen.
- `src/style.css`: Prisma Datar chamfered + 12° slanted visual language, 4-tab garage grid, vehicle class filter chips, `.ability-card-highlight`, `.hud-ability-pill`, `.arena-intro-banner`, focus-visible AA outlines, and reduced-motion / high-contrast hooks.
- `src/main.ts`: App bootstrap, UI click audio wiring, and URL showcase hooks (`?vehicle=`, `?char=`, `?action=`, etc.).

### Test Suite (`tests/`)
- `tests/spline.test.ts`: Closed loop continuity, orthonormal right-handed frames, $C^1$ fork continuity & ±10% length invariant across all 6 tracks in `TRACKS`, plus `GRAND_PRIX_ORDER` uniqueness.
- `tests/voting.test.ts`: Linear weights + Spectrum `+0.35` bonus, lowest-rank tie-break, seeded abstain.
- `tests/items.test.ts`: Anti-sandbagging roll gates, stale item auto-pop, Gate Filter `Prism Burst`, fork propagation, `cermin_prisma` reflection & return flag, `magma_armor` stun mitigation + recovery boost, `petir_dimensi` rules, `magnet_fragmen` & `kabut_spektrum`.
- `tests/physics.test.ts`: 10-driver & 15-unique-ability roster check, 28-pt base vehicle + rig combo stats (`computeVehicleStats` & `computeEffectiveStats`), active ability physics (`seam_resonance`, `offroad_nomad`, `starlight_top`, `crystal_siphon`, `juggernaut_ram`), Seam Graze +35% charge rate, Mini-Turbo trigger, 2-layer Spectrum Lens effects, and 18m magnet Fragmen pull.

---

## 2. Non-Negotiable Invariants
1. **Strict 28-Point Vehicle & Rig Budget**: Every vehicle in `VEHICLES` (all 15) and every archetype in `VEHICLE_ARCHETYPES` sums to `28`. All `WHEEL_PARTS` and `WING_PARTS` stat modifiers must be strictly zero-sum so `computeVehicleStats` and `computeEffectiveStats` preserve competitive balance.
2. **10-Driver & 15-Unique-Ability Roster Integrity**: `CHARACTER_LIST` contains 10 characters whose `defaultVehicle` resolves in `VEHICLES`; `VEHICLE_LIST` contains 15 vehicles mapping 1:1 to 15 unique `VehicleAbilityId`s; race grids stay capped at **6 slots** to match the Start-Grid painted markings (`s = 7..28`) and Arena Intro focus.
3. **Fork $C^1$ Continuity & ±10% Length**: `forkA` and `forkB` on every track must use `sin²(πu)` and remain within `±10%` of `mainSpline.totalLength` (enforced by `tests/spline.test.ts`).
4. **Three.js `mergeColoredParts` Contract**: Every geometry passed to `mergeColoredParts()` must be passed through `bakeVertexColor()` first (non-indexed, `uv` deleted, `normal` + `color` attributes present) or `mergeGeometries` returns `null`.
5. **Separate Persistent vs Track Geometries**: Never push constructor-allocated geometries (`skyDome`, `cloudGeo`, `ambientParticles`, `warpTunnel`, `PrismParticlePool`) into `disposableGeos` cleared by `clearTrack()`.
6. **Zero Per-Frame Garbage & Zero `innerHTML` Thrash**: Reuse scratch `Vector3`/`Color`/`Matrix4` objects and the fixed `180`-slot `PrismParticlePool` in `vfx.ts`/`meshes.ts`/`world.ts`/`engine.ts`; never rewrite `innerHTML` per frame in Solo, Split-Screen, or F3 Perf overlay.
7. **Colorblind & Accessibility Discipline**: Every gameplay cue pairs color with shape/motion/audio; `kabut_spektrum` overlay caps opacity ≤ 0.55 and auto-disables under `highContrast`/`reducedMotion`.
8. **Windows Verification Note**: In sandboxed agent shells on this machine, `pnpm test`, `pnpm build`, `git add/commit`, and `git push` require `BypassSandbox: true`, and PowerShell requires `;` rather than `&&`.

---

## 3. Changelog
- **v0.2**: Edisi Ringan PRD — Prisma Datar visual direction, Skin+Fork+Mutator, Gate Voting, 3-slot Lensa, anti-sandbagging rules.
- **v0.3**: Critique of v0.2 & playable WebGL Vertical Slice (Three.js + TypeScript + Vitest) with 2 tracks, 6 characters, 7 dimensions, Prism Burst, Seam Graze, Slipstream, Air Trick, 5 modes, and Showroom.
- **v0.4**: Critique & PRD v0.4, persistent `CONTEXT.md`, zero-thrash Solo HUD + curved SVG gauge, zero-alloc Three.js loops, cloud disposal fix, fork-aligned props/projectiles, 3-part Vehicle Rig (28-pt zero-sum), articulated drivers, 3rd track `menara_spektrum`, and hero-centric tabbed Garage.
- **v0.5**: Complete Edisi Lite scope — 6 tracks across 6 biomes & 2 GP Cups, all 12 items, `gate_dash` arena, Prism Launch, Browser Gamepad API, Live Quality Presets, Start-Grid Gantry fix, zero-thrash Split/F3 HUD, suspension bounce, apex camera, lap split delta.
- **v0.6 (*Prisma Overdrive*)**:
  - Critique & PRD v0.6 decoupling Drivers from Vehicles and deepening 3D VFX, Audio, and UI:
  - Expanded roster to **10 articulated Characters** (adding `surya`, `nirmala`, `raka`, `lintang` + living animations) and **15 sculpted Vehicles with 15 unique gameplay Abilities**, preserving the 28-pt budget and deterministic 6-racer cup grid.
  - Built zero-GC **`PrismParticlePool`** (`InstancedMesh`) + **kart neon underglow, headlight cones, pulsing ability aura rings, sonic rings, victory fireworks**, upgraded **`Prisma Lit` road sheen**, alternating high-contrast curbs, shimmering **Prisma Gate energy curtain**, and **animated world landmarks** across all 6 biomes.
  - Upgraded procedural audio to **4 music states** (`menu`, `pre_race`, 4-layer `race`, `results`), **pre-race Arena Intro fanfare**, **3-2-1-GO chord countdown**, **dual-oscillator harmonic engine**, continuous **filtered-noise drift screech**, and ability/victory/UI SFX.
  - Upgraded UI to a **4-tab Hero Garage** (`Race`, `Driver`, `Vehicle`, `Lensa`) with class filters, live Ability card, Showroom driver/vehicle/ability switcher, `?vehicle=` URL hook, pre-race **Arena Intro Banner**, and live **Vehicle Ability Pill**.

---

## 4. Next Roadmap / Backlog (For v0.7+)
1. **3–4 Player Local Split-Screen**: Extend viewport partitioning and gamepad slots `0..3` with automatic Low-preset quadrant scaling (PRD 6.8).
2. **Custom Keybind & Gamepad Remapper**: Interactive binding editor persisted inside `AccessibilitySettings`.
3. **Interactive Drift & Ability Gauge Animations / Photo Mode**: Replay buffer / slow-mo showroom freeze-frame capture.
4. **Online Relay Lobby & Deterministic Snapshot Prototype**: WebRTC/WebSocket 8-player lobby proof-of-concept matching PRD Section 9.
5. **Unity 6 + URP JSON Export Pipeline**: CLI script converting `src/data/*.ts` directly to Unity `ScriptableObject` JSON bundles.
