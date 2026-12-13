# TRD HMT Superapp (Web)

13 Desember 2026

## Keputusan teknis

Landing page memakai Astro, dashboard memakai React, backend memakai FastAPI, database memakai Supabase, dan file disimpan di Cloudflare R2. Satu VPS menjalankan semuanya kecuali database dan file. Kebutuhan produknya ada di [PRD HMT Superapp](PRD.md); kode F1-F11 di bawah merujuk ke sana.

| Bagian | Pilihan | Alasan |
| --- | --- | --- |
| Landing page | Astro, dirender di server dengan cache pendek | Ringan untuk pengunjung; konten publik baru langsung tampil tanpa build ulang |
| Dashboard | React + TypeScript + Vite, sebagai PWA | Banyak interaksi: Kanban, komentar dokumen, kamera |
| Backend | FastAPI (Python), SQLAlchemy, Alembic | Satu bahasa dengan pemrosesan wajah; dokumentasi API dibuat otomatis |
| Database | Supabase Postgres, region Singapura | Tidak perlu mengurus server database; belum ada region Indonesia |
| Login | Supabase Auth dengan akun Microsoft atau Google | Tidak menyimpan kata sandi; pendaftaran bisa dibatasi ke daftar anggota |
| File | Cloudflare R2, bucket privat | 10 GB gratis, tanpa biaya unduh, ada penghapusan otomatis berdasarkan umur file |
| Wajah | MediaPipe Face Landmarker di browser (gerakan), YuNet (deteksi) dan SFace (pencocokan) di server lewat ONNX Runtime | Lisensi Apache 2.0 dan MIT, bisa berjalan di CPU |
| Server | Satu VPS, Docker Compose, Caddy | Pemrosesan wajah dan FastAPI perlu server yang selalu hidup |

**VPS praktis wajib.** Landing page dan dashboard bisa ditaruh di hosting statis, tetapi presensi foto masuk V1 dan butuh proses Python yang terus berjalan.

### Konsekuensi yang perlu diterima

- Ada dua bahasa dan tiga aplikasi. Tipe data TypeScript dibuat otomatis dari skema OpenAPI milik FastAPI agar keduanya tidak berbeda.
- Supabase Free dibatasi 500 MB database, dijeda setelah 1 minggu tidak aktif, dan tidak mencantumkan backup otomatis. Backup harian dibuat sendiri sejak hari pertama. Paket Pro mulai $25 per bulan.
- Data anggota berada di Singapura, sehingga syarat transfer data di Pasal 56 UU PDP berlaku.
- Supabase hanya dipakai sebagai Postgres dan Auth. React tidak membaca tabel secara langsung; semua data lewat FastAPI agar aturan akses ada di satu tempat.

### Alternatif yang tidak dipilih

| Alternatif | Alasan |
| --- | --- |
| Next.js untuk semua bagian | Lebih sedikit aplikasi, tetapi layanan wajah tetap butuh Python |
| Supabase dipasang sendiri di VPS | Minimum 4 GB RAM dan 2 core hanya untuk Supabase, disarankan 8 GB dan 4 core |
| Postgres biasa di VPS | Tetap menjadi jalan keluar bila batas Supabase mengganggu, karena skemanya Postgres standar |
| Model wajah bawaan InsightFace | Model pretrained-nya hanya untuk riset non-komersial |

## Arsitektur

```mermaid
flowchart TB
  U[HP atau laptop anggota]
  subgraph VPS[Satu VPS, Docker Compose]
    C[Caddy] --> L[Astro<br/>landing page]
    C --> R[React<br/>berkas statis dashboard]
    C --> F[FastAPI]
    W[Worker wajah<br/>YuNet + SFace]
  end
  subgraph SB[Supabase, Singapura]
    AU[Auth]
    DB[(Postgres)]
  end
  R2[(Cloudflare R2<br/>file privat)]
  U --> C
  U -- login --> AU
  U -- unggah lewat URL sementara --> R2
  F --> DB
  W -- ambil antrean, tulis hasil --> DB
  W -- baca foto --> R2
```

Semua permintaan data melewati FastAPI. Dua jalur tidak melewati VPS: login ke Supabase Auth dan unggah file ke R2, sehingga foto berukuran besar tidak membebani server. Worker wajah mengambil antrean dari Postgres, membaca foto dari R2, lalu menulis hasilnya lewat koneksi database.

### Alamat dan rute

Nama domain belum ditentukan; `hmt.example` hanya contoh.

| Alamat | Dilayani oleh |
| --- | --- |
| `hmt.example` | Astro, landing page |
| `app.hmt.example` | Berkas statis React dari Caddy |
| `app.hmt.example/api` | FastAPI; satu origin dengan dashboard sehingga tidak perlu CORS |

### Alur login

1. Super Admin mengimpor daftar anggota ke tabel `members`.
2. Anggota masuk lewat Microsoft atau Google. Login Microsoft bisa dibatasi ke satu tenant.
3. Hook "Before User Created" di Supabase menolak email yang tidak ada di `members`. Hook ini tersedia di paket Free.
4. React mengirim token ke FastAPI. FastAPI memeriksa tanda tangannya dengan kunci publik (JWKS) Supabase, memakai kunci asimetris ES256.
5. FastAPI membaca status anggota dan perannya dari database pada setiap permintaan, sehingga pencabutan peran langsung berlaku.

Akun Microsoft ITB perlu diuji lebih dulu: tenant kampus bisa saja mewajibkan persetujuan admin untuk aplikasi pihak ketiga. Cadangannya login Google dengan email yang didaftarkan.

## Model data

Skema awal Postgres, dikelompokkan per domain. Semua tabel punya `id` (uuid), `created_at`, dan `updated_at`. Waktu disimpan sebagai `timestamptz` dan ditampilkan dalam WIB.

| Domain | Tabel | Kolom dan aturan penting |
| --- | --- | --- |
| Anggota | `members` | nim (unik), email (unik), nama, angkatan, kelas, status, auth\_user\_id |
|  | `member_profiles` | alamat, tanggal\_lahir, kontak, foto\_key, visibility (jsonb per kolom, default tertutup) |
| Peran | `periods`, `divisions` | periode kepengurusan; divisi dan bidang induknya |
|  | `roles`, `permissions`, `role_permissions` | permission berupa teks, misalnya `document.publish` |
|  | `role_assignments` | member, role, division, period, granted\_by, revoked\_at |
| Agenda | `events` | source (himpunan, kuliah, ujian, tugas), division, mulai, selesai, lokasi, tipe (kuorum, non-kuorum, rapat divisi), rrule |
|  | `event_targets` | event, angkatan, kelas; kosong berarti semua anggota |
|  | `personal_items` | jadwal pribadi dan to-do; hanya pemiliknya |
| Kehadiran | `confirmations` | event + member (unik), jawaban, diisi\_pada |
|  | `leave_requests` | alasan, bukti, status, ditinjau\_oleh |
|  | `attendance_sessions` | event, buka, tutup, wajib\_foto, latitude, longitude, radius\_m |
|  | `attendance_records` | session + member (unik), status (pending, hadir, ditinjau, ditolak), metode, skor\_wajah, jarak\_m, foto\_key |
| Wajah | `consents` | member, tujuan, versi\_teks, diberikan\_pada, ditarik\_pada |
|  | `face_templates` | member (unik), embedding terenkripsi, versi\_model |
|  | `face_jobs` | record, status, percobaan, dikunci\_pada |
| Dokumen | `documents`, `document_versions` | versi, file\_key, jumlah\_halaman, ringkasan\_perubahan, n\_wajib, ambang |
|  | `read_receipts` | version + member (unik), halaman\_terlihat, selesai\_pada, paham\_revisi\_pada |
|  | `comments` | version, halaman, posisi, teks\_kutipan, isi, induk, status |
|  | `koprik_sessions` | version, iterasi, jadwal, link\_zoom, hasil |
|  | `ratifications`, `ratification_items` | event kuorum, daftar versi dokumen, jumlah\_hadir, hasil |
| Rapor | `score_events` | member, event, jenis (hadir, pendapat), nilai, sumber |
|  | `score_adjustments` | nilai lama, nilai baru, alasan, pelaku |
|  | `personal_values` | nilai diri PSDA per member dan bulan |
|  | `score_settings` | bobot, batas minimum, tampilkan\_batas |
| Kanban | `boards`, `cards`, `card_events` | status, penanggung jawab, tenggat, jumlah\_revisi; riwayat perpindahan |
|  | `design_requests` | isi design brief, pemesan, card |
| Konten | `posts` | divisi, jenis, judul, isi, tautan, publik, terbit\_pada, target; dipakai semua pengumuman |
|  | `post_comments`, `rsvps`, `pinned_links` | rsvps: post + member (unik), kuota dicek dalam transaksi |
| Modul khusus | `courses`, `tutorials` | pusat tutorial per mata kuliah |
|  | `experts`, `alumni_profiles`, `awards` | persetujuan tampil wajib terisi |
|  | `catalog_items`, `inventory_items`, `donation_campaigns`, `donation_entries` | dana dan stok dicatat manual |
|  | `learning_tracks`, `modules`, `module_progress` | kurikulum software DPKK |
|  | `aspirations`, `finance_reports`, `market_indicators` | aspirasi Senator, laporan Bendahara, indikator Kaprop |
| Sistem | `notifications`, `push_subscriptions`, `settings` | pengaturan yang bisa diubah dari panel |
|  | `audit_logs` | pelaku, aksi, objek, sebelum, sesudah; hanya bisa ditambah |

### Aturan bisnis di backend

- **Ambang baca dan kuorum:** `floor(n / 2) + 1`. Untuk n = 395 hasilnya 198, untuk n = 300 hasilnya 151. Nilai n dikunci saat versi dokumen terbit agar ambang tidak bergeser di tengah jalan.
- **Status baca:** terikat ke versi, jadi versi baru otomatis mulai dari nol.
- **Keunikan:** presensi, konfirmasi, RSVP, dan tanda baca dijaga constraint unik di database, bukan hanya di tampilan.
- **Rapor:** dihitung dari `score_events`, tidak pernah ditulis langsung. Koreksi selalu lewat `score_adjustments`.
- **Waktu:** buka dan tutup dinilai dengan jam server.
- **Penghapusan:** konten memakai soft delete. Data wajah dihapus permanen; log hanya mencatat bahwa penghapusan terjadi.

## Dokumen baca penuh

- Pengurus mengunggah PDF. Dokumen dari Word atau Google Docs diekspor ke PDF lebih dulu.
- PDF ditampilkan dengan PDF.js di dalam dashboard, satu halaman di bawah yang lain. Tautan Drive tidak bisa dipakai karena browser tidak bisa melihat gulirannya.
- Dashboard mencatat tiap halaman yang tampil di layar. Tombol "Sudah baca" aktif setelah semua halaman tercatat, dan FastAPI memeriksa jumlah halaman sebelum menerima tanda baca.
- Komentar dilekatkan pada versi, halaman, posisi, dan kutipan teks yang disorot. PDF hasil pindaian tidak punya teks, jadi komentarnya hanya bisa per halaman.
- Komentar pada versi lama tidak dipindahkan otomatis. Versi lama tetap bisa dibuka berdampingan.

Cara ini membuktikan dokumen digulir, bukan dipahami. Minimum waktu baca tersedia di `settings` dan mati secara default.

## Presensi foto

Server mencocokkan wajah dengan template milik anggota yang sedang login (satu lawan satu), bukan mencari wajah di seluruh database. Keputusan akhir untuk kasus ragu ada di petugas.

### Pendaftaran wajah

1. Anggota membaca penjelasan dan menyetujui; teks, versi, dan waktunya disimpan di `consents`.
2. Di halaman Profil, anggota merekam video sekitar 10 detik: lihat lurus, toleh kiri, toleh kanan, kedip, lihat lurus. MediaPipe Face Landmarker di browser memeriksa gerakannya dan memilih beberapa bingkai yang jelas.
3. Worker memastikan semua bingkai berisi satu wajah yang sama, menghitung embedding rata-rata, mengenkripsinya, lalu menghapus bingkai pendaftaran. Video utuhnya tidak pernah diunggah.

### Saat presensi

1. Anggota menekan tombol presensi. FastAPI memeriksa waktu sesi dan memberi URL unggah yang berlaku beberapa menit.
2. Dashboard meminta satu gerakan acak (toleh atau kedip), mengambil potret dari video itu, mengecilkannya, lalu mengunggahnya ke R2.
3. Dashboard mengirim koordinat beserta tingkat akurasinya. FastAPI membuat record `pending` dan satu `face_jobs`.
4. Worker mengambil antrean, memeriksa wajah dan jarak, lalu menetapkan status.
5. Anggota melihat hasilnya di layar tanpa perlu memuat ulang.

| Hasil wajah | Lokasi | Status |
| --- | --- | --- |
| Cocok | Dalam radius | Hadir |
| Cocok | Di luar radius atau akurasi buruk | Ditinjau petugas |
| Ragu, atau wajah tidak terdeteksi | Apa pun | Foto ulang, lalu ditinjau petugas |
| Jelas tidak cocok | Apa pun | Ditinjau petugas |
| Tanpa persetujuan atau kamera rusak | Tidak diperiksa | Dicatat manual oleh petugas |

### Kapasitas

Targetnya 300 foto dalam 10 menit, atau satu foto tiap 2 detik. Satu worker cukup bila satu foto selesai di bawah 2 detik; angka ini harus diukur di VPS yang dipilih. Antrean memakai tabel Postgres dengan `FOR UPDATE SKIP LOCKED`, jadi tidak perlu Redis. Bila worker mati, presensi tetap diterima dan diproses setelah hidup lagi.

### Batas kemampuan

- Lokasi dari browser bisa dipalsukan, dan sinyal GPS di dalam gedung sering meleset. Radius awal 150 meter, disesuaikan setelah uji lapangan.
- Gerakan acak menahan foto cetak dan foto di layar. Video rekayasa masih mungkin lolos, jadi tetap ada kode singkat yang ditampilkan di lokasi dan pengecekan acak oleh petugas.
- Ambang kecocokan ditentukan dari uji dengan minimal 30 anggota sebelum hasilnya dipakai untuk rapor. Ukur salah tolak dan salah terima.

### Perlindungan data wajah

- Embedding dienkripsi di aplikasi; kuncinya hanya ada di VPS, sehingga Supabase hanya menyimpan data terenkripsi.
- Foto presensi dihapus otomatis oleh aturan lifecycle R2, usulan 30 hari.
- Membuka foto memerlukan izin khusus, memakai URL sementara, dan selalu tercatat.
- Penarikan persetujuan menghapus template dan foto saat itu juga. UU PDP memberi batas 3 x 24 jam.
- Data wajah tidak dikirim ke layanan AI pihak ketiga.

## API

Semua rute berada di bawah `/api/v1` dan butuh token, kecuali `/public`. Daftar ini memuat rute utama; dokumentasi lengkap dibuat otomatis oleh FastAPI.

| Fitur | Rute utama | Izin |
| --- | --- | --- |
| Landing | `GET /public/posts`, `/public/catalog`, `/public/alumni` | Tanpa login |
| F1 | `GET/PATCH /me`, `GET /members`, `POST /members/import` | Anggota; impor oleh Super Admin |
| F1 | `POST /role-assignments`, `DELETE /role-assignments/{id}` | Super Admin; Kadiv untuk divisinya |
| F2 | `GET /agenda?from=&to=`, `POST /events`, `CRUD /personal-items` | Event oleh Sekjen dan Kesra |
| F3 | `PUT /events/{id}/confirmation`, `POST /events/{id}/leave`, `GET /events/{id}/pending` | Anggota; daftar oleh pengurus |
| F4 | `POST /attendance-sessions`, `POST /attendance-sessions/{id}/check-in`, `PATCH /attendance-records/{id}` | Buka dan koreksi oleh petugas |
| F4 | `POST /me/face-enrollment`, `DELETE /me/face-enrollment` | Pemilik data |
| F5 | `POST /documents/{id}/versions`, `POST /versions/{id}/read`, `GET/POST /versions/{id}/comments` | Unggah oleh divisi berwenang |
| F5 | `POST /versions/{id}/koprik`, `POST /ratifications` | Divisi pemilik dokumen |
| F6 | `GET /me/report`, `GET /reports`, `POST /score-adjustments` | Laporan orang lain sesuai peran |
| F7 | `GET /boards/{id}`, `PATCH /cards/{id}`, `POST /design-requests` | Anggota divisi; form untuk semua anggota |
| F8 | `CRUD /posts`, `PUT /posts/{id}/rsvp` | Staf divisi; RSVP oleh anggota |
| F9 | `GET /search?q=` | Hasil disaring menurut akses |
| F10 | `GET /notifications`, `POST /push-subscriptions` | Pemilik |
| F11 | `GET /audit-logs`, `GET/PATCH /settings` | Super Admin |
| File | `POST /files/upload-url`, `GET /files/{id}/url` | Sesuai objek yang dilampiri |

Pencarian memakai full-text search Postgres. Notifikasi dan status presensi diambil berkala (polling) pada V1; koneksi realtime tidak diperlukan untuk skala ini.

## Keamanan

| Area | Aturan |
| --- | --- |
| Hak akses | Satu fungsi `require(permission, division)` di FastAPI dipakai semua rute; ditolak secara default |
| Supabase | Row Level Security menyala di semua tabel tanpa kebijakan untuk klien, sehingga kunci publik tidak bisa membaca data |
| Kunci | Service key Supabase, kunci R2, dan kunci enkripsi hanya di VPS, tidak pernah di React atau repositori |
| Sesi | Token dikirim lewat header; Content Security Policy ketat untuk menekan risiko pencurian token lewat XSS |
| Unggahan | Tipe dan ukuran dikunci saat membuat URL, lalu diperiksa lagi setelah unggah; metadata lokasi foto dihapus |
| Batas laju | Login, pembuatan URL unggah, check-in, pencarian, dan form aspirasi |
| VPS | Hanya port 80 dan 443 terbuka; SSH dengan kunci; pembaruan keamanan otomatis |
| Super Admin | Verifikasi dua langkah di akun Microsoft atau Google |
| Anonimitas aspirasi | Bila anonim dipilih, identitas tidak disimpan sama sekali, termasuk di log |

### Kewajiban UU PDP yang menjadi pekerjaan teknis

| Pasal | Pekerjaan |
| --- | --- |
| 20-24 | Layar persetujuan terpisah, dengan bukti dan versi teks tersimpan |
| 30, 32 | Halaman "Data saya" untuk melihat, memperbaiki, dan mengunduh data; dilayani dalam 3 x 24 jam |
| 31 | Log semua pemrosesan data wajah |
| 34 | Dokumen penilaian dampak sebelum gelombang 3, mencakup wajah dan penskoran |
| 40, 43 | Tarik persetujuan dan hapus data wajah dari satu tombol |
| 46 | Runbook insiden: pemberitahuan tertulis dalam 3 x 24 jam kepada anggota dan lembaga PDP |
| 56 | Catat lokasi data di kebijakan privasi dan mintakan persetujuan transfer ke luar negeri |

### Backup dan pemantauan

- `pg_dump` harian dari VPS ke bucket R2 terpisah, dienkripsi. Simpan 7 harian, 4 mingguan, dan 6 bulanan.
- Data wajah yang sudah dihapus masih ada di backup lama sampai backup itu kedaluwarsa. Jelaskan ini di kebijakan privasi, atau kecualikan tabel wajah dari backup bulanan.
- Uji pemulihan dilakukan sebelum rilis dan sekali tiap semester.
- Pemantauan: uptime tiap menit, panjang antrean wajah, sisa disk, ukuran database terhadap 500 MB, dan error aplikasi.
- Pantau status proyek Supabase saat libur panjang, karena paket Free dijeda setelah 1 minggu tidak aktif.

## Infrastruktur dan biaya

Biaya awal diperkirakan Rp160-200 ribu per bulan ditambah domain, selama Supabase dan R2 masih di batas gratis.

| Komponen | Awal | Bila batas terlewati |
| --- | --- | --- |
| VPS, perkiraan 2 vCPU dan 4 GB RAM | Rp160-200 ribu per bulan, patokan meeting | Hingga Rp300-400 ribu per bulan |
| Supabase | $0 | Pro mulai $25 per bulan |
| Cloudflare R2 | $0 sampai 10 GB | $0,015 per GB-bulan; $0,0185 untuk langganan baru mulai 1 Januari 2027 |
| Domain | Belum dicek | Dibayar tahunan |

Meeting hanya menyebut kisaran harga, jadi spesifikasi VPS di atas harus dicocokkan dengan penawaran penyedia.

**Penyimpanan foto tetap kecil bila ada masa simpan.** Dengan 395 anggota, 4 sesi per bulan, dan 1 MB per foto, tambahannya sekitar 1,6 GB per bulan. Dengan hapus otomatis 30 hari, totalnya berhenti di sekitar 1,6 GB. Tanpa penghapusan, 10 GB habis dalam sekitar 6 bulan. Jumlah 4 sesi adalah asumsi.

### Pembagian penyimpanan

| Disimpan di R2 | Cukup tautan Drive, YouTube, atau Form |
| --- | --- |
| Dokumen wajib baca, kajian, foto presensi, laporan keuangan, gambar katalog dan profil yang sudah dikecilkan | EduLink, bahan ajar, rekaman tutor, modul DPKK, tugas DPKK, bukti izin berukuran besar |

### Lingkungan dan rilis

- Satu repositori berisi `landing/`, `dashboard/`, `api/`, `worker/`, dan `infra/`.
- Tiga lingkungan: lokal, staging, dan produksi. Staging memakai proyek Supabase kedua; paket Free mengizinkan 2 proyek aktif. Data asli anggota tidak dipakai di staging.
- GitHub Actions menjalankan lint, tes, dan build pada setiap pull request. Rilis ke produksi dilakukan dengan persetujuan manual.
- Migrasi database hanya lewat Alembic, bukan lewat dashboard Supabase.
- FastAPI tersambung lewat pooler Supabase mode session (port 5432). Koneksi langsung di paket Free hanya IPv6, dan mode transaction tidak mendukung prepared statement.
- Rilis yang gagal dikembalikan ke image Docker sebelumnya. Migrasi dibuat kompatibel dengan satu versi ke belakang.

## Rencana pengerjaan

Urutannya mengikuti gelombang di PRD, dengan total sekitar 25 minggu-orang.

| Gelombang | Pekerjaan teknis | Selesai bila |
| --- | --- | --- |
| 1. Fondasi | Repo, CI, VPS, Supabase, login, peran, log, agenda, pengumuman, RSVP, landing | Pengurus bisa mengisi jadwal dan anggota melihatnya di staging |
| 2. Alur berhimpun | Konfirmasi, izin, presensi satu tombol, PDF, komentar, koprik, notifikasi, backup | Satu siklus unggah sampai pengesahan berhasil disimulasikan |
| 3. Presensi foto dan rapor | Persetujuan, worker, tinjauan petugas, rapor, leaderboard | Ambang dikalibrasi dan penilaian dampak disetujui HMT |
| 4. Kanban dan modul khusus | Kanban, permintaan desain, pencarian, modul divisi | Tiap divisi mencoba dan menyetujui modulnya |
| Peluncuran | Uji beban, uji pemulihan, impor anggota, pelatihan | Daftar serah terima lengkap |

Dua hal diuji di minggu pertama karena bisa mengubah rancangan: login dengan akun Microsoft ITB, dan kecepatan worker wajah di VPS yang dipilih.

## Pengujian

| Jenis | Cakupan |
| --- | --- |
| Unit (pytest) | Ambang kuorum, aturan waktu, perhitungan rapor, jarak lokasi |
| Hak akses | Setiap rute diuji untuk setiap peran, termasuk yang harus ditolak |
| End-to-end (Playwright) | Login, konfirmasi, baca sampai akhir, revisi, presensi, RSVP, Kanban |
| Beban | 400 pengguna membuka Home dan 300 check-in dalam 10 menit |
| Wajah | Cahaya redup, kacamata, kerudung, masker, wajah orang lain, foto dari layar |
| Perangkat | Chrome Android dan Safari iPhone, termasuk izin kamera dan lokasi |
| Pemulihan | Memulihkan backup ke proyek kosong |
| Uji pengguna | 10-20 anggota dan satu pengurus per divisi sebelum rilis |

## Serah terima

- [ ] Akun GitHub, VPS, Supabase, Cloudflare, dan domain atas nama email organisasi HMT
- [ ] Dua orang memegang akses pemulihan setiap akun
- [ ] Panduan Super Admin, Kadiv, dan tiap peran fungsi
- [ ] Panduan teknis: deploy, backup, pemulihan, rotasi kunci, insiden data
- [ ] Prosedur pergantian periode: tutup peran lama, buka periode baru, ganti semua kunci
- [ ] Kebijakan privasi dan penilaian dampak yang disetujui HMT
- [ ] Kesepakatan masa garansi dan biaya pemeliharaan setelah rilis

## Risiko teknis

| Risiko | Tanda awal | Penanganan |
| --- | --- | --- |
| Tenant Microsoft ITB menolak aplikasi | Uji login minggu pertama gagal | Login Google dengan email terdaftar |
| Worker wajah terlalu lambat | Lebih dari 2 detik per foto | Kecilkan foto, tambah worker, atau naikkan VPS |
| Supabase dijeda atau penuh | Database di atas 400 MB, atau libur panjang | Naik ke Pro atau pindah ke Postgres di VPS |
| VPS menjadi satu titik gagal | Uptime turun | Semua konfigurasi di repositori; pindah VPS ditargetkan di bawah 1 hari |
| Safari iPhone membatasi kamera atau lokasi | Uji perangkat gagal | Presensi manual oleh petugas |
| Komentar PDF sulit dipakai di HP | Uji pengguna gelombang 2 | Sediakan komentar per halaman |
| Hanya satu orang paham Python atau React | Review kode tersendat | Dua developer saling meninjau dan mendokumentasikan |

## Pertanyaan teknis terbuka

- Penyedia VPS, spesifikasi, dan lokasinya.
- Nama domain, dan apakah bisa memakai subdomain ITB.
- Pembagian kerja antara dua developer dan jam kerja per minggu.
- Siapa yang membayar bila perlu Supabase Pro.
- Siapa yang menjadi petugas data pribadi di HMT untuk permintaan akses dan hapus.

Keputusan produk yang masih terbuka ada di PRD.

## Sumber

Dibuka pada 13 Desember 2026. Harga dan batas bisa berubah.

- Supabase: [harga](https://supabase.com/pricing), [backup](https://supabase.com/docs/guides/platform/backups), [koneksi Postgres](https://supabase.com/docs/guides/database/connecting-to-postgres), [login Microsoft](https://supabase.com/docs/guides/auth/social-login/auth-azure), [hook pendaftaran](https://supabase.com/docs/guides/auth/auth-hooks/before-user-created-hook), [kunci JWT](https://supabase.com/docs/guides/auth/signing-keys), [region](https://supabase.com/docs/guides/platform/regions), [pasang sendiri](https://supabase.com/docs/guides/self-hosting/docker)
- Cloudflare R2: [harga](https://developers.cloudflare.com/r2/pricing/), [hapus otomatis](https://developers.cloudflare.com/r2/buckets/object-lifecycles/), [URL bertanda tangan](https://developers.cloudflare.com/r2/api/s3/presigned-urls/)
- Model wajah: [YuNet](https://github.com/opencv/opencv_zoo/tree/main/models/face_detection_yunet), [SFace](https://github.com/opencv/opencv_zoo/tree/main/models/face_recognition_sface), [InsightFace](https://github.com/deepinsight/insightface)
- [Web Push di iPhone](https://webkit.org/blog/13878/web-push-for-web-apps-on-ios-and-ipados/), artikel tahun 2023
- [UU 27/2022 tentang Pelindungan Data Pribadi](https://peraturan.bpk.go.id/Details/229798/uu-no-27-tahun-2022), salinan resmi

Spesifikasi VPS, durasi kerja, radius, dan masa simpan adalah usulan awal yang belum diuji.
