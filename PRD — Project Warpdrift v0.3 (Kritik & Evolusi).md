# PRD — Project Warpdrift v0.3 (Kritik atas v0.2, Evolusi Mekanik, & Kontrak Teknis Vertical Slice)

*Kritik desain atas v0.2, evolusi mekanik inti "Prisma Datar", spesifikasi kontrak data, serta matriks realisasi prototipe 3D yang bisa langsung dimainkan · 1 Desember 2026*

---

## 1. Ringkasan Eksekutif & Penilaian atas v0.2

PRD **v0.2 (Edisi Ringan)** adalah lompatan kedewasaan yang sangat besar dibanding v0.1:

- **Kekuatan utama v0.2:**
  1. Pemangkasan scope ke edisi Lite (6 trek dasar, 4 skin dimensi + 2 pasca-rilis, 6 karakter, 8 item, 12 Lensa, lobi 8 pemain, tunda Liga Dunia & Glider Board ke Season 1) menjadikan proyek realistis untuk tim 3–5 orang dalam 12–15 bulan.
  2. Konsep **Prisma Datar** + **Skin + Fork + Mutator** menyelesaikan masalah pembengkakan scene (dari 36–48 scene-equivalent menjadi ≈10–19) sekaligus menciptakan identitas visual dan teknis yang kuat.
  3. Standar aksesibilitas (Okabe-Ito, pembeda bentuk/suara non-warna, kurangi efek, skala HUD 80–150%, one-button vote) sudah setara standar rilis modern sejak hari pertama.
  4. KPI berbasis realitas PC/Steam (durasi sesi, kualitas playtest mini-turbo ≤ 90 detik, frame time gate < 33 ms di Steam Deck) jauh lebih sehat daripada meniru retensi F2P mobile.

Namun, ketika **v0.2 diuji secara matematis, psikologis pemain, dan alur detik-per-detik di lintasan**, masih ditemukan **7 celah desain dan kontrak teknis kritis** yang bila dibiarkan akan merusak *game feel*, menimbulkan kebingungan atau frustrasi pemain, atau memicu konflik saat implementasi netcode & track spline.

Dokumen **v0.3** ini merumuskan kritik tajam atas ketujuh celah tersebut, memperkenalkan evolusi mekanik konkret, menetapkan kontrak skema data, dan memetakan seluruhnya ke **Vertical Slice 3D WebGL (Three.js + TypeScript)** yang langsung dibangun di repositori ini.

---

## 2. Tujuh Kritik Tajam atas v0.2 & Evolusi v0.3

| # | Celah di PRD v0.2 | Akar Masalah di Gameplay & Teknis | Evolusi Solusi v0.3 |
|---|---|---|---|
| **1** | **Pemicu Voting & Desync Lap 1** (Bagian 5.1) | v0.2 membuka jendela voting 6 detik saat *pemimpin* berada 10 detik sebelum Gerbang. Pada balapan 8–12 pemain, jarak pemimpin dan peringkat terakhir bisa > 12 detik. Pembalap posisi 8 belum melihat Gerbang saat voting terkunci, atau berisiko mengalami transisi serentak di tempat yang salah. | **Global Checkgate Trigger (70% Lap 1) + Local Warp Execution:** Voting 6 detik dibuka secara global saat pemimpin melewati *Checkgate 70% Lap 1* (ditampilkan lewat hologram HUD & pratinjau ikon). Hasil dikunci sebelum pemimpin mencapai Gerbang (monolit Gerbang berubah warna + pilar cahaya sesuai pemenang), namun **Warp Tunnel 1,5–2 detik dieksekusi lokal** tepat ketika *masing-masing pembalap* melintasi garis Gerbang Prisma. |
| **2** | **Anti-Klimaks Lap 3 ("Kembali ke Dunia Dasar")** (Bagian 5.1) | Lap 1 (Dunia Dasar tenang) → Lap 2 (Dimensi jenuh + mutator + musik intens) → Lap 3 kembali ke Dunia Dasar terasa menurun energinya tepat di *Final Lap*—berlawanan dengan kaidah eskalasi balapan arcade. | **Lap 3: Bias Puncak (*Prism Overdrive*):** Alih-alih kembali netral, Lap 3 memadukan Dunia Dasar dengan **residu spektrum pemenang Lap 2** (langit senja prismatik, Warp Seam berdenyut, tempo musik naik +10%, jembatan *Prism Shortcut* terbuka, boost pad lebih panjang, dan sisa hazard dimensi). Kurva intensitas naik monoton: **Tenang (Lap 1) → Asing/Intens (Lap 2) → Klimaks Hibrida (Lap 3)**. |
| **3** | **Anti-Sandbagging Terasa Menghukum** (Bagian 5.4 & 7.3) | Gabungan *Item Basi* (>20s berpendar, >30s hangus jadi Sprint lemah) dan *Penyaringan Gerbang* (Gelombang Kejut berubah menjadi Sprint biasa saat melewati Gerbang) terasa seperti penalti pasif bagi pemain kasual yang belum sempat menekan tombol item. | **Konversi Energi Prisma (*Prism Burst*):** Item kuat (*Gelombang Kejut*, *Kait Tarik*) yang dibawa melewati Gerbang Prisma tidak sekadar diturunkan, melainkan **dikonversi menjadi *Prism Burst***: dorongan kecepatan **+38% selama 2,2 detik + 3 Fragmen bonus** dengan efek visual pecah kristal & pesan HUD jelas. Item basi >20 detik menampilkan cincin hitung mundur radial & bunyi tik sebelum pecah otomatis jadi Mini-Sprint (+18%, 1 detik) di detik ke-30. |
| **4** | **Risiko "Slot Mati" pada Lensa Spektrum** (Bagian 7.6) | Jika pemain memasang *Afinitas Glasir* namun voting memenangkan *Kawah*, slot Lensa ke-3 memberi **nilai 0% sepanjang balapan** (tingkat meleset 75% di antara 4 dimensi Lite, ditambah tidak aktif di Lap 1). | **Lensa Spektrum 2-Lapis + Bobot Suara:** Setiap Lensa Spektrum memberi: (a) **Pasif Universal kecil** yang selalu aktif di semua lap/dimensi (mis. *Afinitas Glasir*: +6% pengisian drift), (b) **Resonansi Penuh** jika dimensinya menang di Lap 2 dan residu Lap 3, dan (c) **+0,35 bobot suara tambahan** saat memilih dimensi yang cocok. |
| **5** | **Identitas Prisma Belum Menyatu di Driving Loop** (Bagian 6.1 & 7.1) | *Warp Seam* dan tema prisma pada v0.2 baru menjadi dekorasi visual; mekanik inti berkendara masih identik dengan kart racer standar (drift + koin/fragmen). | **Tiga Mekanik Driving Khas Prisma (Tanpa Tombol Tambahan):**<br>1. **Seam Graze:** Melakukan drift dekat garis cahaya *Warp Seam* di tepi jalan mempercepat pengisian Mini-Turbo **+35%** dengan percikan prisma.<br>2. **Prism Slipstream:** Membuntuti lawan (4–24 m di belakang, segaris) membangun jejak cahaya spektrum; penuh pada 1,2 detik untuk burst **+18%**. <br>3. **Air Trick (*Facet Spin*):** Menekan Drift di udara setelah ramp memicu putaran 360° (+2 Fragmen + boost pendaratan). |
| **6** | **Kontrak Teknis & Aturan Fork Belum Tegas** (Bagian 5.4 & 9) | v0.2 belum mendefinisikan struktur data JSON/TS baku untuk Fork, aturan sambungan kurva agar tidak putus ($C^1$ continuity), lokasi respawn saat jatuh di fork, serta arsitektur pasti audio adaptif 2 layer. | Ditetapkan pada **Bagian 4 & 5** dokumen ini: skema JSON/TypeScript terpadu, metode *smooth $C^1$ offset envelope* $\sin^2(\pi u)$ untuk Fork A/B (menjamin posisi & tangen menyatu nol celah dengan trek utama), serta spesifikasi synth/audio adaptif 2 layer (< 1s crossfade). |
| **7** | **Gap antara Dokumen & Bukti Playable Segera** (Bagian 13) | Rencana 14 hari pertama butuh bukti nyata *sebelum* investasi penuh ke pipeline aset Unity; tanpa prototipe terukur, angka tuning v0.2 masih berupa hipotesis di atas kertas. | **Prototipe WebGL 3D (Three.js + Vite + Vitest)** dibangun langsung di workspace ini sebagai pembuktian *game feel*, shader *Prisma Lit*, *Warp Spike < 33 ms*, voting berbobot, 3 slot Lensa, *Dimension Lab*, 2P Split-Screen, dan telemetri KPI secara langsung. |

---

## 3. Evolusi Detail Mekanik v0.3

### 3.1 Alur Balapan 3-Lap "Bias Puncak"
1. **Lap 1 — Dunia Dasar:** Visual putih hangat (*#BFE3F2 / #EDE6D3*), musik lapisan dasar tenang. Saat P1 menyentuh **70% progres Lap 1**, jendela **Voting Prisma (6,0 detik)** terbuka di HUD atas.
2. **Transisi Gerbang Prisma:** Pembalap terdepan mengunci pemenang voting (atau jika seri, dimenangkan oleh pemilih berperingkat paling belakang). Tiap pembalap yang melintasi garis finis Lap 1 masuk **Warp Tunnel lokal (1,6 detik)** dengan motif dimensi pemenang (`cracks`, `crystals`, `spores`, `stars`, `waves`, `grid`), sementara item kuat di tangan langsung dikonversi menjadi **Prism Burst**.
3. **Lap 2 — Dimensi Penuh:** Skin palet, langit gradien 3-warna + bintang, **Fork-Set pemenang**, mutator fisika, hazard aktif (telegraf 0,8 detik + suara peringatan), dan lapisan musik intensitas aktif.
4. **Lap 3 — Bias Puncak (*Prism Overdrive*):** Kembali ke jalur utama dengan **pintasan Prism Shortcut terbuka**, sky/fog campuran 45% Dimensi Lap 2 + 55% Dunia Dasar, tempo musik +10%, boost pad tetap ter-overcharge, dan sisa hazard dimensi di titik krusial.

### 3.2 Matriks Mekanik & Angka Tuning v0.3
- **Stat Kendaraan (Tetap 28 Poin per Arketipe):**
  - **Lesat** (Speed): 8 / 4 / 5 / 6 / 5
  - **Sentak** (Acceleration): 5 / 8 / 6 / 4 / 5
  - **Lincah** (Handling): 5 / 6 / 8 / 4 / 5
  - **Kokoh** (Power): 6 / 4 / 4 / 8 / 6
  - **Dorong** (Boost): 5 / 5 / 5 / 5 / 8
- **Drift & Mini-Turbo + Seam Graze:**
  - Ambang isi: **0,8 detik** (Lv1: +20% selama 0,6s, percikan biru bulat `#56B4E9`) → **1,6 detik** (Lv2: +28% selama 1,0s, percikan oranye runcing `#E69F00`) → **2,6 detik** (Lv3: +35% selama 1,5s, percikan bintang kuning + kilat putih `#F0E442`).
  - Pengali laju pengisian: belok searah drift (`×1,25`), **Seam Graze** (`×1,35` pada 2,4 m dari tepi jalan), mutator *Glasir* (`×1,15`), Lensa *Pengisi Cepat* (`×1,25` dasar × pengali tier).
- **Lensa Spektrum 2-Lapis (v0.3):**
  - *Afinitas Glasir*: Universal +6% drift charge | Resonansi Glasir: menghapus penalti grip (−20% → +5% net) | +0,35 bobot vote Glasir.
  - *Afinitas Kawah*: Universal +8% durasi boost pad | Resonansi Kawah: kebal 1 hazard per lap | +0,35 bobot vote Kawah.
  - *Afinitas Lumut*: Universal +8% tinggi lompat | Resonansi Lumut: boost air trick +35% & +1 Fragmen | +0,35 bobot vote Lumut.
  - *Afinitas Hampa*: Universal +12% kontrol udara | Resonansi Hampa: kecepatan luncur +20% & daya angkat | +0,35 bobot vote Hampa.
  - Tier Lensa: **Redup** (1,0×) → **Terang** (1,25×, 120 Lumen) → **Berkilau** (1,5×, 280 Lumen).

---

## 4. Kontrak Data & Teknis (Data-Driven Schema)

Seluruh konten di v0.3 mengikuti skema terstruktur berikut agar bisa disunting tanpa mengubah logika inti dan siap dipakai ulang jika nanti diporting ke `ScriptableObject` / JSON Unity 6:

### 4.1 Skema Dimensi & Palet (`DimensionDef`)
```ts
interface DimensionDef {
  id: 'base' | 'kawah' | 'glasir' | 'lumut' | 'hampa' | 'fatamorgana' | 'sirkuit';
  palette: {
    sky: string; ground: string; road: string; accent: string; light: string;
    skyTop: string; roadLine: string;
  };
  mutator: {
    boostPadDurationMult: number;
    gripMult: number;
    driftChargeMult: number;
    jumpHeightMult: number;
    airTrickBoostMult: number;
    gravityMult: number;
    airControlMult: number;
    windStrength: number;
    beatSyncBoost: boolean;
  };
  tunnelMotif: 'cracks' | 'crystals' | 'spores' | 'stars' | 'waves' | 'grid';
  bpm: number;
  scaleHz: number[];
}
```

### 4.2 Kontrak Spline & Fork $C^1$ Berkelanjutan (`TrackDef`)
Untuk menjamin Fork tidak pernah menimbulkan patahan arah, celah mesh, atau error fisika saat masuk/keluar:
- Setiap trek didefinisikan sebagai loop tertutup Catmull-Rom dengan LUT panjang busur (*arc-length LUT* 600 sampel).
- Basis lokal selalu **right-handed** konsisten: $\mathbf{T}$ = arah maju (dipetakan ke `-Z` lokal), $\mathbf{R} = \text{normalize}(\mathbf{T} \times \mathbf{Up})$ ter-bank sudut $\beta(s)$ (dipetakan ke `+X` lokal), $\mathbf{U} = \mathbf{R} \times \mathbf{T}$ (`+Y` lokal).
- Setiap **Fork-Set** (`forkA`, `forkB`) beroperasi pada rentang parameter $[s_{\text{start}}, s_{\text{end}}]$ memakai amplop perpindahan mulus $C^1$:
  $$\phi(u) = \sin^2(\pi u), \quad u = \frac{s - s_{\text{start}}}{s_{\text{end}} - s_{\text{start}}} \in [0, 1]$$
  Karena $\phi(0)=\phi(1)=0$ dan $\phi'(0)=\phi'(1)=0$, posisi dan tangen ujung masuk maupun keluar fork menyatu presisi dengan trek utama, panjang fork terjaga dalam $\pm 10\%$ dari jalur utama, dan **seluruh geometri fork sudah di-build sebelum balapan dimulai** sehingga pergantian selama *Warp Tunnel* cukup membalik flag `.visible` (< 2 ms, jauh di bawah batas 33 ms!).
- **Respawn Fork**: jika pembalap terjatuh di area fork, posisi dikembalikan ke `s` saat ini di pusat jalur aktif (`d = 0`) dengan kecepatan awal terpulihkan aman.

### 4.3 Arsitektur Audio Adaptif 2-Layer (Tanpa Aset Eksternal)
- **Layer 1 (Dasar):** Pad harmonik + arpeggio bas berdasar tangga nada dimensi aktif.
- **Layer 2 (Intensitas):** Pulse perkusi + melodi atas yang *crossfade* mulus (`≤ 0,8 detik`) saat memasuki Lap 2, selama *boost/slipstream*, atau di Lap 3 *Bias Puncak* (tempo otomatis +10%).
- **SFX Prosedural:** Mesin dinamis berdasar RPM/kecepatan, desis drift, 3 nada chime Mini-Turbo yang naik oktaf, resonansi kristal *Seam Graze*, chime Fragmen pentatonik naik, telegraf bahaya 0,8 detik (bip ganda), dan *riser* Warp Tunnel.

---

## 5. Matriks Cakupan Vertical Slice 3D (Implementasi di Repositori Ini)

| Spesifikasi PRD v0.2 + v0.3 | Status di Prototipe 3D Ini | Lokasi Implementasi |
|---|---|---|
| Gaya visual **Prisma Datar** (flat-shaded, 3-color sky + stars, Warp Seam, faset) | Terimplementasi penuh (Three.js + shader kustom + ≤ 12 material unik) | `src/game/shaders.ts`, `src/game/world.ts` |
| 7 Palet Dimensi + mutator fisika + 6 motif Warp Tunnel | Terimplementasi penuh (`base`, 4 Lite + 2 bonus pasca-rilis) | `src/data/dimensions.ts`, `src/game/physics.ts` |
| **Skin + Fork + Mutator** tanpa hitch (< 33 ms) | Terimplementasi (2 trek, masing-masing 2 fork $C^1$ + shortcut Lap 3, prebuilt) | `src/data/tracks.ts`, `src/game/spline.ts`, `src/game/world.ts` |
| **Voting Gerbang** berbobot posisi + tie-breaker rank terbawah + 1 tombol | Terimplementasi penuh (trigger 70% Lap 1, 6 detik, bobot 1.0–2.0 + 0.35 Lensa) | `src/game/voting.ts`, `src/ui/HudController.ts` |
| **Lap 3 Bias Puncak** (*Prism Overdrive*) | Terimplementasi (langit/seam hibrida, tempo +10%, shortcut terbuka) | `src/game/engine.ts`, `src/game/world.ts` |
| 6 Karakter siluet unik + 5 arketipe 28 poin + Odo berubah hue | Terimplementasi (6 model 3D prosedural, sayap luncur, blob shadow) | `src/data/characters.ts`, `src/game/meshes.ts` |
| Drift 3 level + **Seam Graze** + **Slipstream** + **Glider & Air Trick** | Terimplementasi penuh dengan partikel bentuk berbeda per level | `src/game/physics.ts`, `src/game/meshes.ts` |
| 8 Item Lite + **Item Basi** (>20s/>30s) + **Prism Burst** di Gerbang | Terimplementasi penuh + filter jarak waktu | `src/data/items.ts`, `src/game/itemSystem.ts` |
| 3 Slot **Lensa** (12 Lensa × 3 Tier, 5 Loadout, progres Lumen) | Terimplementasi + penyimpanan lokal persisten | `src/data/lenses.ts`, `src/game/storage.ts`, `src/ui/MenuController.ts` |
| Mode: **Grand Prix**, **Quick Race**, **Time Attack + Dimension Lab + Ghost**, **2P Split-Screen**, **Fragmen Rush** | Terimplementasi ke-5 mode siap dimainkan | `src/game/engine.ts`, `src/ui/MenuController.ts` |
| Aksesibilitas: Okabe-Ito, Kontras Tinggi, Kurangi Efek, Skala HUD, Auto-Gas/Steer Assist, ID/EN | Terimplementasi lengkap | `src/data/i18n.ts`, `src/style.css`, `src/ui/MenuController.ts` |
| Telemetri Kualitas Inti & Anggaran Performa (`F3`) | Terimplementasi live + ringkasan pasca-balapan | `src/ui/HudController.ts`, `src/game/engine.ts` |

---

## 6. Panduan Migrasi ke Unity 6 + URP (Tahap Produksi Lanjut)

Apabila prototipe WebGL ini lulus *gate* playtest internal (≥ 70% penguji mencapai mini-turbo dalam ≤ 90 detik, ≥ 90% memahami voting Gerbang setelah balapan ke-2, ≥ 2 dari 3 memilih main lagi), langkah berikutnya untuk produksi komersial penuh di **Unity 6 + URP**:
1. Ekspor file data di `src/data/*.ts` menjadi aset JSON / `ScriptableObject` Unity.
2. Terjemahkan logika shader `createPrismaMaterial` dan `createWarpTunnelOverlay` ke **URP Shader Graph** (mendukung SRP Batcher + global palette LUT).
3. Pertahankan sim kendaraan kinematik 60 Hz (`physics.ts`) dalam `FixedUpdate` C# tanpa ketergantungan penuh pada Rigidbody mesh collider agar mudah diintegrasikan dengan **Photon Fusion Karts** / **Unity Netcode** untuk lobi online 8 pemain.
