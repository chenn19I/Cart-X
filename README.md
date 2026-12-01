# Project Warpdrift v0.4 — *Prisma Datar* Kart Racer

> **“Satu lintasan, enam cara melihatnya.”** / *“One track, six ways to see it.”*

A lightweight, 60 Hz WebGL 3D arcade kart racer built with **Three.js**, **TypeScript**, **Vite**, and **Vitest**, implementing the **Prisma Datar** aesthetic, **Skin + Fork + Mutator** dimension shifts, **weighted Prisma Gate voting**, **3-part Vehicle Rigs**, and **3-slot Lensa progression** with zero external binary assets (100% procedural 3D geometry, GLSL shaders, and Web Audio synthesis).

---

## Key Features (v0.4)

- **Prisma Datar Visual Identity**: Flat-shaded low-poly geometry with custom Fresnel rim lighting (`Prisma Lit`), 3-band sky dome + procedural stars, glowing Warp Seams, reflective mirror water, speed lines + selective HDR bloom.
- **3-Lap "Bias Puncak" Race Loop**:
  1. **Lap 1 — Base World**: Clean warm daylight; at 70% leader progress, a 6-second global **Gate Vote** opens (linear 1.0–2.0 rank weights + `+0.35` Spectrum Lens affinity).
  2. **Lap 2 — Winning Dimension**: Local **1.6s Warp Tunnel** masks the instant `< 2 ms` switch to the winning dimension's palette, sky, **C¹ Fork-A/Fork-B track route**, physics mutator, and 3D hazards. Strong hoarded items convert into **Prism Burst** (`+38%` speed, `+3 Fragmen`).
  3. **Lap 3 — Peak Bias (*Prism Overdrive*)**: Hybrid spectrum sky & pulsing seams, `+10%` music tempo, supercharged boost pads, and open **Prism Shortcut** bridges.
- **3 Tracks Across 3 Biomes**:
  - **Lembah Prisma** (*Nusantara Terraces* — Candi Bentar split-gates & stepped rice valleys)
  - **Kaldera Cermin** (*Volcanic Mirror Caldera* — mirror lake, obsidian arches & basalt columns)
  - **Menara Spektrum** (*Skyline Viaduct* — floating sky-islands, prism towers & holographic sky-rings) *(New in v0.4)*
- **6 Distinct Characters & 3-Part Vehicle Rigs**:
  - **Ratri** (`Lesat`), **Bayu** (`Kokoh`), **Kirana** (`Lincah`), **Tala** (`Sentak`), **Gema** (`Dorong`), **Odo** (`Lincah`, hue-shifting crystal entity).
  - Customize **Wheels** (`Standard`, `Aero`, `Prism Grip`), **Glider Wings** (`Delta`, `Twin Fin`, `Crystal Halo`), and **Trim Palettes** (`Signature`, `Obsidian`, `Solar`, `Cyber`) with strictly balanced **28-point** stats.
- **5 Playable Modes**: 3-Race **Grand Prix (Prism Cup)**, **Quick Race VS AI**, **Time Attack + Dimension Lab + Ghost**, **Local 2P Split-Screen**, and **Arena: Fragmen Rush**.
- **Accessibility & Telemetry**: Okabe-Ito colorblind mode, high-contrast Warp Seams, reduced motion, HUD scale (80–150%), auto-gas, steer/drift assist, bilingual **ID / EN** UI, and live `F3` performance/gate telemetry.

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
Jump straight into 3D inspection or gameplay via query parameters:
- **3D Kart Showroom**: `?showcase=kart&char=odo&dim=kawah&action=boost&wheels=aero&wing=crystal_halo&trim=cyber`
- **Track Flyover**: `?showcase=track&track=menara_spektrum&dim=hampa`
- **Instant Race**: `?showcase=race&track=lembah_prisma&char=ratri&dim=base`

---

## Controls

| Action | Solo (P1) | Split-Screen P1 | Split-Screen P2 |
|---|---|---|---|
| Steer / Gas / Brake | `WASD` or `Arrow Keys` | `W A S D` | `Arrow Keys` |
| Drift & Mini-Turbo / Air Trick | `Space` or `Left Shift` | `Space` | `Right Shift` or `/` |
| Use Item | `E`, `F`, or `Enter` | `E` or `F` | `.` or `M` |
| Gate Vote (Pick / Cycle) | `1` `2` `3` or `V` | `1` `2` or `V` | `9` `0` or `O` |
| Pause / Telemetry HUD | `Esc` or `P` / `F3` | `Esc` or `P` / `F3` | — |

---

## Documentation
- **[CONTEXT.md](./CONTEXT.md)** — Persistent architecture & session memory (read & update on every session).
- **[PRD v0.4](./PRD%20%E2%80%94%20Project%20Warpdrift%20v0.4%20(Kritik%20v0.3%20%26%20Evolusi%20Visual-Struktur).md)** — Critique of v0.3 & v0.4 visual/structural evolution specs.
- **[PRD v0.3](./PRD%20%E2%80%94%20Project%20Warpdrift%20v0.3%20(Kritik%20%26%20Evolusi).md)** — Mechanical evolution & data schemas.
- **[PRD v0.2](./PRD%20%E2%80%94%20Project%20Warpdrift%20v0.2%20(Edisi%20Ringan).md)** — Lightweight core design & KPI baseline.
