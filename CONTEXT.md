# Project Context — Project Warpdrift (`Cart-X`)

> **READ THIS FIRST IN EVERY SESSION & UPDATE BEFORE PUSHING!**
> This file preserves architectural decisions, invariants, known quirks, and roadmap state so future sessions never lose context.

- **Working Title**: Project Warpdrift (`project-warpdrift`)
- **Repository**: `https://github.com/chenn19I/Cart-X` (branch: `main`)
- **Current Version**: `v0.4.0`
- **Visual Direction**: **Prisma Datar** (flat-shaded low-poly, vertex-colored + Fresnel rim shader `Prisma Lit`, spectral dimension palettes, glowing Warp Seams, zero heavy textures)
- **Tech Stack**: TypeScript `5.7.x` · Three.js `0.174.0` (WebGL + EffectComposer MSAA + UnrealBloomPass + custom shaders) · Vite `6.2.0` · Vitest `3.0.4` · Procedural Web Audio Synth
- **Active PRDs**:
  - [PRD v0.2 (Edisi Ringan)](./PRD%20%E2%80%94%20Project%20Warpdrift%20v0.2%20(Edisi%20Ringan).md)
  - [PRD v0.3 (Kritik & Evolusi)](./PRD%20%E2%80%94%20Project%20Warpdrift%20v0.3%20(Kritik%20%26%20Evolusi).md)
  - [PRD v0.4 (Kritik v0.3 & Evolusi Visual-Struktur)](./PRD%20%E2%80%94%20Project%20Warpdrift%20v0.4%20(Kritik%20v0.3%20%26%20Evolusi%20Visual-Struktur).md)

---

## 1. Architecture Map

### Root Files
- `index.html`: App shell + Google Fonts (`Orbitron`, `Chakra Petch`, `JetBrains Mono`) with safe system fallbacks.
- `package.json`: Scripts `dev`, `build` (`tsc --noEmit && vite build`), `preview`, `test` (`vitest run`).
- `play.bat`: Windows one-click launcher (`dist/` static server on `:4173` or Vite dev server on `:5173`).
- `CONTEXT.md`: Persistent session memory (always read first and keep updated).
- `README.md`: Developer & player overview, controls, URL showcase hooks.

### Data Layer (`src/data/`) — Data-Driven, Ready for Unity `ScriptableObject`/JSON Export
- `src/data/characters.ts`: 5 vehicle archetypes (`lesat`, `sentak`, `lincah`, `kokoh`, `dorong`, strictly 28 pts), 6 playable characters (`ratri`, `bayu`, `kirana`, `tala`, `gema`, `odo`), and v0.4 3-part Vehicle Rig definitions (`WHEEL_PARTS`, `WING_PARTS`, `TRIM_PALETTES`, `computeEffectiveStats`, `resolveRigColors`).
- `src/data/dimensions.ts`: 7 dimensions (`base` + 4 Lite: `kawah`, `glasir`, `lumut`, `hampa` + 2 extended: `fatamorgana`, `sirkuit`) with spectral palettes, Okabe-Ito overrides, mutators, tunnel motifs, BPM & pentatonic scales.
- `src/data/tracks.ts`: 3 tracks:
  1. `lembah_prisma` (`nusantara` biome)
  2. `kaldera_cermin` (`kaldera` biome)
  3. `menara_spektrum` (`skyline` biome — added in v0.4)
- `src/data/items.ts`: 8 Lite items (anti-sandbagging `isStrong` flags, Okabe-Ito colors, symbols).
- `src/data/lenses.ts`: 12 Lenses across 3 slots (`laju`, `tempur`, `spektrum`), 3 tiers (`redup`, `terang`, `berkilau`), Lumen costs (`120` / `280`).
- `src/data/i18n.ts`: Complete bilingual (`id` / `en`) localization dictionary.

### Game Simulation & 3D Engine (`src/game/`)
- `src/game/types.ts`: All core TypeScript interfaces (`RacerState`, `VehicleRig`, `TrackDef`, `VotingState`, `ActiveProjectile`, `WorldVfxBurst`, `TelemetrySnapshot`, `RaceConfig`, `PlayerProgress`).
- `src/game/spline.ts`: Closed Catmull-Rom spline with 720-sample arc-length LUT, right-handed orthonormal frame (`T`, `R`, `U`), and $C^1$ continuous Fork A / Fork B (`sin²(πu)` envelope) + Lap-3 Shortcut chords.
- `src/game/physics.ts`: 60 Hz deterministic-style kinematic simulation (`FIXED_DT = 1/60`), 3-level Drift Mini-Turbo, Seam Graze (`+35%`), Prism Slipstream, Glider & Facet Spin Air Trick, 2-Layer Spectrum Lens, soft bump impulses.
- `src/game/itemSystem.ts`: Gap-weighted anti-sandbagging item rolls, Item Basi (>20s warning, >30s auto mini-sprint), Gate Filter (`Prism Burst`: +38% 2.2s & +3 Fragmen), fork-aware projectiles (`pelacak`, `peluru_pantul`, `ranjau`, `jangkar_gravitasi`), and combat events.
- `src/game/voting.ts`: Position-weighted Gate Voting (1.0 rank 1 → 2.0 last rank + `+0.35` Spectrum Lens affinity), lowest-rank tie-breaker, deterministic seeded fallback.
- `src/game/ai.ts`: 4 difficulty profiles (`santai`, `normal`, `cepat`, `master`), spline racing line + boost pad targeting + hazard dodging + affinity voting.
- `src/game/audio.ts`: Zero-asset Web Audio procedural synthesizer (2-layer crossfaded adaptive music + RPM engine + Mini-Turbo/Seam Graze/Fragmen/Warp Tunnel/Hazard SFX).
- `src/game/storage.ts`: `localStorage` persistence (`warpdrift_v04_progress` with automatic migration from `warpdrift_v03_progress`).
- `src/game/shaders.ts`: Custom GLSL shaders (`createPrismaLitMaterial`, `createSkyDomeMaterial`, `createWaterMirrorMaterial`, `createAmbientParticlesMaterial`, `createBoostPadMaterial`, `createHazardMaterial`, `createWarpTunnelMaterial`, `createSpeedLinesVignetteShader`).
- `src/game/meshes.ts`: Multi-part flat-shaded kart chassis builder (4 wishbone suspension arms, cockpit, reactor core, animated steering wheel, custom wheel/wing parts, articulated driver torso+arms+living silhouette parts, zero-alloc `TrailRibbon` & `syncKartVisual`, slipstream chevrons, MT sparks).
- `src/game/world.ts`: `RaceWorld3D` managing `persistentGeos` vs `disposableGeos`, prebuilt fork-aligned tracks & props, corner chevron signposts, 3D countdown gate lights, 3 distinct biome landmark kits, independent 3D hazard bursts, multi-part pickups/projectiles, shockwave/grapple VFX bursts, and showroom stage.
- `src/game/engine.ts`: `GameEngine` orchestrating main loop, EffectComposer (`RenderPass` → `UnrealBloomPass` → `SpeedLinesPass` → `OutputPass`), Split-Screen dual viewport, 3-Race Grand Prix, Time Attack Ghost, Fragmen Rush, F3 telemetry, and Showcase/Flyover orbit camera.

### UI Layer (`src/ui/` & `src/style.css`)
- `src/ui/icons.ts`: Faceted geometric Prisma Datar SVG icon library (zero raw emojis in UI).
- `src/ui/HudController.ts`: Zero-thrash persistent HUD DOM controller with curved SVG speed/drift gauge, radial stale-item countdown SVG ring, incoming threat indicator, cached-bounds minimap, voting strip, split-screen compact HUD, and F3 perf overlay.
- `src/ui/MenuController.ts`: Hero-centric tabbed Garage (`Race`, `Kart & Rig`, `Lensa`), 3D Showroom/Flyover dock, fully localized Accessibility & Controls modals, and Results/Telemetry screen.
- `src/style.css`: Prisma Datar chamfered + 12° slanted visual language, focus-visible AA outlines, reduced-motion / high-contrast hooks.
- `src/main.ts`: App bootstrap + URL showcase hooks (`?showcase=kart|track|race&char=...&dim=...&track=...&action=...&wheels=...&wing=...&trim=...`).

### Test Suite (`tests/`)
- `tests/spline.test.ts`: Closed loop continuity, orthonormal right-handed frames, $C^1$ fork continuity & ±10% length invariant across ALL tracks in `TRACKS`.
- `tests/voting.test.ts`: Linear weights + Spectrum `+0.35` bonus, lowest-rank tie-break, seeded abstain.
- `tests/items.test.ts`: Anti-sandbagging roll gates, stale item auto-pop, Gate Filter `Prism Burst`, fork propagation on projectiles.
- `tests/physics.test.ts`: 28-pt archetype sum + zero-sum rig stats, Seam Graze +35% charge rate, Mini-Turbo trigger, 2-layer Spectrum Lens effects.

---

## 2. Non-Negotiable Invariants
1. **Strict 28-Point Vehicle Budget**: Every archetype in `VEHICLE_ARCHETYPES` sums to `28`. All `WHEEL_PARTS` and `WING_PARTS` stat modifiers must be strictly zero-sum so `computeEffectiveStats` keeps balanced builds.
2. **Fork $C^1$ Continuity & ±10% Length**: `forkA` and `forkB` on every track must use `sin²(πu)` and remain within `±10%` of `mainSpline.totalLength` (enforced by `tests/spline.test.ts`).
3. **Three.js `mergeColoredParts` Contract**: Every geometry passed to `mergeColoredParts()` must be passed through `bakeVertexColor()` first (non-indexed, `uv` deleted, `normal` + `color` attributes present) or `mergeGeometries` returns `null`.
4. **Separate Persistent vs Track Geometries**: Never push constructor-allocated geometries (`skyDome`, `cloudGeo`, `ambientParticles`, `warpTunnel`) into `disposableGeos` cleared by `clearTrack()`.
5. **Zero Per-Frame Garbage in Hot Loops**: Reuse module/class scratch `Vector3`/`Color`/`Matrix4` objects in `meshes.ts`, `world.ts`, and `engine.ts`; never rewrite `this.root.innerHTML` inside `HudController.render()` when `mountedMode` hasn't changed.
6. **Colorblind & Accessibility Discipline**: Every gameplay cue (MT levels, items, hazards, dimensions) pairs color with shape/motion/audio; keep Okabe-Ito mode, high contrast, reduced motion, HUD scale, and bilingual `id`/`en` parity intact.
7. **Windows Verification Note**: In sandboxed agent shells on this machine, `pnpm test` / `pnpm build` need `BypassSandbox: true` (sandbox blocks access to `C:\Program Files\nodejs\node.exe`), and `git push` needs `BypassSandbox: true`.

---

## 3. Changelog
- **v0.2**: Edisi Ringan PRD — Prisma Datar visual direction, Skin+Fork+Mutator, Gate Voting, 3-slot Lensa, anti-sandbagging rules.
- **v0.3**: Critique of v0.2 & playable WebGL Vertical Slice (Three.js + TypeScript + Vitest) with 2 tracks, 6 characters, 7 dimensions, Prism Burst, Seam Graze, Slipstream, Air Trick, 5 modes, and Showroom.
- **v0.4**:
  - Critique & PRD v0.4 + persistent `CONTEXT.md` + `README.md` + `.gitignore`.
  - Fixed v0.3 HUD DOM thrashing (persistent cached DOM + curved SVG gauge + radial stale-item ring + threat alert), per-frame Three.js GC allocations, premature cloud geometry disposal, shared hazard uniform bug, fork-zone prop/projectile misalignment, and inaccurate F3 material/warp telemetry.
  - Added 3rd track **`menara_spektrum`** (Skyline Biome) and expanded Grand Prix to a 3-race cup.
  - Added 3-part Vehicle Rig customization (`wheels`, `wing`, `trim`) with zero-sum stats, upgraded multi-part chassis (4 wishbone suspension arms, steering wheel, reactor core, exhausts), articulated driver arms & living silhouettes (3-segment scarf, 4 crystal shards, thruster pulses).
  - Upgraded 3D world assets (corner chevron signs, 3D countdown gate lights, multi-part item boxes & fragmen halos, independent 3D hazard pillars, shockwave & grapple VFX bursts) and redesigned UI with Orbitron/Chakra Petch/JetBrains Mono, faceted SVG icons (`src/ui/icons.ts`), hero-centric tabbed garage, and 100% EN/ID localization.

---

## 4. Next Roadmap / Backlog (For v0.5+)
1. **Complete Lite Track Roster (3 → 6 tracks)**: Add 3 more distinct tracks across 2 additional biome kits (`Gua Kristal` / `Terumbu Prisma` / `Observatorium Langit`) so Grand Prix has 2 full Cups × 3 tracks.
2. **Arena Mode 2 — Gate Dash**: Implement the second Arena Party mode from PRD v0.2 Section 8 alongside `Fragmen Rush`.
3. **Extended Items (4 post-launch Lite+ items)**: `cermin_prisma`, `magnet_fragmen`, `kabut_spektrum`, `petir_dimensi` (from PRD v0.2 7.3).
4. **Gamepad API & Custom Key Remapping**: Native controller support (Steam Deck / Xbox / DualSense layout) + interactive keybind remapper in Controls modal.
5. **Split-Screen 3–4 Player & Quality Preset Switcher**: Expose Low/Medium preset toggle (50% quadrant scale, shadow/bloom toggle) per PRD 6.8.
6. **Multiplayer Relay / Unity 6 URP Export Pipeline**: JSON/ScriptableObject exporter from `src/data/*.ts` and netcode prototype.
