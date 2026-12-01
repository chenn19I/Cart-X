# PRD — Project Warpdrift v0.5 (Kritik v0.4 & Kelengkapan Edisi Lite)

*Kritik desain-teknis atas v0.4, kelengkapan seluruh 6 trek & 2 cup Edisi Lite, 12 item penuh, Arena Gate Dash, mekanik Prism Launch, dukungan Gamepad API, serta preset kualitas grafis · 1 Desember 2026*

---

## 1. Ringkasan Kritik atas v0.4

Meskipun **v0.4** berhasil membenahi struktur kendaraan 3-bagian, trek ke-3, zero-alloc loop, dan HUD Solo, audit mendalam saat memainkan & memeriksa alur detik-per-detik mengungkap **8 celah nyata** yang masih tersisa sebelum cakupan *Edisi Lite* (PRD v0.2 Bagian 8) genap dan mantap dimainkan:

| # | Temuan di v0.4 | Lokasi Kode | Dampak Gameplay & Teknis | Evolusi Solusi v0.5 |
|---|---|---|---|---|
| **1** | **Lampu Hitung Mundur 3D Berada di Belakang Pembalap** | `src/game/world.ts` (`buildPrismaGate`), `src/game/engine.ts` (`startRace`) | Pembalap spawn di `s = 6..28.5` menghadap maju (`+s`), sementara lampu hitung mundur 3D dipasang di Gerbang Prisma pada `s = 0`—pemain tidak pernah melihat lampu 3-2-1-GO saat start! | **Start-Grid Gantry Dedikasi (`s = 36`) + Grid Marks (`s = 7..28`)**: gantry lampu hitung mundur dipasang tepat di depan barisan start menghadap pembalap (`s = 36`), sedangkan Gerbang Prisma megah tetap berdiri di garis finis `s = 0`. |
| **2** | **Split-Screen & Overlay F3 Masih Menulis `innerHTML` Tiap Frame** | `src/ui/HudController.ts` (`updateSplitPlayer`, `updatePerfOverlay`) | Mode 2P Split-Screen memanggil `refs.lapDimText.innerHTML = ...` 120×/detik dan panel F3 memanggil `el.innerHTML = ...` 60×/detik. | **Zero-`innerHTML` Penuh**: cache `lastSplitLapKeyP1`/`P2` dan pasang `<span>` statis di `perf-overlay` yang hanya memperbarui `.textContent`. |
| **3** | **Hitung Mundur Pasif & Ketiadaan Preset Kualitas Grafis** | `src/game/engine.ts`, `src/game/types.ts`, `src/ui/MenuController.ts` | Menekan gas sebelum `GO!` tidak memberi umpan balik skill, dan pengguna iGPU/laptop tidak punya tombol preset kualitas `Low / Medium / High` (PRD 6.8). | **Prism Launch** (tahan gas tepat `0.25s..1.35s` sebelum `GO!` → `+34% / 1.25s` burst; > `1.9s` terlalu awal → overheat stall singkat) + **Quality Preset** (`low`, `medium`, `high`). |
| **4** | **Daftar Trek & Cup Lite Baru 50% (3 dari 6 Trek)** | `src/data/tracks.ts` | PRD v0.2 Edisi Lite mensyaratkan **6 trek dasar (2 cup × 3 balapan)**, sedangkan v0.4 baru memiliki 3 trek (1 cup). | Tambah 3 trek & 3 biome baru: **`gua_kristal`** (*cavern*), **`terumbu_cahaya`** (*reef*), **`observatorium_bintang`** (*astral*) + **2 Cup Grand Prix** (`prism_cup` & `horizon_cup`). |
| **5** | **Arena Mode 2 (`Gate Dash`) & 4 Item Lanjutan Belum Ada** | `src/data/items.ts`, `src/game/itemSystem.ts`, `src/game/engine.ts` | Mode Arena baru memiliki `Fragmen Rush`; item baru 8 dari 12 (kurang `Cermin Prisma`, `Magnet Fragmen`, `Kabut Spektrum`, `Petir Dimensi`). | Implementasi penuh **Mode Arena: `Gate Dash`** (sprint 60 detik melewati gerbang kombo yang menggeser dimensi tiap 3 gerbang) + **seluruh 12 item PRD** lengkap dengan counter & VFX 3D! |
| **6** | **Belum Ada Dukungan Gamepad / Controller** | `src/game/engine.ts` | Target rilis Steam Deck Verified & lokal 2-pemain membutuhkan input gamepad langsung tanpa konfigurasi tambahan. | Modul **`src/game/gamepad.ts`** (Gamepad API zero-dependency untuk P1 & P2, analog trigger, stick deadzone, plus badge indikator di Garasi). |
| **7** | **Kamera & Suspensi Kurang Dinamis** | `src/game/meshes.ts`, `src/game/physics.ts`, `src/game/engine.ts` | Pendaratan ramp & drift hop belum menekan suspensi visual, dan kamera belum memberi tarik-mundur kecepatan maupun intipan apeks drift. | Tambah **`suspensionDip`** pegas visual saat lompat/mendarat, lampu rem menyala saat `isBraking`, *speed pull-back* kamera, dan *drift apex look-ahead*. |
| **8** | **HUD Kurang Umpan Balik Split Lap & Efek Kabut** | `src/ui/HudController.ts`, `src/style.css` | Pemain Time Attack / balapan tidak melihat selisih waktu lap terbaik (`-0.42s` / `+0.18s`), dan penerima `Kabut Spektrum` butuh lapisan kabut ramah-aksesibilitas. | **Lap Split Delta Banner** otomatis tiap selesai lap + **Spectrum Mist Overlay** (`opacity ≤ 0.55`, otomatis dinonaktifkan pada `highContrast` / `reducedMotion`). |

---

## 2. Matriks Kelengkapan Edisi Lite (v0.5)

| Komponen PRD v0.2 | Target Edisi Lite | Status di v0.5 | Lokasi Implementasi |
|---|---|---|---|
| **Trek Dasar & Biome** | 6 trek (2 cup × 3) | **6/6 Lengkap** (`lembah_prisma`, `kaldera_cermin`, `menara_spektrum`, `gua_kristal`, `terumbu_cahaya`, `observatorium_bintang`) | `src/data/tracks.ts`, `src/game/world.ts` |
| **Grand Prix** | 2 Cup | **2/2 Lengkap** (`Prism Cup` & `Horizon Cup`, 3 balapan per cup) | `src/data/tracks.ts`, `src/ui/MenuController.ts` |
| **Mode Arena** | 2 Mode (`Fragmen Rush`, `Gate Dash`) | **2/2 Lengkap** (6 mode total termasuk GP, Quick Race, Time Attack, Split-Screen) | `src/game/engine.ts`, `src/ui/HudController.ts` |
| **Item** | 8 Lite + 4 Pasca-rilis = 12 | **12/12 Lengkap** (`cermin_prisma`, `magnet_fragmen`, `kabut_spektrum`, `petir_dimensi` aktif + counter) | `src/data/items.ts`, `src/game/itemSystem.ts` |
| **Start Boost & Gamepad** | Skill start + Steam Deck ready | **Prism Launch** + **Gamepad API P1/P2** | `src/game/gamepad.ts`, `src/game/engine.ts` |
| **Preset Performa** | Low / Medium / High | **3 Preset Grafis Live** (pixelRatio, shadowMap, bloom, particles) | `src/game/types.ts`, `src/game/engine.ts`, `src/ui/MenuController.ts` |

---

## 3. Aturan Mekanik Baru v0.5

1. **Prism Launch (Start Boost)**:
   - Selama hitungan mundur `2.8s → 0`, penahanan gas diukur ke `launchChargeSec`.
   - Saat `GO!`: `0.25s ≤ launchChargeSec ≤ 1.35s` memicu **PRISM LAUNCH** (`+34%` kecepatan selama `1.25s` + pecah kristal); `> 1.90s` memicu **Overheat Stall** (`0.45s` tersendat).
2. **4 Item Tambahan**:
   - **Cermin Prisma**: Aktif 5,0 detik; memantulkan proyektil (`pelacak`, `peluru_pantul`) ke pemakai/arah berlawanan dengan kecepatan +25% dan memblokir `petir_dimensi`.
   - **Magnet Fragmen**: Aktif 5,0 detik; memperluas radius sedot Fragmen dari `2,8 m` menjadi `18,0 m`.
   - **Kabut Spektrum**: Menyelimuti layar lawan di depan selama 3,0 detik (opasitas maks 55%; dilewati otomatis bila target mengaktifkan mode `highContrast` atau `reducedMotion`).
   - **Petir Dimensi** (*Strong* — terblokir di 10s awal & rank 1–3, otomatis dikonversi menjadi *Prism Burst* di Gerbang Prisma): Menyambar seluruh lawan di depan (`spinOut 1.35s`, ditahan oleh Perisai atau Cermin Prisma).
3. **Arena: Gate Dash (60 detik)**:
   - Pembalap berpacu mengejar **Dash Gate** 3D bercahaya yang muncul `~21–29%` jarak lintasan di depan; melewati gerbang memberi `+25%` boost `1.0s`, menaikkan combo (`100 × combo` poin), dan menggeser spektrum dimensi tiap kelipatan 3 gerbang.
