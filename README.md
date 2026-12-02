# Project Warpdrift v1.3 — *CrossWorlds Evolution* Arcade Kart Racer

> **“One track, six dimensions to conquer.”**

A fast, tactile 60 Hz WebGL 3D arcade kart racer built with **Three.js**, **TypeScript**, **Vite**, and **Vitest**, featuring **100% manual sharp-corner physics & wall-scrape handling (`steerAssist: false` default)**, **Cross-Boost Overdrive**, **3× Multi-Trick aerial stunt chains**, **CrossWorlds-style live Crosstalk HUD & Rival Proximity Strip**, **six ~2-minute grand circuits (`5.8–6.1 km`)**, **66 binary `.glb` models** (**CC0 1.0 Public Domain** KenneyNL packs + **100% Original** Warpdrift models), **36 genuine CC0 recorded SFX**, and a **live broadcast race commentator** supporting **Browser Web Speech API**, **Gemini TTS**, and **ElevenLabs TTS**.

> **IP & Licensing Note**: Every distributed asset in Project Warpdrift is either 100% original or verified **CC0 1.0 Public Domain** (`KenneyNL/*` and `Calinou/kenney-interface-sounds`). Proprietary third-party IP (Nintendo / *Mario Kart* / SEGA / Sonic Retro / GameBanana / Spriters Resource / AlphaCoders) is strictly excluded.

---

## Key Features (v1.3.0)

- **True Manual Sharp-Corner Physics & Gameplay Upgrades (`src/game/physics.ts`, `src/game/ai.ts`, `src/game/meshes.ts`)**:
  - Zero auto-turn assist on corners (`steerAssist: false` default) and non-auto-turning barrier scrape physics: barrier hits absorb velocity cleanly (`wallDragRate`) without flipping `headingOffset` inward along walls or forcing the kart around hairpins automatically.
  - **Brake-Drift Tightening**: Tapping or holding brake while drifting carves tighter apex angles (`1.24×` yaw rate) at a controlled speed cost (`-16 * dt`), while **Frenet `arcMetric`** path-length scaling prevents speed drift near banked curves.
  - **3× Multi-Trick Aerial Stunts**: Perform up to 3 stacked glider/ramp stunts in mid-air (`Space` / `Shift` / `RB` / `X`), chaining pitch-flip and double barrel-roll animations plus bonus Overdrive charge and boost duration.
  - **Cross-Boost Overdrive (`[Q]` / `Right Ctrl` / `,` / Gamepad `LB`)**: Drift sparks, trick chains, and pickups charge the Overdrive meter to `100%`; firing triggers a 2.6 s high-output surge with gold trail VFX, shield flare, camera FOV kick, and Crosstalk/Commentator callouts.
- **CrossWorlds-Style Live Crosstalk HUD & Broadcast Commentator (`src/game/crosstalk.ts`, `src/game/commentator.ts`, `src/ui/HudController.ts`)**:
  - Event-driven portrait dialogue card above the minimap reacting to grid starts, holeshots, overtakes, rival chases, Overdrive surges, 3× aerial stunts, projectile hits/deflections, Travel Ring warps, and Final Lap (`10` distinct drivers + optional `VS` rival badge).
  - Top-left **Rival Proximity Strip** (`+ / - m` gaps + driver avatars), top-center **Sharp Corner Warning Banner** ahead of tight bends, curved SVG speedometer + **Overdrive Gauge** bottom-right, and countdown-anchored captions (`extendActive` / `extendCaption`).
- **Clean Return-to-Menu Lifecycle & Bug Fixes (`src/game/engine.ts`, `src/ui/MenuController.ts`, `src/game/itemSystem.ts`)**:
  - Returning to Main Menu from Solo Pause, Results, 2P Split-Screen, or `?showcase=race` deterministically clears track geometry, racers, voting state, input queues, and WebGL scissor/viewport before rebuilding the 3D Garage Showroom stage.
  - Split-Screen HUD `.commentator-ticker` null safety, `Modal` `Escape` isolation (`stopImmediatePropagation`), `M:SS.dd` results formatting for `>= 60 s` laps, `kait_tarik` start-line wrap fix, projectile `onHit` feedback callbacks, debounced track GLB prop hydration, and two-wave `preloadCore()`.
- **Six ~2-Minute Grand Circuits (`~5.8–6.1 km`), 66 `.glb` Models & 36 CC0 SFX (`src/data/tracks.ts`, `public/assets/`)**:
  - `2,000`-sample closed splines, 14 CC0 world `.glb` architecture/foliage props (`66` total `.glb` models), **36 CC0 `.ogg`/`.wav` sound effects** with car/moto engine pitch profiles and BGM ducking, and Browser / Gemini / ElevenLabs live commentary.

---

## Quick Start

```bash
pnpm install
pnpm dev            # Start dev server on http://localhost:5173
pnpm test           # Run Vitest unit suite (7 files / 33 tests)
pnpm build          # Typecheck + production bundle to dist/
pnpm export:models  # Re-export original welded .glb models + manifest.json
```

Windows users can also launch directly via [`play.bat`](./play.bat).

### URL Showcase Hooks
- **Settings & Race Commentator TTS Modal**: `?commentator=1`
- **3D Assets Modal**: `?models=1`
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
- **[public/assets/models/LICENSE.md](./public/assets/models/LICENSE.md)** — CC0 1.0 `.glb` licensing record and custom `.glb` drop-in replacement guide.
- **[public/assets/audio/LICENSE.md](./public/assets/audio/LICENSE.md)** — CC0 1.0 recorded SFX pack licensing & attribution.
- Local versioned PRDs (`v0.2.md`–`v1.3.md`) are kept locally inside the gitignored `docs/prd-versions/` folder to keep the repository clean.
