# PRD — Project Warpdrift v0.4 (Kritik v0.3 & Evolusi Visual-Struktur)

*Kritik teknis & visual atas prototipe v0.3, desain struktur kendaraan 3-bagian, evolusi dunia & biome ke-3, pembaruan HUD anti-thrash, serta protokol konteks lintas-sesi · 1 Desember 2026*

---

## 1. Ringkasan Kritik atas v0.3

Meskipun Vertical Slice **v0.3** berhasil membuktikan loop balapan *Prisma Datar* (spline $C^1$, Warp Tunnel, Voting Gerbang, Lensa 3-slot, Dimension Lab, Split-Screen, audio prosedural), audit kode dan pengalaman bermain menemukan **7 kelemahan kritis** yang menghambat kualitas visual, performa nyata, dan keselarasan terhadap PRD v0.2:

| # | Temuan di v0.3 | Lokasi Kode | Dampak Nyata | Solusi v0.4 |
|---|---|---|---|---|
| **1** | **HUD DOM Thrashing 60 FPS** | `src/ui/HudController.ts` | `this.root.innerHTML = ...` dipanggil tiap frame → kanvas minimap hancur & dibuat ulang 60×/detik, 720 titik bounding-box dihitung ulang tiap frame, transisi CSS tidak pernah jalan, dan GC terbebani. | **Zero-Thrash Persistent HUD**: skeleton DOM dipasang sekali per mode (`solo`/`split`), referensi elemen di-cache, bounds minimap dihitung sekali per trek, dan hanya teks/style/SVG path yang diperbarui tiap frame. |
| **2** | **Alokasi Objek 3D Per-Frame** | `src/game/meshes.ts`, `src/game/world.ts`, `src/game/engine.ts` | `syncKartVisual`, `TrailRibbon.pushSample`, `updateDimensionPalette`, `updateCamera`, dan `fixedStep` membuat puluhan `THREE.Vector3`, `THREE.Color`, dan `THREE.Matrix4` baru setiap frame untuk 6 pembalap. | **Zero-Alloc Render Loop**: gunakan *scratch vectors/colors/matrices* di level modul/kelas dan *ring buffer* tetap di `TrailRibbon` tanpa `.clone()` per frame. |
| **3** | **Bug Pembuangan Geometri Awan** | `src/game/world.ts` (`buildClouds` & `clearTrack`) | `buildClouds()` di constructor mendorong `cloudGeo` ke `this.disposableGeos`, lalu `clearTrack()` langsung men-`dispose()` `cloudGeo` saat trek pertama kali dibangun! | Pisahkan **`persistentGeos`** (skyDome, cloudGeo, ambientParticles, warpTunnel) dari **`disposableGeos`** milik trek/showroom. |
| **4** | **Bug Uniform Hazard & Visual 2D Datar** | `src/game/world.ts` (`hazardMat`, `updateVisuals`) | Ke-4 hazard berbagi satu `hazardMat` yang uniform `uTelegraph` & `uActive`-nya hanya membaca `hazards[0]`, sehingga hazard 1–3 menampilkan state keliru dan hanya berupa piringan 2D datar. | Setiap hazard adalah **grup 3D independen** (cakram dasar + cincin telegraf menyusut + pilar/kristal burst vertikal yang membesar per instance). |
| **5** | **Prop & Proyektil Lap 2 Mengambang di Fork** | `src/game/world.ts`, `src/game/itemSystem.ts`, `src/game/engine.ts` | Boost pad, ramp, item box, fragmen, hazard, dan proyektil hanya menyampel `mainSpline`, sehingga melayang di udara/luar jalur saat `forkA`/`forkB` aktif di Lap 2. | **Fork-Aligned Track Assets**: boost pad & ramp di zona fork masuk ke grup `mainMiddle`/`forkA`/`forkB` sesuai splinenya; item box, fragmen, & hazard di-resync otomatis saat `setActiveFork()`, dan proyektil menyimpan `fork` aktif. |
| **6** | **Telemetri F3 Tidak Akurat** | `src/game/engine.ts`, `src/ui/HudController.ts` | Jumlah material di-hardcode `12 / 12` (aslinya 16 di `SharedSceneMaterials`) dan `maxWarpFrameMs` memakai rumus pengurangan yang saling meniadakan (`warpStart` vs `frameStart`). | Hitung `world.getMaterialCount()` secara nyata dan catat `frameElapsed` aktual saat `warpTunnelTimer > 0`. |
| **7** | **Celah PRD & Kualitas UI Menu** | `src/data/characters.ts`, `src/data/tracks.ts`, `src/ui/MenuController.ts`, `src/data/i18n.ts` | Kustomisasi part kendaraan (PRD 7.5: roda, sayap luncur, trim) belum ada; menu padat menutupi kart 3D di sebelah kiri; ikon memakai emoji mentah; modal Kontrol & tabel Hasil belum terlokalisasi ke EN; Grand Prix baru 2 trek; belum ada `CONTEXT.md`. | **Vehicle Rig 3-Part** (zero-sum 28-pt), **Trek ke-3 `menara_spektrum`** (Skyline Biome), **UI Hero-Centric Bertab + Ikon SVG Faset + Gauge SVG Melengkung**, lokalisasi ID/EN 100%, dan protokol **`CONTEXT.md`**. |

---

## 2. Evolusi Desain & Arsitektur v0.4

### 2.1 Struktur Kendaraan Modular & Karakter Terartikulasi
1. **Rangka Kendaraan Terstruktur (`src/game/meshes.ts`)**:
   - Tiap kart memiliki: *monocoque floor tub*, **4 lengan suspensi double-wishbone + peredam kejut**, *sidepod air intake*, kokpit + *dashboard bezel*, *bucket seat* berpenyangga, *rear prism reactor core* yang berpendar saat drift/boost, *fin diffuser*, strip lampu belakang LED, knalpot ganda berongga, dan **setir aktif** yang berputar sesuai `racer.steerVisual`.
   - Enam siluet unik semakin tajam:
     - **Ratri (`lesat`)**: moncong F1 ganda + sayap depan ber-endplate + spoiler tinggi + **syal 3-segmen berantai** yang berkibar dinamis.
     - **Bayu (`kokoh`)**: bodi baja lebar + bull-bar depan + roll-cage pipa + helm las bervisor menyala.
     - **Kirana (`lincah`)**: lambung katamaran kembar + kanopi lengkung + antena kembar berayun + pita belakang.
     - **Tala (`sentak`)**: sasis wedge ringkas + paket roket belakang ganda dengan nyala ion berdenyut.
     - **Gema (`dorong`)**: bodi cyber + bilah equalizer kap + dua tanduk speaker berdenyut mengikuti beat.
     - **Odo (`lincah`)**: dudukan kristal melayang + tubuh & kepala faset kristal (`odoMat` adaptif dimensi) + **4 pecahan kristal mengorbit**.
2. **Kustomisasi Vehicle Rig 3-Bagian (`src/data/characters.ts`)**:
   - **Roda (`WheelPartId`)**: `standard` (±0), `aero` (+1 Lesat / -1 Lincah), `prism_grip` (+1 Lincah / -1 Lesat).
   - **Sayap Luncur (`WingPartId`)**: `delta` (±0), `twin_fin` (+1 Dorong / -1 Kokoh), `crystal_halo` (+1 Sentak / -1 Kokoh).
   - **Palet Trim (`TrimPaletteId`)**: `signature`, `obsidian`, `solar`, `cyber` (kosmetik murni tanpa memengaruhi stat).
   - **Invarian Keras**: seluruh modifikasi part bersifat *zero-sum*, sehingga total poin stat efektif selalu tetap **28 poin** (clamped aman di `[2, 10]`).
3. **Artikulasi Pengemudi & Aset Pendukung Kart**:
   - Grup pengemudi (`driverGroup`) terpasang dalam `tiltGroup` dan ikut miring (*lean*) saat belok/drift serta menunduk (*tuck*) saat boost, dengan lengan menjangkau setir.
   - **Slipstream Airflow Chevrons** di depan hidung kart menyala saat membuntuti lawan (`slipstreamCharge > 0.15`), dan cincin perisai berlapis.

### 2.2 Evolusi Dunia, Biome ke-3 & Aset Pendukung Lintasan
1. **Trek Baru ke-3: `menara_spektrum` (Skyline Biome)** — lintasan viaduk langit bertingkat (~1.300+ m, elevasi `y = 2..32`, *forkA* overpass tinggi, *forkB* ngarai kristal bawah, *Prism Shortcut* Lap 3, 5 boost pad, 3 ramp, 4 item row, 4 fragmen arc, 4 hazard) sehingga **Grand Prix Prism Cup** kini genap **3 balapan beruntun**.
2. **Aset Pendukung Lintasan & Pertarungan**:
   - **Lampu Hitung Mundur 3D** di atas Gerbang Prisma (merah → kuning → hijau serempak dengan `3 - 2 - 1 - GO!`) + kristal puncak berputar.
   - **Rambu Chevron Tikungan Tajam** (*InstancedMesh*) otomatis terpasang di sisi luar tikungan ber-kurvatur tinggi (`|curvature| > 0.015`).
   - **Item Box Berbingkai** (kubus luar + inti oktahedron berputar berlawanan arah, tetap putih-emas di semua dimensi), **Fragmen Kristal Bercincin**, **Boost Pad berbingkai rel**, **Jump Ramp ber-pylon cahaya**.
   - **Proyektil Multi-Part** (`pelacak` ber-sirip roket, `peluru_pantul` dengan cincin giro, `ranjau` berduri + inti pulsa, `jangkar_gravitasi` dengan pusaran cincin + kristal inti) serta **VFX ledakan Gelombang Kejut** dan **sinar Kait Tarik** di dunia 3D.

### 2.3 Evolusi Visual UI & HUD Prisma Datar
1. **Tipografi & Gaya**: `Orbitron` (display/angka) + `Chakra Petch` (UI) + `JetBrains Mono` (telemetri), panel *chamfered* + miring 12°, fokus keyboard `:focus-visible` kontras tinggi (WCAG AA), **nol emoji sebagai ikon UI** (diganti pustaka SVG faset di `src/ui/icons.ts`).
2. **Menu Utama Hero-Centric**: panel kontrol ringkas bertab (`BALAP` | `KART & RIG` | `LENSA`) di sisi kiri (`≤ 480 px`), membebaskan ≥ 55% layar kanan untuk memamerkan Kart 3D + Showroom langsung.
3. **HUD Zero-Thrash & Gauge SVG**:
   - Gauge kecepatan & muatan Mini-Turbo berbentuk **busur SVG melengkung** di kanan bawah + indikator Slipstream + pil bentuk (`● LV1`, `▲ LV2`, `★ LV3`).
   - Slot Item dengan **cincin hitung mundur radial SVG** saat item mulai basi (> 20 detik).
   - **Indikator Ancaman Masuk (`!`)** bila *Pelacak* musuh mendekat di belakang pembalap.
   - Minimap dengan vektor arah pembalap + highlight Fork Lap 2 dan Shortcut Lap 3.

---

## 3. Protokol Konteks Berkelanjutan (`CONTEXT.md`)

Mulai v0.4, setiap sesi pengembangan **wajib**:
1. Membaca `CONTEXT.md` dan dokumen PRD sebelum menyentuh kode.
2. Menjaga seluruh invarian arsitektural (stat 28 poin, kontinuitas $C^1$ fork ±10%, zero-alloc render loop, non-color accessibility, lokalisasi ID/EN penuh).
3. Memperbarui `CONTEXT.md` di akhir perubahan sebelum melakukan *commit* dan *push* ke `https://github.com/chenn19I/Cart-X`.
