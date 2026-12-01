# Project Warpdrift v0.5 — *Prisma Datar* Kart Racer

> **“Satu lintasan, enam cara melihatnya.”** / *“One track, six ways to see it.”*

A lightweight, 60 Hz WebGL 3D arcade kart racer built with **Three.js**, **TypeScript**, **Vite**, and **Vitest**, implementing the **Prisma Datar** aesthetic, **Skin + Fork + Mutator** dimension shifts, **weighted Prisma Gate voting**, **3-part Vehicle Rigs**, **12-item tactical combat**, and **3-slot Lensa progression** with zero external binary assets (100% procedural 3D geometry, GLSL shaders, and Web Audio synthesis).

---

## Key Features (v0.5)

- **Prisma Datar Visual Identity**: Flat-shaded low-poly geometry with Fresnel rim lighting (`Prisma Lit`), 3-color + aurora sky dome, glowing Warp Seams, reflective mirror water, selective HDR bloom, and live **Low / Medium / High** quality presets.
- **3-Lap "Bias Puncak" Race Loop & Prism Launch**:
  - **Start Grid & Prism Launch**: Time your throttle during the 3D Countdown Gantry (`0.25s..1.35s` before `GO!`) for an explosive **+34% Prism Launch**!
  - **Lap 1 — Base World**: At 70% leader progress, a 6-second global **Gate Vote** opens (linear 1.0–2.0 rank weights + `+0.35` Spectrum Lens affinity).
  - **Lap 2 — Winning Dimension**: Local **1.6s Warp Tunnel** masks the `< 2 ms` shift into the winning dimension's palette, sky, **C¹ Fork-A/Fork-B track route**, physics mutator, and 3D hazards. Strong hoarded items convert into **Prism Burst** (`+38%` speed, `+3 Fragmen`).
  - **Lap 3 — Peak Bias (*Prism Overdrive*)**: Hybrid spectrum sky & pulsing seams, `+10%` music tempo, supercharged boost pads, and open **Prism Shortcut** bridges.
- **6 Tracks Across 6 Biomes & 2 Grand Prix Cups**:
  - **Prism Cup**: **Lembah Prisma** (*Nusantara Terraces*), **Kaldera Cermin** (*Volcanic Caldera*), **Menara Spektrum** (*Skyline Viaduct*).
  - **Horizon Cup**: **Gua Kristal** (*Crystal Cavern*), **Terumbu Cahaya** (*Sunlit Coral Reef*), **Observatorium Bintang** (*Astral Observatory*).
- **6 Distinct Characters & 3-Part Vehicle Rigs**:
  - **Ratri** (`Lesat`), **Bayu** (`Kokoh`), **Kirana** (`Lincah`), **Tala** (`Sentak`), **Gema** (`Dorong`), **Odo** (`Lincah`, hue-shifting crystal entity).
  - Customize **Wheels**, **Glider Wings**, and **Trim Palettes** with strictly balanced **28-point** zero-sum stats.
- **6 Playable Modes**: **Grand Prix (2 Cups)**, **Quick Race VS AI**, **Time Attack + Dimension Lab + Ghost**, **Local 2P Split-Screen**, **Arena: Fragmen Rush**, and **Arena: Gate Dash**.
- **Full 12-Item Roster & Gamepad Support**: Includes **Cermin Prisma** (reflector), **Magnet Fragmen** (18m pull), **Kabut Spektrum** (accessibility-safe mist), and **Petir Dimensi** (lightning strike), playable with **Keyboard** or **Xbox / DualSense / Steam Deck Gamepads**!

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
- **3D Kart Showroom**: `?showcase=kart&char=odo&dim=kawah&action=boost&wheels=aero&wing=crystal_halo&trim=cyber`
- **Track Flyover**: `?showcase=track&track=observatorium_bintang&dim=hampa`
- **Instant Race**: `?showcase=race&track=terumbu_cahaya&char=ratri&dim=base`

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
- **[PRD v0.5](./PRD%20%E2%80%94%20Project%20Warpdrift%20v0.5%20(Kritik%20v0.4%20%26%20Kelengkapan%20Edisi%20Lite).md)** — v0.4 critique & full Lite v0.5 expansion specs.
- **[PRD v0.4](./PRD%20%E2%80%94%20Project%20Warpdrift%20v0.4%20(Kritik%20v0.3%20%26%20Evolusi%20Visual-Struktur).md)** — v0.3 critique & visual/structural evolution specs.
- **[PRD v0.3](./PRD%20%E2%80%94%20Project%20Warpdrift%20v0.3%20(Kritik%20%26%20Evolusi).md)** — Mechanical evolution & data schemas.
- **[PRD v0.2](./PRD%20%E2%80%94%20Project%20Warpdrift%20v0.2%20(Edisi%20Ringan).md)** — Lightweight core design & KPI baseline.
