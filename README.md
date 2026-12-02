# Project Warpdrift v1.0 — *CrossWorlds Evolution* Arcade Kart Racer

> **“One track, six dimensions to conquer.”**

A fast, tactile 60 Hz WebGL 3D arcade kart racer built with **Three.js**, **TypeScript**, **Vite**, and **Vitest**, featuring **hard track guardrail physics**, **sloped 3D wedge glider ramps**, **hard-surface karts & expressive stylized mascot drivers**, **cheering NPC crowds & orbiting broadcast airships**, an organized `public/assets/` art pack, **zero-clutter arcade broadcast UI**, and **adaptive 60 FPS rendering**.

---

## Key Features (v1.0.0)

- **True Arena Boundaries & Sloped Wedge Glider Ramp Physics (`src/game/physics.ts`)**:
  - Tight outer guardrail boundary collision (`TRACK_BARRIER_MARGIN = 0.15`) inside `stepRacerPhysics` & `applyBumpImpulses` with metallic wall sparks (`emitWallSparks`), inward deflection, and scrape audio (`playWallScrape`) — karts stay physically inside visible track barriers.
  - Continuous `12m` sloped ramp climb (`RAMP_LIP_HEIGHT = 2.65m`), crisp lip launch (`events.rampLaunched`), dynamic pitch (`rampPitch`), auto-deploying Glider Wings with wingtip trails, air-trick stunts, landing shockwave rings (`spawnLandingRingVfx`), and 4 ramps placed per circuit (including an immediate early ramp at `fraction: 0.095`).
- **Hard-Surface Non-Jelly 3D Visuals & Expressive Stylized Drivers (`src/game/shaders.ts` & `src/game/meshes.ts`)**:
  - Matte vulcanized rubber tires (`rubberMat`) with procedural chevron tread bump/roughness maps (`createTireTreadTexture`), machined chassis shutline detail (`createChassisDetailTexture`), sharp angular Formula aero nose cowlings (`buildAeroCowlGeo`), and matte-satin scenery materials (`createPrismaLitMaterial`).
  - All 10 original drivers rebuilt with matte tailored suits (`fabricMat`), vector-connected arms to white racing gloves, expressive sclera/iris/catchlight arcade eyes, forehead racing goggles, swept speed quills/manes/ears/horns, and turn-looking head animation.
- **Lively Circuits, Solid Guardrails & World Accessories (`src/game/world.ts` & `src/game/vfx.ts`)**:
  - Continuous red/white & neon cyan solid guardrails along main & alternate fork paths, solid `ExtrudeGeometry` wedge glider ramps with glowing overhead arches, **48 cheering grandstand spectators**, **3 waving flag marshals**, trackside racing pennants, **2 orbiting broadcast blimps**, **3 camera drones**, Course Jumbotron Billboards, layered conifer trees, and dense drift/wall/ramp sparks.
- **Zero-Clutter Broadcast Arcade UI (`src/ui/` & `public/assets/`)**:
  - 100% English arcade interface free of verbose prose or dev jargon: full-bleed `WORLD_ART_ASSETS` course tiles, compact mode cards, floating bottom-center Live Stage dock, frameless minimap, and sleek SVG speedometer gauge.
  - Backed by bespoke `public/assets/` artwork (`worlds/`, `racers/`, `ui/`) mapped via [`src/data/assets.ts`](./src/data/assets.ts).
- **10 Original Drivers, 15 Unique-Ability Machines, 6 Worlds & 12 Items**:
  - **10 Drivers**: **Vespera**, **Bramwell**, **Elowen**, **Kestrel**, **Cadence**, **Orpheus**, **Aurelian**, **Isolde**, **Calder**, **Oriel**.
  - **15 Vehicles (28-pt Stat Budget)** + **3-part Wheels/Wings/Trim Rigs** across **Prism Cup** (**Prism Valley**, **Mirror Caldera**, **Spectrum Spire**) and **Horizon Cup** (**Crystal Cavern**, **Radiant Reef**, **Star Observatory**).

---

## Quick Start

```bash
pnpm install
pnpm dev       # Start dev server on http://localhost:5173
pnpm test      # Run Vitest unit suite (22 tests)
pnpm build     # Typecheck + production bundle to dist/
```

Windows users can also launch directly via [`play.bat`](./play.bat).

### URL Showcase Hooks
- **3D Kart Showroom**: `?showcase=kart&char=surya&vehicle=kuantum_nova&dim=base&action=boost`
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
- **[CONTEXT.md](./CONTEXT.md)** — Persistent architecture & session memory (always read first and keep updated).
- Local versioned PRDs (`v0.2.md`–`v1.0.md`) are kept locally inside the gitignored `docs/prd-versions/` folder to keep the repository clean.
