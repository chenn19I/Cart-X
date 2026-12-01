# PRD — Project Warpdrift v0.6 (Kritik v0.5, 10 Karakter, 15 Kendaraan, VFX 3D & Audio Arena)

*Kritik desain-teknis atas v0.5, perluasan penuh 10 Karakter, 15 Kendaraan dengan Ability Unik, Sistem Partikel VFX 3D, World Dinamis (6 Biome / Minimal 4+ World), Redesign Garage 4-Tab, serta Audio Arena Multi-Layer · 1 Desember 2026*

---

## 1. Kritik Mendalam atas v0.5

Walaupun **v0.5** sudah melengkapi 6 trek Lite, 12 item, mode *Gate Dash*, *Prism Launch*, dan *Gamepad API*, peninjauan menyeluruh terhadap kedalaman visual 3D, variasi *gameplay*, UI Garasi, dan atmosfer audio menemukan **6 celah kritis**:

| # | Kelemahan di v0.5 | Lokasi Kode | Dampak Pengalaman Pemain | Resolusi v0.6 |
|---|---|---|---|---|
| **1** | **Karakter & Kendaraan Terkunci 1:1 (Hanya 6 Chassis)** | `src/data/characters.ts`, `src/game/meshes.ts` | Baru ada 6 karakter dan 6 model chassis yang terikat tetap tanpa pemisahan *driver vs vehicle* dan belum ada *signature ability* unik tiap kendaraan. | **10 Karakter × 15 Kendaraan Terpisah**: 10 pembalap ber-siluet unik bebas dipasangkan dengan 15 chassis 3D ber-**Ability pasif/reaktif unik** (semua tetap seimbang 28 poin!). |
| **2** | **Aset VFX 3D Terbatas & Belum Ada Sistem Partikel Dinamis Kart** | `src/game/world.ts`, `src/game/meshes.ts` | Tidak ada percikan debu ban saat drift, semburan mendarat ramp, aura partikel karakter, cahaya *underglow* neon, lampu depan, maupun kembang api garis finis. | **`PrismParticlePool` (`src/game/vfx.ts`)** zero-GC (`InstancedMesh` 180 partikel kristal) + *Sonic Ring* 3D + lampu depan/underglow shader + cincin aura *ability* + kembang api pemenang! |
| **3** | **Landmark 6 World Terlalu Statis** | `src/game/world.ts` (`buildBiomeLandmarks`) | Bangunan candi, cincin langit, dan astrolab di 6 world masih diam membeku saat kamera melaju cepat; trotoar juga belum diberi strip warna bertingkat. | **`animatedWorldNodes` per Biome**: cincin astrolab berputar 3-sumbu, mercusuar terumbu memutar suar cahaya, kristal gua melayang berdenyut, lampion & suar pencakar langit bergerak halus + trotoar strip bergantian + jalan *Prisma Lit* spekular! |
| **4** | **Audio Terlalu Tipis & Hening Saat Menu / Intro Arena** | `src/game/audio.ts` | Garasi hening, balapan hanya 1 bass triangle + arp sederhana tanpa drum/snare, tanpa derit ban drift kontinu, dan hitung mundur cuma beep tunggal tanpa fanfare arena! | **4 State Musik + Intro Arena**: *Menu Lounge* di Garasi, **Intro Arena Stadium + Rising Chord** saat pra-start, musik balap 4-lapisan lengkap dengan *kick/snare/hi-hat*, suara mesin 2-osilator harmonik, *drift screech* filtered-noise, serta SFX unik untuk Ability, Petir, Cermin, & Kemenangan! |
| **5** | **UI Garasi Padat & Kurang Menonjolkan Identitas Kemampuan** | `src/ui/MenuController.ts`, `src/style.css` | Garasi 3-tab mulai penuh sesak bila menampung 10 karakter + 15 kendaraan + rig 3-bagian, serta belum ada filter kelas kendaraan maupun kartu Ability yang menonjol. | **Garasi 4-Tab Sleek**: `Balap & World`, `Pembalap (10)`, `Kendaraan (15 + Filter Kelas + Rig)`, dan `Lensa`; plus panel kanan **Kartu Ability Bercahaya**, **Pre-Race Arena Title Banner**, dan tombol aksi Showroom **`Ability`**! |
| **6** | **Tidak Ada Konsistensi Rival Grand Prix** | `src/game/engine.ts` | Dari 10 karakter, grid 6 pembalap dipilih mentah sehingga 3 karakter terakhir tidak pernah tampil di lintasan kecuali dipilih manual. | Seleksi 5 rival AI secara deterministik per *Track/Cup* dari 9 karakter tersisa dengan kendaraan yang tervariasi di seluruh 15 chassis. |

---

## 2. Daftar 10 Karakter & 15 Kendaraan Ber-Ability Unik

### 10 Karakter (`src/data/characters.ts`)
1. **Ratri** (*Pemburu Fajar* — Lesat) · Syal beruntai 3-segmen · Default: `Belati Fajar`
2. **Bayu** (*Benteng Rimba* — Kokoh) · Helm perisai berat · Default: `Benteng Surya`
3. **Kirana** (*Laju Angin* — Lincah) · Antena ganda + pita ekor · Default: `Sayap Seruling`
4. **Tala** (*Pijar Kilat* — Sentak) · Jetpack ion kembar · Default: `Roket Kilat`
5. **Gema** (*Gema Irama* — Dorong) · Speaker resonator berdenyut · Default: `Gema Pulsator`
6. **Odo** (*Kristal Hidup* — Lincah) · Tubuh kristal + 4 shard mengorbit · Default: `Prisma Monolit`
7. **Surya** (*Kesatria Mentari* — Dorong) · Mahkota sinar surya + sayap bahu cahaya · Default: `Kereta Mentari` *(Baru v0.6)*
8. **Nirmala** (*Ratu Glasir* — Lincah) · Mahkota halo es melayang + selendang kristal · Default: `Teratai Es` *(Baru v0.6)*
9. **Raka** (*Penempa Kaldera* — Kokoh) · Helm tanduk obsidian + ventilasi bara · Default: `Palu Kaldera` *(Baru v0.6)*
10. **Lintang** (*Navigator Astral* — Lesat) · Tudung astrolab + 2 bulan sabit mengorbit · Default: `Bintang Orbit` *(Baru v0.6)*

### 15 Kendaraan & 15 Signature Ability (`src/data/vehicles.ts`) — Semua Tepat 28 Poin Stat
| # | Kendaraan | Kelas | Ability | Efek Mekanik di Lintasan |
|---|---|---|---|---|
| 1 | `belati_fajar` | Lesat | **Slipstream Surge** | Mengisi Slipstream 45% lebih cepat & daya dorong +25% |
| 2 | `benteng_surya` | Kokoh | **Juggernaut Ram** | Tabrakan bodi mementalkan lawan +60% & hentakan balik diri berkurang 65% |
| 3 | `sayap_seruling` | Lincah | **Zephyr Glide** | Kecepatan luncur udara +18% & kendali belok di udara +35% |
| 4 | `roket_kilat` | Sentak | **Apex Launch** | Zona *Prism Launch* lebih lebar (`0.15s–1.65s`) dengan durasi start `1.75s` |
| 5 | `gema_pulsator` | Dorong | **Beat Overdrive** | Semua *Mini-Turbo* dan *Boost Pad* bertahan +22% lebih lama |
| 6 | `prisma_monolit` | Lincah | **Seam Resonance** | *Seam Graze* mengisi drift +55% & memberi +1 Fragmen per 2 detik menyusur tepi |
| 7 | `kereta_mentari` | Dorong | **Solar Flare** | *Mini-Turbo* Lv3 mendapat tambahan durasi +0,45 detik & +6% top speed |
| 8 | `teratai_es` | Lincah | **Frost Carve** | Mengurangi penalti *off-road* (0,84×), menetralkan separuh selip es, & drift +12% tajam |
| 9 | `palu_kaldera` | Kokoh | **Magma Armor** | Durasi stun serangan berkurang 35% + lonjakan pulih otomatis `0.9s` |
| 10 | `bintang_orbit` | Lesat | **Starlight Top** | Saat memiliki `≥ 15 Fragmen`, kecepatan maksimum bertambah lagi +6% |
| 11 | `cakar_terumbu` | Sentak | **Reef Snap** | Akselerasi pemulihan dari kecepatan rendah bertambah +25% |
| 12 | `kilau_gua` | Dorong | **Crystal Siphon** | Radius sedot dasar Fragmen +2,2m; tiap 5 Fragmen memicu dorongan mikro `0.65s` |
| 13 | `panah_langit` | Lesat | **Trick Ascend** | *Air Trick* memberi +3 Fragmen (vs +2) & mendarat memicu boost +30% |
| 14 | `badai_pasir` | Kokoh | **Offroad Nomad** | Tahan penuh hembusan angin Fatamorgana & penalti *off-road* sangat ringan (`0.89×`) |
| 15 | `kuantum_nova` | Sentak | **Warp Echo** | Melintasi Gerbang Prisma atau Gerbang *Gate Dash* memicu gema boost +28% selama `1.5s` |
