# Project Warpdrift v0.7 — *Chromatic Apex* Kart Racer

> **“Satu lintasan, enam cara melihatnya.”** / *“One track, six ways to see it.”*

A lightweight, 60 Hz WebGL 3D arcade kart racer built with **Three.js**, **TypeScript**, **Vite**, and **Vitest**, featuring the **Chromatic Apex** evolved *Prisma Datar* visual pipeline, **Skin + Fork + Mutator** dimension shifts, **weighted Prisma Gate voting**, **10 distinctively named drivers**, **15 sculpted vehicles with 15 unique abilities**, **3-part Vehicle Rigs**, **pooled 3D VFX**, **4-state adaptive arena audio**, and a bespoke **Motorsport Prism Atelier** UI with zero external binary assets.

---

## Key Features (v0.7)

- **Chromatic Apex Shaders, Lighting & 3D Assets**:
  - Custom GLSL `Prisma Lit v3` Fresnel rim & metallic highlight shader on vehicles/props, **`createPrismRoadMaterial`** (carbon micro-grain & wet asphalt sheen), **`createPrismTerrainMaterial`** (luminous elevation contours), and **`createPrismaPortalMaterial`** (animated swirling hexagonal Prisma Gate portal).
  - 3-point dynamic race lighting (`sunLight` soft shadows + chromatic `backLight` + hemisphere fill), instanced trackside glowing light pylons, Obsidian Mirror Showroom stage, translucent aerodynamic cockpit canopies, triple rear diffusers, brake calipers on rims, rich biome landmarks across **6 animated worlds**, and 180-slot GPU `InstancedMesh` crystal particle pool (`PrismParticlePool`).
- **Motorsport Prism Atelier UI (Zero Generic Templates)**:
  - Custom panoramic SVG **World Horizon Cards**, **10 bespoke Character Crest Emblems**, **Machine Top-Down Blueprints**, a live **5-Axis Pentagon Stat Radar Chart**, interactive **Garage Live Stage Pose & Dimension Dock**, **3-Column Championship Victory Podium**, ordinal Gold/Silver/Bronze HUD rank badges, and zero-`innerHTML`-churn telemetry HUD.
- **10 Distinct Drivers & 15 Vehicles With Unique Abilities**:
  - **10 Drivers**: **Vespera**, **Bramwell**, **Elowen**, **Kestrel**, **Cadence**, **Orpheus**, **Aurelian**, **Isolde**, **Calder**, **Oriel** — each with animated 3D accessories and signature machine.
  - **15 Vehicles (Decoupled from Drivers)**: Strictly **28 stat points** across base frames and 3-part Wheels/Wings/Trim rigs, with 15 unique abilities (`slipstream_surge`, `juggernaut_ram`, `zephyr_glide`, `apex_launch`, `beat_overdrive`, `seam_resonance`, `solar_flare`, `frost_carve`, `magma_armor`, `starlight_top`, `reef_snap`, `crystal_siphon`, `trick_ascend`, `offroad_nomad`, `warp_echo`).
- **Pre-Race Arena Intro, Countdown & 4-State Adaptive Audio**:
  - Pre-race Arena Intro fanfare + rising stadium synths, 3-2-1-GO chord countdown with **Prism Launch** rev feedback, dual-oscillator harmonic engine, continuous filtered-noise tire drift screech, and 4 dynamic music states (`menu`, `pre_race`, 4-layer `race`, `results`).
- **6 Worlds, 2 Grand Prix Cups, 6 Modes & 12 Items**:
  - **Prism Cup**: **Lembah Prisma**, **Kaldera Cermin**, **Menara Spektrum** | **Horizon Cup**: **Gua Kristal**, **Terumbu Cahaya**, **Observatorium Bintang**.
  - Modes: **Grand Prix**, **Quick Race**, **Time Attack + Ghost**, **Local 2P Split-Screen**, **Arena: Fragmen Rush**, and **Arena: Gate Dash**, supporting **Keyboard** & **Gamepad API**.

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
- **3D Kart Showroom (with Vehicle & Ability preview)**: `?showcase=kart&char=surya&vehicle=kuantum_nova&dim=kawah&action=ability&wheels=aero&wing=crystal_halo&trim=cyber`
- **Track Flyover**: `?showcase=track&track=observatorium_bintang&dim=hampa`
- **Instant Race**: `?showcase=race&track=terumbu_cahaya&char=ratri&vehicle=belati_fajar&dim=base`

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
- Local versioned PRDs (`v0.2.md`–`v0.7.md`) are kept locally inside the gitignored `docs/prd-versions/` folder to keep the repository root clean.
