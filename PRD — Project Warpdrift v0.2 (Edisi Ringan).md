# PRD — Project Warpdrift v0.2 (Edisi Ringan)

*Kritik atas v0.1, hasil riset referensi, dan arahan visual · 1 Desember 2026 · Draft untuk review*

**Cara membaca.** **\[Ref\]** = diamati dari sumber publik (daftar di bagian 14). **\[Rek\]** = rekomendasi desain; angka adalah titik awal tuning dan wajib diuji lewat playtest. **\[Asumsi\]** = perlu dikonfirmasi. **\[Ubah\]** dan **\[Baru\]** menandai perbedaan dari v0.1. Warpdrift tetap nama kerja.

## 1. Verdict dan keputusan inti

v0.1 adalah kerangka yang rapi dan jujur soal risiko. Masalahnya ada di empat tempat:

1. **Diferensiasi lemah.** Tiga pilar (Gerbang Dimensi, kendaraan transformasi, Modul) adalah tiga fitur utama CrossWorlds dengan nama baru. Tanpa hook orisinal, Warpdrift akan selalu dibandingkan dengan game buatan tim besar.
2. **“Ringan” belum tercermin di scope.** Jumlah scene, aset karakter, mode, dan online ber-rank setara proyek 10+ orang.
3. **Ada angka dan klaim yang saling bertabrakan** (bagian 3).
4. **Visual nyaris tidak diarahkan.** Hanya ada satu frasa “low-poly terstilisasi” di tabel risiko.

Keputusan inti v0.2:

| Topik | v0.1 | v0.2 |
| --- | --- | --- |
| Gaya visual | Belum ditentukan | **Prisma Datar**: low-poly flat-shaded, palet spektrum, hampir tanpa tekstur |
| Dimensi | Scene varian terpisah per Gerbang | **Skin + Fork + Mutator**, dimuat sebagai data dan potongan scene kecil |
| Pemilih Gerbang | Pemimpin lap 1 | **Voting semua pemain**, berbobot posisi |
| Modul | Papan 6 slot dengan biaya slot | **Lensa**: 3 slot, 3 kategori |
| Transformasi | Darat, air, udara | Darat + luncur; air menyusul pasca-rilis |
| Online | 12 pemain + Liga Dunia di 1.0 | Lobi 8 pemain di 1.0; 12 pemain dan ranked setelah uji soak |
| Engine | Unity atau UE5 | Unity 6 + URP; target 60 FPS di Steam Deck |
| KPI | Retensi gaya mobile | KPI PC premium + uji kualitas inti (bagian 11) |
| Harga | Premium + season pass kosmetik, tetapi konten season gratis tidak terbiayai | Premium harga rendah + konten season gratis + kosmetik opsional |

## 2. Pelajaran dari referensi

| Referensi | Yang berhasil | Yang dikritik | Pelajaran untuk Warpdrift |
| --- | --- | --- | --- |
| **Sonic Racing: CrossWorlds** (SEGA, 2025) \[Ref\] | Travel Ring menambah variasi tiap balapan; 24 trek + 15 dunia lewat ring (39 total); trek punya jalur off-road, vertikalitas, dan pintasan; kustomisasi dalam; Steam Deck Verified; OpenCritic 83 dan Steam “Very Positive” (±11,6 ribu ulasan pada snapshot yang saya temukan) | Item tidak seimbang dan mendorong sandbagging (menimbun item kuat sampai akhir); error online melempar pemain ke lobi; transisi portal selalu sama dan membosankan; sebagian dunia lap-2 tidak bisa dimainkan penuh sehingga sulit dilatih; pilihan pemain atas ring terbatas; harga $69,99 plus DLC dinilai mahal untuk isinya; stutter dilaporkan di dekat Travel Ring (UE5, PS5) | Pertahankan ide “lintasan berubah”, tetapi buat transisi bervariasi, bisa dilatih, bisa dipilih semua pemain, dan murah secara teknis |
| **Mario Kart World** (Nintendo, 2025) \[Ref\] | 24 pemain dan Knockout Tour dipuji; split-screen berjalan baik | Free Roam dianggap kosong dan kurang hadiah berarti; 24 pemain dinilai terlalu kacau oleh sebagian reviewer | Jangan membangun fitur lebar tanpa kedalaman. 12 pemain cukup; Arena Party dan Liga Dunia ditunda sampai inti solid |
| **art of rally** (Funselektor, 2020) \[Ref\] | Low-poly dengan warna solid dan poligon hemat, hampir tanpa tekstur; dibuat tim kecil; gaya visual menjadi identitas | Bukan party racer; kedalaman handling lebih mirip sim | Gaya visual bisa menjadi pembeda sekaligus murah. Disiplin palet lebih penting daripada jumlah poligon |
| **Super Indie Karts**, **Penguin Kart Racer** \[Ref\] | Kart racer indie bergaya 90-an; spek minimum sangat rendah (GPU kelas GT 430 di Super Indie Karts); Penguin Kart Racer punya split-screen 4 pemain dan “penjaga” yang hanya muncul untuk posisi terakhir dan menahan satu serangan | Cakupan konten kecil | Pasar indie kart-racer menerima skala kecil bila rasa berkendara bagus; ide catch-up selain rubber band layak diuji |
| **Hyperboard Extreme** (rilis gratis, Sept 2026) \[Ref\] | Vertical slice gratis di Steam sebagai bukti konsep dan uji minat | — | Rencanakan demo gratis dari Vertical Slice |
| **Photon Fusion Karts**, **Unity Multiplayer Kart** \[Ref\] | Sampel kart-racer server-authoritative dengan client prediction (Fusion Karts: hingga 8 pemain) | — | Mulai dari fondasi yang sudah terbukti, jangan menulis netcode dari nol |

## 3. Kritik detail atas v0.1

| # | Temuan | Dampak | Perbaikan |
| --- | --- | --- | --- |
| 1 | **Biaya Gerbang tidak dihitung.** “2–3 Gerbang per trek” × 12 trek = 24–36 varian, padahal rencana rilis hanya 8 varian dan spesifikasi mewajibkan tiap varian punya spline, checkpoint, dan item box sendiri. Dibaca harfiah, itu 36–48 scene, mendekati CrossWorlds yang punya 39. | Scope melonjak 2–3× tanpa terlihat | Bagian 5 |
| 2 | **Transisi additive ≤ 3 detik tanpa loading** adalah risiko hitch terbesar. Tim SEGA pun dilaporkan mengalami stutter di dekat Travel Ring. | Frame drop tepat di momen pembeda utama | Preload potongan kecil + Warp Tunnel sebagai penutup |
| 3 | **Dua angka latensi**: ±120 ms (bagian 18) dan 150 ms (QA dan E10). | Target uji tidak jelas | Satu angka: playable ≤ 150 ms RTT, degradasi anggun sampai 250 ms |
| 4 | **Klaim determinisme.** Fixed timestep 60 Hz membantu prediksi, tetapi tidak menjamin hasil identik lintas CPU dan platform (cross-play), dan server tick 30 Hz berbeda dengan sim 60 Hz. | Desync yang sulit dilacak | Sim kendaraan kustom + snapshot; jangan bergantung pada determinisme lintas platform (bagian 9) |
| 5 | **KPI retensi 40/18/8 meminjam kebiasaan F2P mobile.** Data GameAnalytics (2025): median mobile ±22/±4/±0,7 persen, top 10% ±40/±12/±4; median PC D1 ±7% dan D30 ±0,2%, dengan keberhasilan PC terlihat di durasi sesi dan playtime. | Target v0.1 setara atau melampaui top 10% mobile di ketiga titik | Bagian 11 |
| 6 | **Monetisasi tidak menutup biaya konten.** Premium + season pass kosmetik, tetapi Live Ops menjanjikan trek, karakter, dan Modul baru tiap 8–12 minggu. | Konten gratis tanpa sumber dana | Bagian 10 |
| 7 | **Aset karakter terlalu berat.** 30–50 ribu poligon, 3 kostum, 25 animasi, 40 baris suara × 12 karakter; dari kamera kart-racer detail itu nyaris tidak terlihat. | Memakan anggaran seni dan performa | 5–8 ribu tris, kostum lewat palet, 10 animasi, 8 reaksi suara generik |
| 8 | **Terlalu dekat dengan referensi**, padahal bagian 5 melarangnya: papan 6 slot yang dibuka lewat bermain (sama dengan Gadget board), mulai balapan dengan item, lima tipe kendaraan bernama sama, koleksi ring yang menambah performa, mini-turbo biru-oranye-ungu, dan sembilan item yang semuanya arketipe klasik genre. | Risiko citra “klon” dan IP | Bagian 7 dan Lampiran A |
| 9 | **Item rawan sandbagging.** Bobot posisi + slot kedua (Stok Ganda) persis kondisi yang dikeluhkan di CrossWorlds. | Online tidak menyenangkan | Bagian 7.3 |
| 10 | **Online ber-rank di 1.0** butuh populasi, matchmaking, dan anti-cheat; CrossWorlds sendiri dikritik karena error online. | Risiko terbesar di akhir proyek | Tunda ke Season 1 |
| 11 | **Transformasi 3 mode × 2 bentuk kendaraan** (Kart, Glider Board) = 6 kombinasi handling, animasi, dan desain trek, padahal epik E5 hanya P1. | Beban desain dan QA berlipat | Darat + luncur dulu |
| 12 | **Balapan gabungan Grand Prix tidak dianggarkan**: menyambung satu lap dari tiga trek butuh segmen konektor. | Biaya tersembunyi | Gerbang menjadi konektor: 1 segmen penghubung per cup |
| 13 | **Celah dokumen**: tidak ada anggaran performa, perangkat uji, art direction, bahasa visual HUD dan gameplay, aksesibilitas warna (level mini-turbo hanya dibedakan lewat warna), kriteria berhenti per fase, dan rencana demo. | Keputusan visual dan performa menunggu terlalu lama | Bagian 6, 11, 13 |
| 14 | **Enam pertanyaan terbuka** sebenarnya sudah bisa dijawab dengan data yang ada. | Proyek menunggu keputusan | Bagian 12 |

## 4. Pilar dan hook orisinal

Tagline kerja: **“Satu lintasan, enam cara melihatnya.”**

1. **Satu lintasan, banyak bias cahaya.** \[Baru\] Dunia Dasar adalah cahaya putih, Gerbang adalah prisma, dan tiap dimensi adalah satu pita spektrum yang mengubah warna, hazard, dan fisika ringan pada lintasan yang sama. Ini juga cara murah untuk mencapai “lintasan berubah tiap lap”.
2. **Semua ikut memilih.** \[Baru\] Dimensi lap 2 diputuskan voting seluruh pemain, berbobot posisi sehingga yang tertinggal punya suara lebih besar. Ini menjawab pilihan yang terbatas di referensi dan menciptakan momen sosial di mode lokal.
3. **Drift yang cepat dipahami, build yang sederhana.** Rasa berkendara adalah produknya. Lensa menggantikan papan slot yang dinilai membingungkan di awal oleh ulasan referensi.

## 5. Gerbang Dimensi v2: Skin + Fork + Mutator

### 5.1 Alur lap \[Ubah\]

| Tahap | Perilaku |
| --- | --- |
| Lap 1 — Dunia Dasar | Trek normal. Menjelang akhir lap, 2 Gerbang Prisma (3 pada cup lanjut) bertanda ikon dan hue dimensi. |
| Voting | Jendela 6 detik dibuka saat pemimpin berada 10 detik sebelum Gerbang. Semua pemain memilih dengan geser kiri/kanan atau tombol bahu tanpa melepas kemudi. AI memilih acak berbobot. |
| Lap 2 — Dimensi | Dimensi pemenang voting: skin warna dan prop, fork rute (2–3 segmen berbeda), mutator fisika ringan, hazard, dan musik. |
| Lap 3 — Dunia Dasar Berubah | Kembali ke trek dasar dengan perubahan cuaca, satu pintasan baru, dan sisa hazard dari dimensi sebelumnya. |

**Aturan voting \[Rek\].** Bobot suara linear dari 1,0 (peringkat 1) sampai 2,0 (peringkat terakhir). Seri dimenangkan pilihan pemain peringkat paling belakang. Semua abstain: server memilih acak dengan seed. Server mengunci hasil dan menyiarkannya bersama waktu transisi. Hasil ditampilkan sebagai bilah tipis, bukan layar penuh.

### 5.2 Tiga tingkat perubahan

| Tingkat | Isi | Biaya | Rilis |
| --- | --- | --- | --- |
| T1 Skin | LUT palet, skybox, set prop dan VFX, musik, mutator fisika | Rendah (data + shader) | Semua dimensi di 1.0 |
| T2 Fork | 2 fork-set per trek: 2–3 segmen jalan alternatif dengan panjang ±10% dari aslinya | Sedang | 1.0 (2 per trek) |
| T3 Remap | Tata letak lintasan baru total | Tinggi | Pasca-rilis, 1–2 “Dimensi Unggulan” per season |

### 5.3 Mutator: dimensi lebih dari sekadar ganti warna

Mutator adalah baris di tabel data; hazard memakai skrip yang dipakai ulang. Nilai awal \[Rek\]:

| Dimensi | Mutator | Efek | Hazard |
| --- | --- | --- | --- |
| Kawah | Panas | Boost pad +25% lebih panjang | Semburan lava berkala, telegraf 0,8 detik |
| Glasir | Licin | Grip −20%, mini-turbo terisi +15% lebih cepat | Es retak setelah dilewati |
| Lumut | Pegas | Tinggi lompat +30%, gauge boost dari trik udara ×1,5 | Trampolin spora |
| Hampa | Gravitasi rendah | Gravitasi ×0,6, kontrol udara lebih besar, jalur luncur | Meteorit kecil dengan telegraf |
| Fatamorgana (pasca-rilis) | Angin | Dorongan samping periodik | Badai pasir ringan |
| Sirkuit (pasca-rilis) | Pulsa | Boost pad aktif mengikuti ketukan musik | Grid yang berkedip |

### 5.4 Teknis \[Rek\]

- Satu trek = 1 scene dasar + 2 fork-set (potongan scene kecil, dimuat additive) + skin.
- Skin hanyalah LUT palet + material set + prefab prop. Keenam skin tetap resident (±1–2 MB per skin), jadi pergantian skin tidak memerlukan I/O.
- Kedua fork di-preload selama lap 1 (±15–25 MB masing-masing). Setelah voting terkunci, fork yang kalah dibuang. Anggaran memori: dasar + 2 fork selama jendela voting, lalu dasar + 1 fork.
- **Warp Tunnel** 1,5–2 detik (shader unlit, FOV +12°, vignette) menutupi pergantian. Kendaraan mempertahankan momentum. Pergantian skin dan aktivasi fork dijadwalkan di tengah terowongan agar hitch tidak terlihat. Tiap dimensi punya warna dan motif terowongan sendiri (retakan, kristal, spora, bintang), menjawab kritik bahwa transisi di referensi selalu sama.
- Tiap fork membawa spline dan checkpoint alternatif; posisi balapan dihitung per segmen.
- Fallback: bila preload gagal, jalankan T1 saja (skin tanpa fork), tanpa layar loading dan tanpa crash.
- Online: server menentukan hasil voting, seed, dan waktu transisi; klien hanya merender.
- **Dimension Lab** \[Baru\]: di Time Attack, pilih trek + dimensi untuk latihan 3 lap penuh, sehingga dimensi bisa dilatih (kelemahan di referensi).
- **Penyaringan Gerbang** \[Baru, perlu playtest\]: item kuat (Gelombang Kejut, Petir Dimensi) yang masih dipegang saat melewati Gerbang berubah menjadi Sprint. Ini mendorong pemain memakai item sebelum Gerbang dan melawan penimbunan item.

### 5.5 Hitung ulang biaya (estimasi scene-equivalent)

| Skenario | Komposisi | Total |
| --- | --- | --- |
| v0.1 dibaca harfiah | 12 dasar + 24–36 varian penuh | 36–48 |
| v0.1 sesuai klaim | 12 dasar + 8 varian penuh | 20 (tidak konsisten dengan 2–3 Gerbang per trek) |
| v0.2 penuh | 12 dasar + 24 fork-set (±30% scene dasar) | ≈ 19 |
| v0.2 Lite | 6 dasar + 12 fork-set | ≈ 10 |

## 6. Arah visual: Prisma Datar

### 6.1 Konsep

Low-poly flat-shaded dengan palet terbatas dan garis cahaya. Narasi visual: Dunia Dasar adalah cahaya putih hangat yang high-key dan tenang; Gerbang adalah prisma; tiap dimensi adalah satu pita spektrum yang jenuh, kontras, dan emisif. Kontras “tenang ke intens” membuat pemain langsung tahu sedang berada di dimensi.

Dua motif tanda tangan: **Warp Seam** (garis cahaya tipis di tepi jalan, bingkai Gerbang, dan HUD) dan **faset segitiga** (logo, ikon, VFX, bahkan tubuh salah satu karakter). Acuan disiplin gaya adalah art of rally \[Ref\] (warna solid, poligon hemat, hampir tanpa tekstur), bukan untuk meniru bentuknya. Ini sekaligus menjauh dari CrossWorlds yang memakai UE5 dengan fidelitas lebih tinggi.

### 6.2 Palet dimensi (nilai awal \[Rek\])

Aturan: **Jalan selalu lebih gelap dan kurang jenuh daripada Tanah**, dan tepi jalan selalu diberi Warp Seam berwarna Aksen atau Cahaya.

| Dimensi | Hue | Langit | Tanah | Jalan | Aksen | Cahaya |
| --- | --- | --- | --- | --- | --- | --- |
| Dunia Dasar | Putih hangat | #BFE3F2 | #EDE6D3 | #4A5560 | #F4A259 | #FFF6DA |
| Kawah | Merah | #3B0F1A | #7A2E1D | #2B2B33 | #FF6B35 | #FFC857 |
| Fatamorgana | Kuning | #F7D488 | #E3B35C | #5E4B3B | #7B3FA0 | #FFF1B8 |
| Lumut | Hijau | #0E2A2B | #1F5C4A | #1B2A2E | #7CFF6B | #C6FF9E |
| Glasir | Cyan | #9FE7F5 | #E6F7FB | #2D4A66 | #3DD6F5 | #FFFFFF |
| Hampa | Violet | #120B2E | #2A1B5C | #1A1530 | #9B6BFF | #E3D4FF |
| Sirkuit | Magenta | #0B0B14 | #1B1B2F | #101018 | #FF2E97 | #B6FF3B |

Enam hue tersebar rata di roda warna, sehingga dimensi dikenali lewat hue + ikon faset + motif musik, bukan hue saja.

### 6.3 Bahasa visual gameplay (keterbacaan)

Aturan emas: **informasi tidak boleh hanya lewat warna**; wajib ditambah bentuk, gerak, atau suara \[Ref: pedoman desain ramah buta warna\]. Palet Okabe-Ito dipakai untuk elemen yang harus terbedakan di semua tipe buta warna.

| Elemen | Aturan | Pembeda selain warna |
| --- | --- | --- |
| Boost pad | Chevron berwarna Cahaya dimensi | Panah bergulir |
| Item box | Kubus berputar, selalu putih-emas di semua dimensi | Glif prisma di sisi kubus |
| Hazard | Warna mengikuti Aksen dimensi | Tepi bergerigi, pola garis diagonal, telegraf 0,8 detik, suara peringatan |
| Gerbang Prisma | Bingkai segitiga besar, hue dimensi | Ikon dimensi dan berkas cahaya vertikal agar terlihat dari ±150 m |
| Fragmen (kolektibel) | Kristal kecil berputar, warna Cahaya | Bentuk kristal + suara denting naik |
| Pintasan off-road | Butiran partikel dan panah tipis di mulut pintasan | Perubahan permukaan jalan |
| Mini-turbo level 1 | #56B4E9 | Percikan bulat kecil, nada rendah |
| Mini-turbo level 2 | #E69F00 | Percikan runcing, nada menengah |
| Mini-turbo level 3 | #F0E442 dengan inti putih | Bentuk bintang + kilat singkat, nada tinggi |

### 6.4 Pipeline aset murah \[Rek\]

- **Satu shader utama “Prisma Lit”**: vertex color × LUT palet × AO yang ditanam di vertex × rim light. Skin = mengganti LUT global, jadi **tanpa bake ulang** dan tanpa lightmap.
- Cahaya: satu arah matahari + ambient hemisfer; bayangan kendaraan berupa blob shadow; satu cascade bayangan hanya di preset Sedang ke atas.
- Tekstur: satu atlas gradien 256×256 per kit dan satu atlas decal 1024×1024; tanpa normal map.
- **4 biome kit** (1 per cup; 2 di versi Lite) dengan ±40 prop modular pada grid 4 m. Prop memakai instancing dan SRP Batcher.
- Langit: shader gradien 3 warna + bintang prosedural; awan = 8–12 kartu billboard.
- Trek dibuat dengan tool spline (extrude jalan + kit) agar satu orang bisa membuat satu trek dalam hitungan hari \[Asumsi\].

### 6.5 Karakter dan kendaraan

Enam karakter orisinal untuk Lite (nama kerja). Uji siluet: harus terbedakan dalam versi hitam-putih 64 px, dan tidak boleh berpola “maskot hewan berbaju dengan sepatu khas”.

| Karakter | Tipe | Kunci siluet |
| --- | --- | --- |
| Ratri | Speed | Ramping, syal reflektif panjang |
| Bayu | Power | Kotak, helm las bulat |
| Kirana | Handling | Melengkung, antena rambut |
| Tala | Acceleration | Kecil, sepatu roket mungil |
| Gema | Boost | Robot kecil, antena pengeras suara |
| Odo | Handling | Makhluk berkaki dengan tubuh faset kristal yang berubah hue mengikuti dimensi |

Anggaran: 5–8 ribu segitiga untuk karakter + kendaraan, satu material per karakter (atlas palet), kostum dibuat lewat swap palet, 10 animasi inti (idle, belok kiri/kanan, drift kiri/kanan, kena serangan, boost, trik, menang, kalah), dan 8 klip reaksi suara generik. Opsional \[Asumsi\]: motif Nusantara (batik, siluet candi, laut dan gunung berapi) sebagai identitas lokal yang sulit ditiru, dengan konsultasi budaya agar tidak menyentuh simbol sakral.

### 6.6 VFX, kamera, transisi \[Rek\]

- Boost: FOV +8–12° (kurva 0,2 detik) dan speed lines lewat shader di tepi layar; tanpa motion blur penuh.
- Mini-turbo: sprite percikan + mesh kerucut api, bukan simulasi partikel berat; batas 150 partikel per kendaraan.
- Warp Tunnel: lihat bagian 5.4.
- Color grading: satu Volume global; LUT tiap dimensi di-lerp selama 0,5 detik.
- Kamera: dua preset jarak; split-screen memakai FOV lebih sempit dan HUD ringkas.

### 6.7 UI dan HUD

- Bahasa visual: panel miring 12° (jajar genjang), garis Warp Seam, dan ikon faset. Dua font berlisensi bebas: satu display tebal dan satu monospace untuk angka \[Asumsi: periksa lisensi\].
- HUD solo: posisi (kiri atas), lap (kanan atas), item (bawah tengah), gauge boost melengkung (bawah kanan) dengan penghitung Fragmen, speedometer kecil, dan minimap opsional.
- Split-screen 3–4 pemain: hanya posisi, lap, item, dan gauge ringkas; teks ≥ 24 px pada 1080p.
- Kartu voting: dua kartu ikon dimensi di tengah atas dengan hitung mundur 6 detik.
- Skala UI 80–150% dan kontras teks ≥ 4,5:1.
- Warna tim memakai biru #0072B2 dan oranye #E69F00 (Okabe-Ito) plus bentuk ikon yang berbeda.

### 6.8 Anggaran performa \[Rek\]

| Aspek | Preset Sedang (Steam Deck, 60 FPS) | Preset Rendah (iGPU atau split-screen 4) |
| --- | --- | --- |
| Resolusi render | Native (1280×800 di Deck) | 50% per kuadran pada 4 pemain |
| Segitiga per viewport | ≤ 150 ribu | ≤ 80 ribu |
| Draw call per kamera | ≤ 600 | ≤ 350 |
| Material unik per scene | ≤ 12 | ≤ 12 |
| Memori tekstur + mesh per balapan | ≤ 600 MB | ≤ 400 MB |
| Partikel aktif | ≤ 1.500 | ≤ 500 |
| Bayangan | 1 cascade (30 m) + blob | Blob saja |
| Post-processing | Tonemap + bloom ringan + vignette | Tonemap saja, tanpa HDR |
| Jarak render | 250 m dengan kabut | 150 m dengan kabut |
| Waktu muat ke balapan | ≤ 10 detik (SSD) | ≤ 20 detik (HDD) |
| Pergantian dimensi | Tidak ada frame > 33 ms | Sama |

Perangkat uji \[Asumsi\]: Steam Deck, laptop iGPU kelas Intel Iris Xe atau AMD Vega, dan PC kelas GTX 1050 Ti. Semua angka wajib divalidasi di perangkat tersebut sebelum Vertical Slice. Dasar: CrossWorlds berstatus Steam Deck Verified \[Ref\], dan dokumentasi URP menyarankan SRP Batcher, mematikan HDR di perangkat rendah, serta meminimalkan jumlah kamera \[Ref\].

### 6.9 Aksesibilitas visual

- Mode buta warna: Aksen dan hazard diganti ke subset Okabe-Ito; bentuk dan pola tidak berubah.
- Mode kontras tinggi: Warp Seam lebih tebal dan area luar jalan didesaturasi.
- Opsi kurangi efek: mematikan FOV kick, goyangan kamera, kilat Warp Tunnel, dan membatasi Kabut Spektrum.
- Skala HUD 80–150%, subtitle, remap kontrol, assist kemudi dan gas otomatis (dari v0.1).
- Voting Gerbang bisa dilakukan dengan satu tombol (pilihan bergulir) dan otomatis abstain bila tidak ada input.

## 7. Mekanik inti (revisi)

### 7.1 Drift dan mini-turbo

Angka v0.1 dipakai sebagai titik awal tuning: isi 0,8 / 1,6 / 2,6 detik, durasi boost 0,6 / 1,0 / 1,5 detik, bonus kecepatan +20% / +28% / +35%. Warna dan bentuk percikan diganti sesuai bagian 6.3. Tambahan \[Baru\]: assist drift yang membantu kemudi, dan target belajar bahwa pemain baru mencapai mini-turbo pertama dalam ≤ 90 detik.

### 7.2 Fragmen (pengganti ring)

Maksimum 30 Fragmen menambah kecepatan puncak; terkena serangan menjatuhkan sebagian. Sumber: koleksi di trek, trik udara, dan drift. Penggantian nama menjauhkan kosakata dari referensi dan menyatu dengan tema prisma.

### 7.3 Item dan anti-sandbagging

| Item | Perilaku | Counter | Status |
| --- | --- | --- | --- |
| Pelacak (ex Roket Pencari) | Mengejar pembalap di depan | Perisai, Cermin, boost | Lite |
| Peluru Pantul | Lurus, memantul 2 kali | Menghindar | Lite |
| Ranjau | Dijatuhkan di trek | Lompat | Lite |
| Perisai | Memblok 1 serangan, 6 detik | — | Lite |
| Sprint | +30% kecepatan, 2 detik | — | Lite |
| Gelombang Kejut | Memutar kendaraan dalam radius 20 m | Perisai, lompat | Lite; kena Penyaringan Gerbang |
| Kait Tarik \[Baru\] | Mengait pembalap di depan dalam jarak 30 m dan menarik pemakai ke posisinya dengan boost singkat | Perisai, memutus jarak | Lite |
| Jangkar Gravitasi \[Baru\] | Zona gravitasi rendah 4 detik di trek: kendaraan di dalamnya melayang pendek dan kehilangan grip | Menghindari zona | Lite |
| Cermin Prisma \[Baru\] | Memantulkan proyektil berikutnya, 5 detik | — | Pasca-rilis |
| Magnet Fragmen | Menarik Fragmen sekitar, 5 detik | — | Pasca-rilis |
| Kabut Spektrum (ex Kabut Tinta) | Menurunkan keterbacaan layar lawan di depan selama 3 detik, opasitas maksimum 60% | — | Pasca-rilis; ada opsi pembatas aksesibilitas |
| Petir Dimensi | Memperlambat semua di depan 2,5 detik | Perisai, Cermin | Pasca-rilis; kena Penyaringan Gerbang |

Pengaman terhadap penimbunan item \[Rek\]:

1. **Item basi.** Item yang ditahan > 20 detik mulai berpendar; > 30 detik otomatis dilepas dalam versi lemah (Sprint kecil).
2. **Penyaringan Gerbang** (bagian 5.4).
3. Item kuat tidak muncul pada 10 detik pertama dan tidak muncul untuk peringkat 1–3.
4. Satu slot item secara baku; Stok Ganda hanya di tier Berkilau dan nonaktif di mode kompetitif.
5. Bobot item berdasarkan **jarak waktu ke pemimpin**, bukan hanya peringkat, agar rombongan padat tidak mendapat item kuat berlebih.
6. Telemetri: durasi tahan item, perubahan posisi akibat item yang ditahan > 20 detik, dan persentase balapan yang diputuskan oleh item di 15 detik terakhir.

### 7.4 Catch-up dan AI

Rubber band +8% kecepatan puncak untuk posisi terakhir hanya berlaku untuk AI dan mode offline; online mengandalkan distribusi item. AI punya 4 level agresivitas per kelas dan jalur dari spline dengan variasi acak per lap (dari v0.1). Ide untuk diuji: pelindung khusus posisi terakhir seperti di Penguin Kart Racer \[Ref\], dengan risiko pemain sengaja berada di posisi terakhir.

### 7.5 Kendaraan

- Lima tipe dengan total stat tetap 28 poin, bernama baru: **Lesat** (Speed), **Sentak** (Acceleration), **Lincah** (Handling), **Kokoh** (Power), **Dorong** (Boost). Tabel stat v0.1 dipakai sebagai titik awal.
- Bentuk: hanya Kart di 1.0. Glider Board menjadi konten Season 1 (boost dan manuver udara tinggi, ketahanan tabrak rendah).
- Transformasi: darat + luncur (sayap terbuka otomatis di ramp dan jalur luncur, transisi ≤ 0,5 detik). Air menyusul pasca-rilis. Dimensi Hampa sudah memberi rasa “udara” tanpa mode kendaraan baru.
- Kustomisasi: part (bodi, roda, sayap) memengaruhi stat; kosmetik (warna, decal, aura, klakson) lewat palet dan flag shader, tidak memengaruhi stat.

### 7.6 Lensa (pengganti Modul) \[Ubah\]

| Slot | Fokus | Contoh (Lite) |
| --- | --- | --- |
| Lensa Laju | Drift, boost, Fragmen | Pengisi Cepat (drift terisi 25% lebih cepat), Pendaratan Mulus (boost kecil saat mendarat), Jangkauan Fragmen (radius ×2), Start Fragmen (mulai dengan 10 Fragmen) |
| Lensa Tempur | Item | Pelindung Awal (mulai dengan Perisai), Pemulihan Cepat (spin-out −30%), Tinju Raksasa (Pelacak menjadi proyektil besar dan lambat), Stok Ganda (+1 slot item, tier Berkilau saja) |
| Lensa Spektrum | Afinitas dimensi | Afinitas Glasir (+grip di Glasir), Afinitas Kawah (kebal 1 hazard per lap), Afinitas Lumut (lompat dan trik lebih besar), Afinitas Hampa (kontrol udara lebih besar) |

Tiga tingkat per lensa: Redup, Terang, Berkilau (dibuka lewat progres). Aturan: satu lensa per slot, tanpa biaya slot, 5 loadout tersimpan, Lensa Tempur nonaktif di Time Attack, tidak dijual dengan uang nyata. Lite: 12 lensa (4 per kategori), 1.0 penuh: 24, pasca-rilis: +6 per season.

Alasan: papan slot berbiaya di referensi dinilai membingungkan di awal dan terlalu meta-heavy di online \[Ref\], sedangkan tiga kategori memberi pilihan bermakna dengan ruang kombinasi yang bisa diseimbangkan (4 × 4 × 4 = 64 kombinasi di Lite). Lensa Spektrum menjadikan voting dimensi sebagai keputusan strategis. Bila Anda tetap ingin nama “Modul”, struktur tiga kategori tetap direkomendasikan.

## 8. Mode dan scope

| Area | v0.1 untuk 1.0 | v0.2 Lite untuk 1.0 | Pasca-rilis |
| --- | --- | --- | --- |
| Trek dasar | 12 | 6 (2 cup × 3) | +6 |
| Biome kit | Tidak dihitung | 2 | +2 |
| Skin dimensi | 8 varian penuh | 4 (Kawah, Glasir, Lumut, Hampa) | +2 (Fatamorgana, Sirkuit) |
| Fork-set | — | 12 | +12 |
| Karakter | 12 | 6 | +2 per season |
| Item | 9 | 8 | +4 |
| Lensa/Modul | 30 | 12 | +6 per season |
| Kendaraan | 5 tipe × 2 bentuk | 5 tipe, Kart saja | Glider Board |
| Transformasi | Darat, air, udara | Darat + luncur | Air |
| Mode | Grand Prix, Time Attack, Arena Party 5 mode, Liga Dunia, Lobi Teman, split-screen 4 | Grand Prix (2 cup, 8 balapan termasuk 2 gabungan), Time Attack + Dimension Lab, Lobi Teman (lokal 1–4, online 8), Arena Party 2 mode (Fragmen Rush, Gate Dash) | Liga Dunia, Arena Party +3 mode, lobi 12 pemain |
| Audio | Musik adaptif penuh | 2 layer per dimensi (dasar + intensitas), crossfade ≤ 1 detik | Layer tambahan |
| Lokalisasi | Indonesia + Inggris | Indonesia + Inggris | Bahasa lain |

Grand Prix Lite: 2 cup × 4 balapan (3 trek + 1 balapan gabungan yang disambung lewat Gerbang). Poin 15-12-10-8-7-6-5-4-3-2-1-0 dipertahankan.

## 9. Teknis ringan

- **Engine \[Rek\]: Unity 6 (6000.x) + URP.** Dokumentasi URP menyediakan jalur performa untuk perangkat rendah (SRP Batcher, matikan HDR, minimalkan kamera) \[Ref\]; ada sampel kart-racer multiplayer siap pakai \[Ref\]; CrossWorlds sendiri memakai UE5 dan masih dilaporkan stutter \[Ref\]. Catatan: GPU Resident Drawer menurunkan beban CPU tetapi dapat menaikkan beban GPU di perangkat rendah, jadi uji dulu di Steam Deck dan iGPU sebelum diaktifkan \[Ref\].
- **Sim kendaraan:** kinematik kustom (raycast + suspensi pegas), langkah tetap 60 Hz, tanpa Rigidbody engine untuk kendaraan. Tabrakan antar-kendaraan berupa **bump impulse lunak**, bukan rigidbody penuh, agar prediksi dan rekonsiliasi murah \[Rek\].
- **Netcode:** mulai dari sampel terbukti (Photon Fusion Karts untuk 8 pemain; Unity Multiplayer Kart sebagai contoh server-authoritative dengan prediction, reconciliation, dan extrapolation) \[Ref\]. Server memutuskan item, bump, voting, dan hasil; klien memprediksi kendaraan sendiri. Dokumentasi coherence untuk game balap menekankan perlunya server authority sekaligus prediksi yang andal atas posisi pemain lain \[Ref\].
- **Tick:** sim 60 Hz, snapshot 20–30 Hz, interpolasi ±100 ms \[Rek\]. Satu target latensi: playable ≤ 150 ms RTT, degradasi anggun sampai 250 ms.
- **Lobi teman 1.0:** relay + host authority cukup (murah; rawan curang tetapi risikonya kecil di lobi privat). Server otoritatif penuh diperlukan sebelum ranked \[Rek\].
- **Backend 1.0:** layanan Steam untuk lobi, achievement, dan leaderboard Time Attack \[Asumsi\]; PlayFab atau Nakama baru saat Liga Dunia dibangun.
- **Data-driven:** stat kendaraan, item, Lensa, skin, mutator, dan parameter trek disimpan sebagai ScriptableObject atau JSON agar tuning tanpa build ulang.
- **Tool:** editor spline trek dengan penanda fork, checkpoint, item box, dan zona luncur; recorder ghost dan replay; panel tuning langsung.
- **Split-screen 3–4 pemain:** satu kamera per pemain. Dokumentasi Unity menyarankan meminimalkan jumlah kamera karena tiap kamera menambah biaya culling dan render \[Ref\]. Mitigasi: render 50% per kuadran, tanpa bayangan dan bloom, LOD agresif, batas partikel.
- **CI performa:** uji soak per build (balapan AI semalaman) dengan batas frame time; build gagal bila ada frame > 33 ms saat pergantian dimensi.
- **Telemetri (dengan persetujuan):** balapan mulai dan selesai, DNF, hasil voting, durasi tahan item, pick rate Lensa, kombinasi kendaraan, waktu per trek, putus koneksi.

## 10. Monetisasi dan harga

| Opsi | Isi | Penilaian |
| --- | --- | --- |
| **A. Premium harga rendah (disarankan)** | Harga beli sekali ±$15–20 \[Rek\]; konten season (trek, dimensi, karakter) gratis; kosmetik dan paket karakter opsional | Selaras dengan pasar indie kart-racer (Super Indie Karts $19,99 \[Ref\]); menghindari kritik “mahal untuk isinya” yang menimpa CrossWorlds ($69,99 plus DLC) \[Ref\]; konten gratis dibiayai kosmetik dan penjualan baru yang didorong update |
| B. Free-to-play + battle pass | Mata uang ganda, battle pass, event | Tidak disarankan untuk tim kecil: butuh ekonomi, live ops, anti-cheat, dan basis pemain besar |

Aturan tetap: tidak ada stat atau Lensa yang dijual, tidak ada loot box, Lumen dan Token Dimensi hanya dari progres. Tambahan: demo gratis dari Vertical Slice (1 trek, 2 karakter, lokal 2 pemain) seperti pendekatan Hyperboard Extreme \[Ref\], dan kaji regional pricing \[Asumsi\].

## 11. KPI revisi

| Metrik | v0.1 | v0.2 | Catatan |
| --- | --- | --- | --- |
| Retensi D1/D7/D30 | 40/18/8% | Bukan KPI utama | Acuan GameAnalytics (data 2025): PC median D1 ±7% dan D30 ±0,2%; mobile median ±22/±4/±0,7% dan top 10% ±40/±12/±4% \[Ref\]. Bila tetap dilacak, anggap baik bila ≥ median PC |
| Durasi sesi | ≥ 20 menit | Median ≥ 25 menit; ≥ 4 balapan per sesi; sesi lokal party ≥ 40 menit | Median PC ±18 menit per sesi dan ±32–33 menit per hari \[Ref\] |
| Balapan selesai | ≥ 90% | ≥ 92% | — |
| Ulasan Steam | — | ≥ 80% positif setelah 500 ulasan \[Rek\] | CrossWorlds berstatus Very Positive \[Ref\] |
| Refund | — | ≤ 8% \[Asumsi\] | — |
| Kualitas inti (playtest) | — | ≥ 70% penguji baru mencapai mini-turbo pertama dalam ≤ 90 detik; ≥ 90% bisa menjelaskan voting Gerbang setelah balapan ke-2; ≥ 2 dari 3 penguji memilih “main lagi” | Ukur tiap milestone |
| Performa | 60 FPS, 1% low ≥ 45 | Sama di Steam Deck (preset Sedang); split-screen 4 ≥ 30 FPS | — |
| Sesi bebas crash | ≥ 99,5% | Sama | — |
| Match online | < 45 detik | Join lobi teman ≤ 10 detik; matchmaking publik ditunda | — |
| Disconnect saat balapan | — | < 3% \[Rek\] | CrossWorlds dikritik soal error online \[Ref\] |

## 12. Jawaban atas pertanyaan terbuka v0.1

1. **Platform:** PC (Steam) dulu dengan target Steam Deck Verified. Konsol dan mobile dikaji setelah rilis.
2. **Tim dan jadwal:** pakai skenario Lite untuk 3–5 orang.
3. **Gaya visual:** Prisma Datar (bagian 6).
4. **Tema dunia:** spektrum cahaya dan prisma; 6 karakter orisinal; motif Nusantara sebagai opsi pembeda \[Asumsi\].
5. **Monetisasi:** premium harga rendah (bagian 10).
6. **Online ber-rank:** menyusul di Season 1, setelah uji soak 12 pemain dan server otoritatif.

## 13. Roadmap, gate, dan risiko

| Tahap | Durasi indikatif (tim 3–5) \[Asumsi\] | Gate lanjut atau berhenti |
| --- | --- | --- |
| Prototipe kontrol | 1–2 bulan | 3 penguji baru memahami drift; ≥ 2 dari 3 memilih main lagi |
| Warp Spike (paralel) | 2–3 minggu | 1 trek + 2 fork + 2 skin; tidak ada frame > 33 ms saat pergantian di Steam Deck. Gagal: turun ke T1 saja |
| Vertical Slice | 3 bulan | 1 trek 3 lap dengan voting, 2 pemain lokal; mulai demo publik |
| Alpha | 4–5 bulan | 6 trek, 6 karakter, 8 item, Lensa dasar, Grand Prix + Time Attack; soak test AI semalaman lulus |
| Beta | 3–4 bulan | Lobi online 8 pemain stabil di 150 ms; Arena Party 2 mode; playtest eksternal |
| Rilis 1.0 | 2–3 bulan | QA, lokalisasi ID/EN, aksesibilitas, verifikasi Steam Deck |
| Season 1+ | Tiap 8–12 minggu | Dimensi baru, trek, karakter, Liga Dunia |

Total indikatif 12–15 bulan, dibandingkan ±17 bulan untuk ±11 orang di v0.1.

**14 hari pertama:** (1) prototipe kontrol drift dengan satu kart kotak abu-abu; (2) shader Prisma Lit + satu LUT palet untuk menguji pergantian skin; (3) moodboard dan siluet 6 karakter; (4) Warp Spike: satu trek kasar dengan 2 fork dan hitung frame time di Steam Deck.

| Risiko | Dampak | Mitigasi |
| --- | --- | --- |
| Hitch saat pergantian dimensi | Tinggi | Warp Spike di awal; fork kecil di-preload; skin resident; Warp Tunnel; fallback T1 |
| Penimbunan item dan meta Lensa | Tinggi | Bagian 7.3, telemetri, patch rutin |
| Netcode lobi 8 pemain | Tinggi | Sampel terbukti; bump lunak; simulasi jaringan sejak Alpha (150 ms, 5% packet loss, jitter) |
| Scope creep | Tinggi | Tabel scope Lite; fitur baru lewat review PRD; gate per fase |
| Terlalu mirip referensi | Sedang | Kosakata baru (Lampiran A); review aset sebelum rilis; ini bukan nasihat hukum, konsultasikan penasihat hukum sebelum rilis komersial |
| Keterbacaan visual (hanya hue) | Sedang | Bagian 6.3; uji simulasi buta warna sejak Vertical Slice |
| Split-screen 4 pemain berat | Sedang | 50% resolusi, tanpa bayangan dan bloom, LOD agresif |
| Populasi online kecil | Sedang | Lobi teman + Dimension Lab; ranked ditunda |
| Gaya tidak konsisten antar-artis | Sedang | Palet terkunci di LUT, shader tunggal, kit modular |

## 14. Referensi

- CrossWorlds, ulasan TechRadar: https://www.techradar.com/gaming/sonic-racing-crossworlds-review
- CrossWorlds, ulasan Shacknews: https://www.shacknews.com/article/146000/sonic-racing-crossworlds-review-score
- CrossWorlds, ulasan PC Gamer (item, online, transisi, Steam Deck Verified): https://www.pcgamer.com/games/racing/sonic-racing-crossworlds-review/
- CrossWorlds, ulasan Wccftech (UE5 dan stutter): https://wccftech.com/review/sonic-racing-crossworlds/
- CrossWorlds, skor OpenCritic dan Steam: https://discord.com/game/sonic-racing-crossworlds-1420198108306079785
- Mario Kart World, ulasan Game Informer: https://www.gameinformer.com/review/mario-kart-world/roam-if-you-want-to
- Mario Kart World, kumpulan ulasan OpenCritic: https://opencritic.com/game/18333/-/reviews?page=7
- art of rally, wawancara GamingBolt: https://gamingbolt.com/art-of-rally-interview-art-style-development-and-more
- art of rally, Wikipedia: https://en.wikipedia.org/wiki/Art\_of\_Rally
- Super Indie Karts, Steam: https://store.steampowered.com/app/323670
- Penguin Kart Racer, Steam: https://store.steampowered.com/sub/1845961/
- Hyperboard Extreme, GamingBible: https://www.gamingbible.com/news/platform/steam/hyperboard-extreme-free-steam-game-sega-dreamcast-ps2-906061-20260928
- Unity URP, konfigurasi performa: https://docs.unity3d.com/Manual/urp/configure-for-better-performance.html
- Unity URP, GPU Resident Drawer dan performa: https://docs.unity3d.com/Manual/urp/gpu-resident-drawer-performance.html
- Photon Fusion Karts: https://assetstore.unity.com/packages/slug/213885
- Unity Multiplayer Kart: https://github.com/AboutUnityGame/Unity-Multiplayer-Kart
- coherence, panduan netcode balap: https://docs.coherence.io/1.2/learning-coherence/how-to-network-x/how-to-racing
- GameAnalytics, benchmark mobile dan PC 2026: https://www.gameanalytics.com/reports/2026-mobile-pc-gaming-benchmarks
- Palet Okabe-Ito: https://conceptviz.app/tools/colorblind-friendly-palettes
- Aturan desain ramah buta warna: https://ctan.ceremade.dauphine.fr/macros/latex/contrib/colorblind/colorblind\_doc.pdf

## Lampiran A — Kosakata baru

| v0.1 | v0.2 |
| --- | --- |
| Travel Ring (referensi) / Gerbang Dimensi | Gerbang Prisma |
| CrossWorlds (referensi) / Dimensi | Dimensi (pita spektrum) |
| Ring | Fragmen |
| Koin | Lumen |
| Modul | Lensa |
| Speed / Acceleration / Handling / Power / Boost | Lesat / Sentak / Lincah / Kokoh / Dorong |
| Glider Board | Glider Board (pasca-rilis) |
| Ring Rush | Fragmen Rush |
| Race Park (referensi) / Arena Party | Arena Party (tetap) |
| World Match (referensi) / Liga Dunia | Liga Dunia (ditunda ke Season 1) |
| Grand Prix | Grand Prix (istilah generik, tetap) |
