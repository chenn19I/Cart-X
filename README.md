# Project Warpdrift v0.6 — *Prisma Overdrive* Kart Racer

> **“Satu lintasan, enam cara melihatnya.”** / *“One track, six ways to see it.”*

A lightweight, 60 Hz WebGL 3D arcade kart racer built with **Three.js**, **TypeScript**, **Vite**, and **Vitest**, implementing the **Prisma Datar** aesthetic, **Skin + Fork + Mutator** dimension shifts, **weighted Prisma Gate voting**, **10 articulated drivers**, **15 distinct vehicles with 15 unique abilities**, **3-part Vehicle Rigs**, **pooled 3D VFX**, and **4-state adaptive arena audio** with zero external binary assets (100% procedural 3D geometry, GLSL shaders, and Web Audio synthesis).

---

## Key Features (v0.6)

- **Prisma Overdrive 3D Visuals & Pooled VFX (`PrismParticlePool`)**:
  - Upgraded `Prisma Lit` Fresnel rim shader on both karts and track surfaces, dual-band aurora sky dome, high-contrast alternating track curbs, shimmering **Prisma Gate** energy curtain, animated landmarks on every biome, neon kart underglow, volumetric headlight cones, rotating ability aura rings, and a zero-GC 180-slot `InstancedMesh` crystal particle pool (drift sparks, jump landing dust, ambient character auras, ability starbursts, sonic rings, and victory fireworks).
- **Pre-Race Arena Intro, Countdown & 4-State Adaptive Audio**:
  - Dedicated **Arena Intro** banner and ascending fanfare, 3-2-1-GO multi-tone countdown with **Prism Launch** rev pitch, dual-oscillator harmonic engine synth, continuous bandpass-filtered tire drift screech, and 4 dynamic music states (`menu`, `pre_race`, 4-layer `race`, `results`).
- **10 Playable Drivers & 15 Vehicles With Unique Abilities**:
  - **10 Drivers**: **Ratri**, **Bayu**, **Kirana**, **Tala**, **Gema**, **Odo**, **Surya**, **Nirmala**, **Raka**, **Lintang** — each with a distinct articulated 3D silhouette (`scarf`, `helmet`, `antenna`, `rocket`, `speaker`, `crystal`, `suncrest`, `halo_crown`, `forge_horns`, `astral_cowl`) and default signature vehicle.
  - **15 Vehicles (Decoupled from Drivers)**: Every chassis is uniquely sculpted, sums strictly to **28 stat points**, supports 3-part **Wheels / Wings / Trim** customization, and brings 1 unique active/passive ability (`slipstream_surge`, `juggernaut_ram`, `zephyr_glide`, `apex_launch`, `beat_overdrive`, `seam_resonance`, `solar_flare`, `frost_carve`, `magma_armor`, `starlight_top`, `reef_snap`, `crystal_siphon`, `trick_ascend`, `offroad_nomad`, `warp_echo`).
- **6 Tracks Across 6 Animated Worlds & 2 Grand Prix Cups**:
  - **Prism Cup**: **Lembah Prisma** (*Nusantara Terraces*), **Kaldera Cermin** (*Volcanic Caldera*), **Menara Spektrum** (*Skyline Viaduct*).
  - **Horizon Cup**: **Gua Kristal** (*Crystal Cavern*), **Terumbu Cahaya** (*Sunlit Coral Reef*), **Observatorium Bintang** (*Astral Observatory*).
- **3-Lap "Bias Puncak" Loop, 6 Modes, 12 Items & Gamepad Support**:
  - Weighted Gate Voting (Lap 1 70%), local Warp Tunnel transitions into C¹ Fork-A/Fork-B (Lap 2), Peak Bias *Prism Overdrive* shortcuts (Lap 3), **Grand Prix**, **Quick Race**, **Time Attack + Ghost**, **Local 2P Split-Screen**, **Arena: Fragmen Rush**, **Arena: Gate Dash**, **12 tactical items**, and **Xbox / DualSense / Steam Deck Gamepad** support.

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
- **[PRD v0.6](./PRD%20%E2%80%94%20Project%20Warpdrift%20v0.6%20(Kritik%20v0.5%2C%2010%20Karakter%2C%2015%20Kendaraan%2C%20VFX%203D%20%26%20Audio%20Arena).md)** — v0.5 critique & 10-character, 15-vehicle/ability, 3D VFX & Arena Audio specification.
- **[PRD v0.5](./PRD%20%E2%80%94%20Project%20Warpdrift%20v0.5%20(Kritik%20v0.4%20%26%20Kelengkapan%20Edisi%20Lite).md)** — v0.4 critique & full Lite v0.5 expansion specs.
- **[PRD v0.4](./PRD%20%E2%80%94%20Project%20Warpdrift%20v0.4%20(Kritik%20v0.3%20%26%20Evolusi%20Visual-Struktur).md)** — v0.3 critique & visual/structural evolution specs.
- **[PRD v0.3](./PRD%20%E2%80%94%20Project%20Warpdrift%20v0.3%20(Kritik%20%26%20Evolusi).md)** — Mechanical evolution & data schemas.
- **[PRD v0.2](./PRD%20%E2%80%94%20Project%20Warpdrift%20v0.2%20(Edisi%20Ringan).md)** — Lightweight core design & KPI baseline.
