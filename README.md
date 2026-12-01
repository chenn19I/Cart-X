# Project Warpdrift v0.9 — *CrossWorlds Definitive* Kart Racer

> **“One track, six dimensions to conquer.”**

A smooth 60 Hz WebGL 3D arcade kart racer built with **Three.js**, **TypeScript**, **Vite**, and **Vitest**, featuring the **CrossWorlds Definitive** visual asset pipeline (`public/assets/`), 100% English arcade broadcast UI, dynamic resolution smoothness scaling, **Skin + Fork + Mutator** dimension shifts, **weighted Travel Gate voting**, **10 helmeted racers with portraits**, **15 sculpted multi-material machines with 15 unique abilities**, **3-part Vehicle Rigs**, **pooled 3D VFX**, and **4-state adaptive arena audio**.

---

## Key Features (v0.9)

- **CrossWorlds Definitive Visual Asset Pack (`public/assets/` & `src/data/assets.ts`)**:
  - Dedicated organized asset tree under [`public/assets/`](./public/assets/): 6 wide world banners (`public/assets/worlds/`), 10 custom racer portraits (`public/assets/racers/`), plus CrossWorlds Championship hero key art & Travel Ring flare (`public/assets/ui/`).
  - Rendered both across UI cards (World Select, Driver Roster, Hero Dossier, Podium Results, Racing HUD driver chip, and Travel Gate Vote header) and live in 3D inside **Course Jumbotron Billboards** flanking every track's start straight.
- **Smoothness & Render Pipeline Engineering (`src/game/engine.ts` & `src/style.css`)**:
  - Half-resolution `UnrealBloomPass`, balanced `2×` MSAA target, and an EMA **dynamic DPR scaler (`adaptiveScale` `0.72`–`1.0`)** that adapts resolution under frame load while snapping back on race start.
  - Direct `renderer.render()` fast path skipping `EffectComposer` when bloom is disabled/idle or on Low preset, zero-allocation `sortedRacers` placement updates in `fixedStep()`, throttled `3.5m` directional sun shadow snapping, single-draw-call merged shard pickups (`fragCombinedGeo`), and live UI cards freed from expensive `backdrop-filter: blur(...)`.
- **Elevated 3D Kart, Driver & Circuit Detail**:
  - Procedural **asphalt `bumpMap`** (`createAsphaltRoadTextures`), **Studio HDR IBL (`PMREMGenerator`)**, clearcoat car paint (`MeshPhysicalMaterial`), steering column digital LED dash, ventilated brake rotors + calipers, checkered nose inlay, chin winglets, 5-strake rear diffusers, helmet chin-bars & brow rims, suit V-chevrons, **Start-Straight Spectator Grandstands**, and **smooth terrain mountain normals**.
- **100% English Broadcast Arcade UI (`Barlow Condensed` + `Plus Jakarta Sans` + `JetBrains Mono`)**:
  - Unified English localization across all menus, HUD overlays, controls, and telemetry (`warpdrift_v09_progress`), slanted CrossWorlds frames (`.cw-frame`), Hero Dossier with 5 segmented stat bars, and streamlined single-category **3D Showroom dock**.
- **10 Drivers, 15 Vehicles With Unique Abilities, 6 Worlds & 12 Items**:
  - **10 Drivers**: **Vespera**, **Bramwell**, **Elowen**, **Kestrel**, **Cadence**, **Orpheus**, **Aurelian**, **Isolde**, **Calder**, **Oriel**.
  - **15 Vehicles (28-pt Stat Budget)**: Decoupled chassis & 3-part Wheels/Wings/Trim rigs with 15 unique abilities (`slipstream_surge`, `juggernaut_ram`, `zephyr_glide`, `apex_launch`, `beat_overdrive`, `seam_resonance`, `solar_flare`, `frost_carve`, `magma_armor`, `starlight_top`, `reef_snap`, `crystal_siphon`, `trick_ascend`, `offroad_nomad`, `warp_echo`).
  - **2 Grand Prix Cups**: *Prism Cup* (**Prism Valley**, **Mirror Caldera**, **Spectrum Spire**) & *Horizon Cup* (**Crystal Cavern**, **Radiant Reef**, **Star Observatory**) across 6 modes including **Local 2P Split-Screen**, **Arena: Shard Rush**, and **Arena: Gate Dash**.

---

## Quick Start

```bash
pnpm install
pnpm dev       # Start dev server on http://localhost:5173
pnpm test      # Run Vitest unit suite
pnpm build     # Typecheck + production bundle to dist/
```

Windows users can also launch directly via [`play.bat`](./play.bat).

### URL Showcase Hooks
- **3D Kart Showroom (Vehicle & Ability preview)**: `?showcase=kart&char=surya&vehicle=kuantum_nova&dim=base&action=boost`
- **Track Flyover**: `?showcase=track&track=observatorium_bintang&dim=hampa`
- **Instant Race**: `?showcase=race&track=lembah_prisma&char=ratri&vehicle=belati_fajar`

---

## Controls

| Action | Solo (P1) | Split-Screen P1 | Split-Screen P2 | Gamepad (P1 / P2) |
|---|---|---|---|---|
| Steer / Gas / Brake | `WASD` or `Arrows` | `W A S D` | `Arrow Keys` | `Left Stick` / `RT` / `LT` (`A`/`B`) |
| Drift / Air Trick | `Space` or `Left Shift` | `Space` | `Right Shift` or `/` | `RB` / `LB` / `X` |
| Use Item | `E`, `F`, or `Enter` | `E` or `F` | `.` or `M` | `Y` |
| Gate Vote | `1` `2` `3` or `V` | `1` `2` or `V` | `9` `0` or `O` | `D-Pad Up` / `View` |
| Pause / F3 Telemetry | `Esc` or `P` / `F3` | `Esc` or `P` / `F3` | — | `Start` |

---

## Documentation
- **[CONTEXT.md](./CONTEXT.md)** — Persistent architecture & session memory (read & update on every session).
- Local versioned PRDs (`v0.2.md`–`v0.9.md`) are kept locally inside the gitignored `docs/prd-versions/` folder to keep the repository root clean.
