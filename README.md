# Project Warpdrift v1.4 — *3D CC0 Fleet & UI Glossy Overhaul*

> **“One track, six dimensions to conquer.”**

A fast, tactile 60 Hz WebGL 3D arcade kart racer built with **Three.js**, **TypeScript**, **Vite**, and **Vitest**, featuring a **106-model binary `.glb` library** (**CC0 1.0 Public Domain** KenneyNL animated pilots, vehicles, wheels, stadium props, and **100% Original** Warpdrift models), **WebGL-rendered 3D PNG thumbnails**, **100% manual sharp-corner physics (`steerAssist: false` default)**, **Cross-Boost Overdrive**, **3× Multi-Trick aerial stunt chains**, **CrossWorlds-style live Crosstalk HUD & Rival Proximity Strip**, **six ~2-minute grand circuits (`5.8–6.1 km`)**, **36 genuine CC0 recorded SFX**, and a **live broadcast race commentator** (**Browser Web Speech API**, **Gemini TTS**, and **ElevenLabs TTS**).

> **IP & Licensing Note**: Every distributed asset in Project Warpdrift is either 100% original or verified **CC0 1.0 Public Domain** (`KenneyNL/*` and `Calinou/kenney-interface-sounds`). Proprietary third-party IP (Nintendo / *Mario Kart* / SEGA / Sonic Retro / GameBanana / Spriters Resource / AlphaCoders) is strictly excluded.

---

## What’s New in v1.4.0

- **40 New Texture-Embedded CC0 1.0 `.glb` Models (`scripts/fetch-cc0-fleet.mjs`, `public/assets/models/`, `106` total `.glb`s)**:
  - **10 Animated Drivers (`cc0_pilot_ratri`..`cc0_pilot_lintang`)**: Kenney *Mini-Characters* with embedded `Textures/colormap.png` textures and normalized orientation/scale.
  - **15 Distinct Racing Karts (`cc0_kart_dawnblade`..`cc0_kart_quantumnova`)**: Curated across Kenney `car`, `toy-car`, `racing`, and `space` kits, mapped per cockpit in `src/data/cc0Defaults.ts` (`hideDriver: true` on enclosed hulls, wheel suppression on hover `cc0_kart_quantumnova`).
  - **3 3D Wheels, 2 Items & 10 Stadium/Biome Props**: `cc0_wheel_racing`, `cc0_wheel_dark`, `cc0_wheel_truck`, `cc0_item_coin_gold`, plus `grandstand_covered_cc0`, `grandstand_cc0`, `pits_garage_cc0`, `racing_billboard_cc0`, `overhead_lights_cc0`, `flag_checkers_cc0`, `banner_tower_red_cc0`, `banner_tower_green_cc0`, `space_crystal_cc0`, and `space_dish_cc0`.
- **40 WebGL-Rendered `256×256` 3D PNG Thumbnails & Glossy UI Overhaul (`src/data/assets.ts`, `src/ui/icons.ts`, `src/style.css`, `public/assets/ui/hero_keyart.png`)**:
  - Updated **Machines & Parts** vehicle and tire thumbnails (`cc0_kart_*.png`, `cc0_wheel_*.png`), regenerated original 16:9 `hero_keyart.png`, upgraded all 12 item icons to multi-layer gradient + outline SVGs, and added metallic prism panel bevel sheen & card framing.
  - Removed lazy image deferral on **3D Model Library** thumbnails (`MenuController.ts`) so modal cards render immediately without blank tiles.
- **Default Showroom, Race & Stadium Hydration (`src/game/meshes.ts`, `src/game/modelLoader.ts`, `src/game/engine.ts`, `src/game/world.ts`)**:
  - Showroom and all 6 race participants default to the textured CC0 pilot + kart + wheel rigs, preloaded smoothly via two-wave `preloadCore()` and `startRace()`.
  - Brightened stadium & dimensional arena lighting (`hemiLight: 0.78 / 1.18`, `sunLight: 1.65 / 1.98`) and populated trackside scenery with aligned grandstands, pit garages, billboards, light towers, checkered flags, and sci-fi beacons.

---

## Core Features (v1.3.0 Baseline Preserved)

- **True Manual Sharp-Corner Physics (`src/game/physics.ts`, `src/game/ai.ts`)**: `steerAssist: false` default, Frenet `arcMetric`, brake-drift tightening (`1.24×` yaw rate, `-16 * dt`), non-auto-turning wall-scrape drag, **3× Multi-Trick** aerial stunts, and **Cross-Boost Overdrive (`[Q]` / `Right Ctrl` / `,` / `LB`)**.
- **CrossWorlds Crosstalk HUD & Broadcast Commentator (`src/game/crosstalk.ts`, `src/game/commentator.ts`, `src/ui/HudController.ts`)**: Live portrait dialogue card above the minimap, top-left Rival Proximity Strip, top-center Sharp Corner Warning, curved SVG speedometer + Overdrive gauge, and Gemini / ElevenLabs / Browser Web Speech live commentary.
- **Clean Return-to-Menu Lifecycle (`src/game/engine.ts`, `src/ui/MenuController.ts`)**: Clean teardown of track geometry, racers, voting state, and split-screen scissors/viewport before restoring the 3D Showroom stage.

---

## Quick Start

```bash
pnpm install
pnpm dev            # Start dev server on http://localhost:5173
pnpm test           # Run Vitest unit suite (7 files / 33 tests)
pnpm build          # Typecheck + production bundle to dist/
pnpm export:models  # Re-export welded .glb models + rebuild manifest.json (106 models)
```

Windows users can also launch directly via [`play.bat`](./play.bat).

### URL Showcase Hooks
- **Settings & Race Commentator TTS Modal**: `?commentator=1`
- **3D Assets Modal (`106` `.glb` models)**: `?models=1`
- **CC0 Showroom (Kenney Super Moto + Blocky Pilot)**: `?showcase=kart&cc0=moto&action=boost`
- **3D Kart Showroom**: `?showcase=kart&char=surya&vehicle=kuantum_nova&dim=base&action=boost`
- **Track Flyover**: `?showcase=track&track=menara_spektrum&dim=base`
- **Instant Race**: `?showcase=race&track=lembah_prisma&char=ratri&vehicle=belati_fajar`
- **Thumbnail Studio Mode (Headless WebGL)**: `?thumb=1`

---

## Controls

| Action | Solo (P1) | Split-Screen P1 | Split-Screen P2 | Gamepad (P1 / P2) |
|---|---|---|---|---|
| Steer / Gas / Brake | `WASD` or `Arrows` | `W A S D` | `Arrow Keys` | `Left Stick` / `RT` / `LT` (`A`/`B`) |
| Drift / Air Trick (up to 3×) | `Space` or `Left Shift` | `Space` | `Right Shift` or `/` | `RB` / `X` |
| Cross-Boost Overdrive (100%) | `Q` | `Q` | `Right Ctrl` or `,` | `LB` / `L3` |
| Use Item | `E`, `F`, or `Enter` | `E` or `F` | `.` or `M` | `Y` |
| Gate Vote | `1` `2` `3` or `V` | `1` `2` or `V` | `9` `0` or `O` | `D-Pad Up` / `View` |
| Pause / F3 Telemetry | `Esc` or `P` / `F3` | `Esc` or `P` / `F3` | — | `Start` |

---

## Documentation
- **[CONTEXT.md](./CONTEXT.md)** — Persistent architecture & session memory (always read first and keep updated).
- **[public/assets/models/LICENSE.md](./public/assets/models/LICENSE.md)** — CC0 1.0 `.glb` licensing record (`Section 1B` covers all 40 v1.4.0 Kenney fleet & stadium props).
- **[public/assets/audio/LICENSE.md](./public/assets/audio/LICENSE.md)** — CC0 1.0 recorded SFX pack licensing & attribution.
- Local versioned PRDs (`v0.2.md`–`v1.4.md`) are kept locally inside the gitignored `docs/prd-versions/` folder to keep the repository clean.
