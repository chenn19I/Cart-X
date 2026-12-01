# Project Warpdrift v0.8 — *CrossWorlds Overdrive* Kart Racer

> **“Satu lintasan, enam cara melihatnya.”** / *“One track, six ways to see it.”*

A 60 Hz WebGL 3D arcade kart racer built with **Three.js**, **TypeScript**, **Vite**, and **Vitest**, powered by the **CrossWorlds Overdrive** PBR + HDR studio lighting pipeline, **Skin + Fork + Mutator** dimension shifts, **weighted Travel Gate voting**, **10 distinctively named helmeted racers**, **15 sculpted multi-material machines with 15 unique abilities**, **3-part Vehicle Rigs**, **pooled 3D VFX**, **4-state adaptive arena audio**, and a high-contrast slanted arcade broadcast UI with zero external binary assets.

---

## Key Features (v0.8)

- **CrossWorlds Overdrive 3D PBR, Studio IBL & Travel Ring Pipeline**:
  - Procedural **Studio HDR IBL (`PMREMGenerator` via `createStudioEnvironmentMap`)**, **clearcoat car paint (`MeshPhysicalMaterial`)**, chrome, carbon trim, mirrored helmet visors, selective HDR bloom LED strips, and smooth vertex normals across all 15 sculpted chassis and 10 racers.
  - UV-mapped **wet-sheen charcoal asphalt (`createAsphaltRoadTextures`)** with alternating kerbs, white dashed centerlines, **checkered Start/Finish strips (`createCheckeredTexture`)**, **Fresnel-only transparent energy shield & mirror bubbles (`createShieldBubbleMaterial`)**, swirling **Golden Travel Ring** portals, and rich biome landmarks across **6 animated worlds**.
  - Royal Cobalt **3D Broadcast Showroom Arena** featuring a checkered turntable pedestal, full 360° studio light columns, rotating Golden Travel Ring centerpiece, and front-3/4 hero camera framing.
- **High-Energy Broadcast Arcade UI (`Barlow Condensed` + `Plus Jakarta Sans` + `JetBrains Mono`)**:
  - Neon Cyan double-beveled monitor frames with Championship Gold corner L-brackets (`.cw-frame`), perforated dot-mesh surfaces, Ghost-Watermark checkered section headers (`.cw-title-block`), slanted parallelogram tabs/buttons with hard yellow offset plates, and a Hyper-Magenta Hero launch CTA (`.cw-btn-cta`).
  - Hero Garage Dossier with 5 segmented arcade stat bars, single-row topbar with custom SVG `WARPDRIFT` crest (`renderWarpdriftLogoSvg`), streamlined **single-category 3D Showroom dock** (>80% unobstructed 3D stage), HDR gradient SVG speedometer gauge, and zero-`innerHTML`-churn racing HUD.
- **10 Distinct Drivers & 15 Vehicles With Unique Abilities**:
  - **10 Drivers**: **Vespera**, **Bramwell**, **Elowen**, **Kestrel**, **Cadence**, **Orpheus**, **Aurelian**, **Isolde**, **Calder**, **Oriel** — each with animated 3D accessories and signature machine.
  - **15 Vehicles (Decoupled from Drivers)**: Strictly **28 stat points** across base frames and 3-part Wheels/Wings/Trim rigs, with 15 unique abilities (`slipstream_surge`, `juggernaut_ram`, `zephyr_glide`, `apex_launch`, `beat_overdrive`, `seam_resonance`, `solar_flare`, `frost_carve`, `magma_armor`, `starlight_top`, `reef_snap`, `crystal_siphon`, `trick_ascend`, `offroad_nomad`, `warp_echo`).
- **Pre-Race Arena Intro, Countdown & 4-State Adaptive Audio**:
  - Pre-race Arena Intro checkered banner + rising stadium synths, 3-2-1-GO chord countdown with **Prism Launch** rev meter, dual-oscillator harmonic engine, continuous bandpass tire drift screech, and 4 dynamic music states (`menu`, `pre_race`, 4-layer `race`, `results`).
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
- **3D Kart Showroom (with Vehicle & Ability preview)**: `?showcase=kart&char=surya&vehicle=kuantum_nova&dim=base&action=boost`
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
- Local versioned PRDs (`v0.2.md`–`v0.8.md`) are kept locally inside the gitignored `docs/prd-versions/` folder to keep the repository root clean.
