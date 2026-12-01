# Project Context — Project Warpdrift (`Cart-X`)

> **READ THIS FIRST IN EVERY SESSION & UPDATE BEFORE PUSHING!**
> This file preserves architectural decisions, invariants, known quirks, and roadmap state so future sessions never lose context.

- **Working Title**: Project Warpdrift (`project-warpdrift`)
- **Repository**: `https://github.com/chenn19I/Cart-X` (branch: `main`)
- **Current Version**: `v0.5.0`
- **Visual Direction**: **Prisma Datar** (flat-shaded low-poly, vertex-colored + Fresnel rim shader `Prisma Lit`, spectral dimension palettes, glowing Warp Seams, zero heavy textures)
- **Tech Stack**: TypeScript `5.7.x` · Three.js `0.174.0` (WebGL + EffectComposer MSAA + UnrealBloomPass + custom shaders) · Vite `6.2.0` · Vitest `3.0.4` · Procedural Web Audio Synth · Browser Gamepad API
- **Active PRDs**:
  - [PRD v0.2 (Edisi Ringan)](./PRD%20%E2%80%94%20Project%20Warpdrift%20v0.2%20(Edisi%20Ringan).md)
  - [PRD v0.3 (Kritik & Evolusi)](./PRD%20%E2%80%94%20Project%20Warpdrift%20v0.3%20(Kritik%20%26%20Evolusi).md)
  - [PRD v0.4 (Kritik v0.3 & Evolusi Visual-Struktur)](./PRD%20%E2%80%94%20Project%20Warpdrift%20v0.4%20(Kritik%20v0.3%20%26%20Evolusi%20Visual-Struktur).md)
  - [PRD v0.5 (Kritik v0.4 & Kelengkapan Edisi Lite)](./PRD%20%E2%80%94%20Project%20Warpdrift%20v0.5%20(Kritik%20v0.4%20%26%20Kelengkapan%20Edisi%20Lite).md)

---

## 1. Architecture Map

### Root Files
- `index.html`: App shell + Google Fonts (`Orbitron`, `Chakra Petch`, `JetBrains Mono`) with safe system fallbacks.
- `package.json`: Scripts `dev`, `build` (`tsc --noEmit && vite build`), `preview`, `test` (`vitest run`).
- `play.bat`: Windows one-click launcher (`dist/` static server on `:4173` or Vite dev server on `:5173`).
- `CONTEXT.md`: Persistent session memory (always read first and keep updated).
- `README.md`: Developer & player overview, controls, URL showcase hooks.

### Data Layer (`src/data/`) — Data-Driven, Ready for Unity `ScriptableObject`/JSON Export
- `src/data/characters.ts`: 5 vehicle archetypes (`lesat`, `sentak`, `lincah`, `kokoh`, `dorong`, strictly 28 pts), 6 playable characters (`ratri`, `bayu`, `kirana`, `tala`, `gema`, `odo`), and 3-part Vehicle Rig definitions (`WHEEL_PARTS`, `WING_PARTS`, `TRIM_PALETTES`, `computeEffectiveStats`, `resolveRigColors`).
- `src/data/dimensions.ts`: 7 dimensions (`base` + 4 Lite: `kawah`, `glasir`, `lumut`, `hampa` + 2 extended: `fatamorgana`, `sirkuit`) with spectral palettes, Okabe-Ito overrides, mutators, tunnel motifs, BPM & pentatonic scales.
- `src/data/tracks.ts`: **Full 6-Track Lite Roster & 2 Grand Prix Cups (`GRAND_PRIX_CUPS`)**:
  - *Prism Cup*: `lembah_prisma` (`nusantara`), `kaldera_cermin` (`kaldera`), `menara_spektrum` (`skyline`)
  - *Horizon Cup*: `gua_kristal` (`cavern`), `terumbu_cahaya` (`reef`), `observatorium_bintang` (`astral`)
- `src/data/items.ts`: **All 12 PRD items** (8 core Lite + `cermin_prisma`, `magnet_fragmen`, `kabut_spektrum`, `petir_dimensi`), Okabe-Ito colors, strong-item flags.
- `src/data/lenses.ts`: 12 Lenses across 3 slots (`laju`, `tempur`, `spektrum`), 3 tiers (`redup`, `terang`, `berkilau`), Lumen costs (`120` / `280`).
- `src/data/i18n.ts`: Complete bilingual (`id` / `en`) localization dictionary.

### Game Simulation & 3D Engine (`src/game/`)
- `src/game/types.ts`: Core TypeScript interfaces (`RacerState`, `VehicleRig`, `TrackDef`, `CupId`, `QualityPreset`, `VotingState`, `ActiveProjectile`, `TelemetrySnapshot`, `RaceConfig`, `PlayerProgress`).
- `src/game/spline.ts`: Closed Catmull-Rom spline with 720-sample arc-length LUT, right-handed orthonormal frame (`T`, `R`, `U`), and $C^1$ continuous Fork A / Fork B (`sin²(πu)` envelope) + Lap-3 Shortcut chords.
- `src/game/physics.ts`: 60 Hz kinematic simulation (`FIXED_DT = 1/60`), 3-level Drift Mini-Turbo, Seam Graze (`+35%`), Prism Slipstream, Glider & Facet Spin Air Trick, 2-Layer Spectrum Lens, soft bump impulses, `magnetTimer` 18m Fragmen pull, lap split delta tracking, and visual suspension bounce (`suspensionDip`).
- `src/game/itemSystem.ts`: Gap-weighted anti-sandbagging rolls across all 12 items, Item Basi (>20s warning, >30s auto mini-sprint), Gate Filter (`Prism Burst`: +38% 2.2s & +3 Fragmen), `cermin_prisma` projectile reflection, `petir_dimensi` lightning strike, `kabut_spektrum` mist, and fork-aware projectiles.
- `src/game/voting.ts`: Position-weighted Gate Voting (1.0 rank 1 → 2.0 last rank + `+0.35` Spectrum Lens affinity), lowest-rank tie-breaker, deterministic seeded fallback.
- `src/game/ai.ts`: 4 difficulty profiles (`santai`, `normal`, `cepat`, `master`), spline racing line + boost pad targeting + hazard dodging + 12-item AI logic + affinity voting.
- `src/game/gamepad.ts`: Zero-dependency Browser Gamepad API polling for P1 & P2 (Xbox / DualSense / Steam Deck standard mapping with deadzones & edge-triggered action buttons).
- `src/game/audio.ts`: Zero-asset Web Audio procedural synthesizer (2-layer crossfaded adaptive music + RPM engine + SFX).
- `src/game/storage.ts`: `localStorage` persistence (`warpdrift_v05_progress` with fallback migration from `v04`/`v03`).
- `src/game/shaders.ts`: Custom GLSL shaders (`Prisma Lit`, 3-color + aurora sky dome, mirror water, ambient particles, boost pad, hazard, warp tunnel, speed lines).
- `src/game/meshes.ts`: Multi-part flat-shaded kart chassis builder (4 wishbone suspension arms, cockpit, reactor core, animated steering wheel, custom wheel/wing parts, articulated driver arms & living silhouettes, `mirrorShell`, `magnetRing`, `brakeLight`, `suspensionDip` spring bounce, zero-alloc `TrailRibbon` & `syncKartVisual`).
- `src/game/world.ts`: `RaceWorld3D` managing `persistentGeos` vs `disposableGeos`, prebuilt fork-aligned tracks & props, corner chevron signposts, dedicated Start-Grid Countdown Gantry (`s = 36`) + start grid markings + Prisma Gate (`s = 0`), **6 distinct biome landmark kits**, independent 3D hazard bursts, multi-part pickups/projectiles, Gate Dash 3D checkpoint portal, shockwave/grapple/lightning/prism-burst VFX, and quality preset scaling.
- `src/game/engine.ts`: `GameEngine` orchestrating main loop, EffectComposer (`RenderPass` → `UnrealBloomPass` → `SpeedLinesPass` → `OutputPass`), Quality Presets (`low`/`medium`/`high`), Prism Launch countdown boost, Gate Dash Arena mode, 2-Cup 3-Race Grand Prix, Time Attack Ghost, Fragmen Rush, 2P Split-Screen, Gamepad + Keyboard merge, F3 telemetry, and Showcase/Flyover orbit camera.

### UI Layer (`src/ui/` & `src/style.css`)
- `src/ui/icons.ts`: Faceted geometric Prisma Datar SVG icon library (zero raw emojis in UI).
- `src/ui/HudController.ts`: True zero-`innerHTML`-churn HUD controller (Solo, Split-Screen, and F3 Perf overlay) with curved SVG speed/drift gauge, radial stale-item countdown SVG ring, incoming threat indicator, lap split delta badge, accessible Spectrum Mist overlay, Prism Launch prompt, Gate Dash HUD & minimap target, and cached-bounds minimap.
- `src/ui/MenuController.ts`: Hero-centric tabbed Garage (`Race`, `Kart & Rig`, `Lensa`) with 6 tracks, 2 GP Cups, 6 modes, live Gamepad indicator, Quality Preset selector, 3D Showroom/Flyover dock, fully localized Accessibility & Controls modals, and Results/Telemetry screen.
- `src/style.css`: Prisma Datar chamfered + 12° slanted visual language, focus-visible AA outlines, reduced-motion / high-contrast hooks.
- `src/main.ts`: App bootstrap + URL showcase hooks.

### Test Suite (`tests/`)
- `tests/spline.test.ts`: Closed loop continuity, orthonormal right-handed frames, $C^1$ fork continuity & ±10% length invariant across ALL 6 tracks in `TRACKS`, plus 2-cup `GRAND_PRIX_CUPS` integrity.
- `tests/voting.test.ts`: Linear weights + Spectrum `+0.35` bonus, lowest-rank tie-break, seeded abstain.
- `tests/items.test.ts`: Anti-sandbagging roll gates, stale item auto-pop, Gate Filter `Prism Burst`, fork propagation, `cermin_prisma` reflection, `petir_dimensi` rules, `magnet_fragmen` & `kabut_spektrum`.
- `tests/physics.test.ts`: 28-pt archetype sum + zero-sum rig stats, Seam Graze +35% charge rate, Mini-Turbo trigger, 2-layer Spectrum Lens effects, and 18m magnet Fragmen pull.

---

## 2. Non-Negotiable Invariants
1. **Strict 28-Point Vehicle Budget**: Every archetype in `VEHICLE_ARCHETYPES` sums to `28`. All `WHEEL_PARTS` and `WING_PARTS` stat modifiers must be strictly zero-sum so `computeEffectiveStats` keeps balanced builds.
2. **Fork $C^1$ Continuity & ±10% Length**: `forkA` and `forkB` on every track must use `sin²(πu)` and remain within `±10%` of `mainSpline.totalLength` (enforced by `tests/spline.test.ts`).
3. **Three.js `mergeColoredParts` Contract**: Every geometry passed to `mergeColoredParts()` must be passed through `bakeVertexColor()` first (non-indexed, `uv` deleted, `normal` + `color` attributes present) or `mergeGeometries` returns `null`.
4. **Separate Persistent vs Track Geometries**: Never push constructor-allocated geometries (`skyDome`, `cloudGeo`, `ambientParticles`, `warpTunnel`) into `disposableGeos` cleared by `clearTrack()`.
5. **Zero Per-Frame Garbage & Zero `innerHTML` Thrash**: Reuse scratch `Vector3`/`Color`/`Matrix4` objects in `meshes.ts`, `world.ts`, and `engine.ts`; never rewrite `innerHTML` per frame in Solo, Split-Screen, or F3 Perf overlay.
6. **Colorblind & Accessibility Discipline**: Every gameplay cue pairs color with shape/motion/audio; `kabut_spektrum` overlay caps opacity ≤ 0.55 and auto-disables under `highContrast`/`reducedMotion`.
7. **Windows Verification Note**: In sandboxed agent shells on this machine, `pnpm test`, `pnpm build`, `git add/commit`, and `git push` require `BypassSandbox: true`.

---

## 3. Changelog
- **v0.2**: Edisi Ringan PRD — Prisma Datar visual direction, Skin+Fork+Mutator, Gate Voting, 3-slot Lensa, anti-sandbagging rules.
- **v0.3**: Critique of v0.2 & playable WebGL Vertical Slice (Three.js + TypeScript + Vitest) with 2 tracks, 6 characters, 7 dimensions, Prism Burst, Seam Graze, Slipstream, Air Trick, 5 modes, and Showroom.
- **v0.4**: Critique & PRD v0.4, persistent `CONTEXT.md`, zero-thrash Solo HUD + curved SVG gauge, zero-alloc Three.js loops, cloud disposal fix, fork-aligned props/projectiles, 3-part Vehicle Rig (28-pt zero-sum), articulated drivers, 3rd track `menara_spektrum`, and hero-centric tabbed Garage.
- **v0.5**:
  - Critique & PRD v0.5 completing the full **Edisi Lite** feature scope: **6 tracks across 6 biomes** (`gua_kristal` Cavern, `terumbu_cahaya` Reef, `observatorium_bintang` Astral) & **2 Grand Prix Cups** (`prism_cup` & `horizon_cup`).
  - Completed **all 12 PRD items** (`cermin_prisma`, `magnet_fragmen`, `kabut_spektrum`, `petir_dimensi`) with 3D mirror shell, magnet aura, lightning bolt VFX, and accessible mist overlay.
  - Added **Arena Mode 2 (`gate_dash`)**, **Prism Launch** countdown boost mechanic, **Browser Gamepad API** (`src/game/gamepad.ts`) for P1/P2, and live **Quality Presets** (`low`/`medium`/`high`).
  - Fixed start-grid Countdown Light Gantry placement (`s = 36` facing grid boxes at `s = 7..28`), eliminated remaining split-screen/F3 `innerHTML` churn, and added `suspensionDip` spring bounce + dynamic apex camera + lap split delta HUD.

---

## 4. Next Roadmap / Backlog (For v0.6+)
1. **3–4 Player Local Split-Screen**: Extend viewport partitioning and gamepad slots `0..3` with automatic Low-preset quadrant scaling (PRD 6.8).
2. **Custom Keybind & Gamepad Remapper**: Interactive binding editor persisted inside `AccessibilitySettings`.
3. **Audio Polish (Engine Harmonics & Drift Screech Layer)**: Multi-oscillator chordal engine filter + filtered noise drift tire hiss in `audio.ts`.
4. **Online Relay Lobby & Deterministic Snapshot Prototype**: WebRTC/WebSocket 8-player lobby proof-of-concept matching PRD Section 9.
5. **Unity 6 + URP JSON Export Pipeline**: CLI script converting `src/data/*.ts` directly to Unity `ScriptableObject` JSON bundles.
