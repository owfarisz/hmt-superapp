# Handoff HMT Superapp

Kondisi per 13 Desember 2026. Dokumen ini untuk developer yang melanjutkan proyek ini dan belum pernah membuka kodenya.

**Intinya:** yang ada sekarang adalah prototipe lengkap yang berjalan seluruhnya di browser. Tampilan, alur, aturan bisnis, dan tesnya sudah ada. Backend, database, dan login asli belum ada sama sekali. Jangan memasukkan data anggota asli sebelum ketiganya jadi.

| | |
|---|---|
| Situs | https://hmt-superapp.vercel.app |
| Dashboard | https://hmt-superapp.vercel.app/app (pilih akun demo, tanpa kata sandi) |
| Repo | https://github.com/owfarisz/hmt-superapp (publik, branch `main`) |
| Kebutuhan produk | [docs/PRD.md](docs/PRD.md) |
| Rancangan teknis versi asli | [docs/TRD.md](docs/TRD.md) |
| Cara menjalankan singkat | [hmt-superapp/README.md](hmt-superapp/README.md) |

## Isi

1. [Mulai dalam 10 menit](#1-mulai-dalam-10-menit)
2. [Apa yang nyata dan apa yang simulasi](#2-apa-yang-nyata-dan-apa-yang-simulasi)
3. [Status tiap fitur](#3-status-tiap-fitur)
4. [Peta kode](#4-peta-kode)
5. [Cara kerja data](#5-cara-kerja-data)
6. [Peran dan izin](#6-peran-dan-izin)
7. [Aturan bisnis](#7-aturan-bisnis)
8. [Halaman dan rute](#8-halaman-dan-rute)
9. [Biometrik wajah](#9-biometrik-wajah)
10. [Google Calendar](#10-google-calendar)
11. [Organogram](#11-organogram)
12. [Tampilan dan gaya penulisan](#12-tampilan-dan-gaya-penulisan)
13. [Pengujian](#13-pengujian)
14. [Deploy](#14-deploy)
15. [Masalah yang sudah diketahui](#15-masalah-yang-sudah-diketahui)
16. [Memindahkan ke backend asli](#16-memindahkan-ke-backend-asli)
17. [Urutan kerja yang disarankan](#17-urutan-kerja-yang-disarankan)
18. [Keputusan yang masih ditunggu](#18-keputusan-yang-masih-ditunggu)
19. [Resep perubahan yang sering dilakukan](#19-resep-perubahan-yang-sering-dilakukan)
20. [Daftar istilah](#20-daftar-istilah)

## 1. Mulai dalam 10 menit

Butuh Node 22 atau lebih baru (terakhir dites dengan Node 26) dan Google Chrome untuk tes e2e.

```bash
git clone https://github.com/owfarisz/hmt-superapp.git
cd hmt-superapp/hmt-superapp      # aplikasinya ada di subfolder
npm ci
npm run dev                       # http://localhost:4321
```

| Perintah | Kegunaan |
|---|---|
| `npm run dev` | Server pengembangan |
| `npm run build` | Hasil statis di `dist/` |
| `npm test` | 65 tes unit, selesai di bawah 1 detik |
| `npm run check` | Pemeriksaan tipe |
| `npm run e2e` | 34 tes alur di Chrome, sekitar 6 menit. Jalankan `npm run build` dulu |
| `ALAMAT=https://hmt-superapp.vercel.app npm run e2e` | Tes yang sama terhadap situs yang sudah tayang |

Tidak ada file `.env` dan tidak ada kunci rahasia, karena belum ada layanan luar yang dipakai.

**Jangan simpan repo di folder yang tersinkron iCloud, OneDrive, atau Google Drive.** iCloud pernah memindahkan isi `node_modules` dan `.git` ke cloud, lalu Node berhenti merespons tanpa pesan error. Bila itu terjadi, pindahkan folder ke luar Documents dan jalankan `npm ci` lagi.

### Tur singkat supaya paham alurnya

1. Buka `/app`, pilih **Raka** di kelompok Anggota. Lihat Home, Jadwal, dan HMT.
2. Di jendela lain pada browser yang sama, masuk sebagai **Intan** (PAB), lalu buka Kelola → Dokumen dan koprik. Koprik GDK masih terkunci karena baru 70 dari 71 pembaca.
3. Sebagai Raka, baca dokumen GDK sampai akhir dan tandai sudah baca. Layar Intan berubah sendiri dan koprik bisa dimulai.
4. Masih sebagai Raka, isi presensi "Pengesahan pedoman dan tata tertib". Kamu akan diarahkan untuk mendaftarkan wajah.
5. Masuk sebagai **Galih** (staf Sekjen) untuk meninjau presensi yang meragukan.
6. Masuk sebagai **Farhan** (Super Admin) untuk melihat akun, peran, periode, dan log.

Untuk mengulang dari awal, buka halaman pilih akun lalu tekan **Reset data demo**.

## 2. Apa yang nyata dan apa yang simulasi

| Bagian | Sekarang | Versi asli |
|---|---|---|
| Login | Tombol akun demo | Akun Microsoft ITB atau Google lewat Supabase Auth |
| Data | Satu objek JSON di `localStorage` tiap browser | Postgres di Supabase, lewat FastAPI |
| Sinkron antarorang | Hanya antar-tab di browser yang sama | Semua perangkat |
| Pemeriksaan izin | Kodenya ada dan dites, tetapi berjalan di browser | Harus diulang di server |
| Pencocokan wajah | Sungguhan, dihitung di browser | Dihitung ulang di server |
| Lokasi presensi | Dipilih di kotak "Simulasi demo", ada pilihan lokasi asli | Lokasi asli, jaraknya dihitung server |
| Google Calendar | Salinan dari berkas ekspor | Lihat [bagian 10](#10-google-calendar) |
| Notifikasi | Hanya di dalam aplikasi | Ditambah Web Push bila perlu |
| PDF dokumen | Teksnya diambil di browser, berkas aslinya dibuang | Berkas disimpan di R2 |
| Susunan pengurus di landing page | Nyata, periode 2026/2027 | Sama |
| Anggota, angka, harga, berita, alumni, indikator, nomor HP | Karangan | Diisi HMT |
| Logo | Tanda sementara buatan sendiri (`Mark` di `Pit.tsx`) | Menunggu logo resmi |

## 3. Status tiap fitur

Kode F1 sampai F11 mengikuti [PRD](docs/PRD.md).

| Fitur | Sudah ada di prototipe | Yang belum |
|---|---|---|
| F1 Akun, profil, direktori | Impor anggota, biodata, pengaturan data yang boleh dilihat, direktori, unduh data sendiri, periode kepengurusan | Login asli, foto profil |
| F2 Agenda dan to-do | Gabungan jadwal himpunan, kuliah, ujian, dan pribadi; tampilan minggu dan bulan; kuliah berulang dengan libur dan pindah jam; salinan Google Calendar | Pengulangan selain mingguan, sinkron otomatis dengan Google |
| F3 Konfirmasi dan izin | Jendela buka dan tutup, izin dengan alasan, notifikasi ke atasan, pengingat wa.me, unduh rekap | Unggah bukti (sekarang berupa tautan) |
| F4 Presensi | Satu ketukan, kode di lokasi, wajah dan lokasi, antrean tinjauan, koreksi dengan alasan, hitungan kuorum | Pemeriksaan di server, pilihan lokasi lewat formulir |
| F5 Dokumen dan koprik | Unggah PDF, versi, tanda baca, komentar per baris, ambang baca, koprik, pengesahan | Tampilan PDF asli, PDF hasil pindaian |
| F6 Rapor | Kehadiran, pendapat, koreksi, keberatan, nilai diri, top 10, malam jamer | Bobot resmi dari MSDA, rentang waktu (lihat [bagian 15](#15-masalah-yang-sudah-diketahui)) |
| F7 Kanban dan desain | Papan tiap divisi, geser kartu, catatan revisi, KPI, permintaan desain otomatis menjadi kartu | Lampiran berkas |
| F8 Kabar dan RSVP | Publik atau internal, target angkatan, terbit terjadwal, kuota, komentar, unduh peserta | Gambar pada kabar |
| F9 Pencarian | Dokumen sampai isi barisnya, kabar, tutor, agenda, SOP, ahli, anggota | Pencarian di server |
| F10 Notifikasi | Kotak masuk dalam aplikasi | Web Push |
| F11 Panel admin dan log | Menu sesuai izin, kewenangan divisi, log yang bisa disaring dan diunduh | Log yang tidak bisa diubah (butuh server) |
| Modul divisi | Semua 18 divisi punya halaman dan formulir pengisian data | Isi asli dari tiap divisi |

## 4. Peta kode

```
.
├── HANDOFF.md              dokumen ini
├── docs/                   PRD dan TRD
└── hmt-superapp/           aplikasinya (Root Directory di Vercel)
    ├── src/
    │   ├── pages/          halaman publik; app.astro adalah pintu masuk dashboard
    │   ├── layouts/        Base (head, meta) dan Site (header dan footer publik)
    │   ├── site/           Organogram, Orang, dan live.tsx (isi publik dari data demo)
    │   ├── app/            dashboard React
    │   │   ├── App.tsx     semua rute
    │   │   ├── Shell.tsx   sidebar, bilah bawah HP, menu akun
    │   │   ├── me.ts       useMe(): data dan izin akun yang sedang masuk
    │   │   ├── pages/      halaman anggota
    │   │   ├── pages/admin menu Kelola
    │   │   └── ui/         komponen bersama; kit.tsx adalah dasarnya
    │   ├── lib/            logika tanpa tampilan
    │   └── styles/         warna, huruf, animasi
    ├── public/             ikon, gambar (media/), siluet pengurus, model wajah, service worker
    ├── scripts/            salin-wasm.mjs, jalan otomatis sebelum dev dan build
    ├── tests/              tes unit
    └── e2e/                tes alur dan server statis kecil
```

Berkas terpenting ada di `src/lib`. Baca dengan urutan ini:

| Berkas | Isi |
|---|---|
| [types.ts](hmt-superapp/src/lib/types.ts) | Semua bentuk data. `State` di bagian akhir adalah "database" prototipe |
| [rules.ts](hmt-superapp/src/lib/rules.ts) | Rumus murni: kuorum, jendela konfirmasi, jarak, hasil presensi, poin |
| [permissions.ts](hmt-superapp/src/lib/permissions.ts) | Peran, izin, dan siapa boleh melihat apa |
| [actions.ts](hmt-superapp/src/lib/actions.ts) | 74 fungsi, hampir semuanya pengubah data. Hampir semua aturan bisnis ada di sini |
| [selectors.ts](hmt-superapp/src/lib/selectors.ts) | Pembacaan data: agenda, tahap dokumen, rapor, pencarian |
| [store.ts](hmt-superapp/src/lib/store.ts) | Penyimpanan di `localStorage` dan fungsi `dispatch` |
| [seed.ts](hmt-superapp/src/lib/seed.ts) | Data contoh, dihitung dari tanggal hari ini |
| [time.ts](hmt-superapp/src/lib/time.ts) | Tanggal dan jam WIB |
| [wajah.ts](hmt-superapp/src/lib/wajah.ts), [wajah-mesin.ts](hmt-superapp/src/lib/wajah-mesin.ts) | Aturan dan mesin biometrik |
| [ics.ts](hmt-superapp/src/lib/ics.ts) | Pembaca ekspor Google Calendar |
| [pdf.ts](hmt-superapp/src/lib/pdf.ts) | Pengambil teks PDF per halaman dan per baris |
| [pengurus.ts](hmt-superapp/src/lib/pengurus.ts) | Struktur jabatan untuk organogram, nama masih `xx` |

Teknologi: Astro 7, React 19, React Router 8, Tailwind 4, TypeScript 6, immer, Radix (dialog dan menu), dnd-kit (Kanban), pdfjs-dist, MediaPipe, onnxruntime-web, Vitest, Playwright. Nomor versinya ada di [package.json](hmt-superapp/package.json).

Nama fungsi dan variabel memakai campuran Inggris (bagian awal) dan Indonesia (biometrik, kalender, organogram). Ikuti bahasa berkas yang sedang diubah.

## 5. Cara kerja data

```mermaid
flowchart LR
  A[Komponen React] -- "run(() => dispatch(aksi, ...))" --> B[dispatch]
  B --> C[aksi di actions.ts<br/>periksa izin, ubah data]
  C --> D[(localStorage<br/>hmt-demo)]
  D -- event storage --> E[Tab lain]
  D --> F[useStore / useMe]
  F --> A
```

- **`dispatch(aksi, ...argumen)`** mengambil data terbaru, menjalankan aksi di atas salinan immer, menyimpan, lalu memberi tahu tampilan. Pelakunya selalu akun yang sedang masuk, jadi komponen tidak bisa mengirim pelaku lain.
- **`run(fungsi, 'Pesan berhasil')`** di `kit.tsx` menampilkan pesan berhasil atau pesan gagal. Aksi yang menolak melempar `UserError`, dan pesannya ditampilkan apa adanya kepada pengguna. Error lain ditampilkan sebagai "Ada yang gagal".
- **Aksi ditolak secara default.** Setiap aksi memeriksa izinnya sendiri. Menyembunyikan tombol saja tidak cukup.

| Kunci penyimpanan | Tempat | Isi |
|---|---|---|
| `hmt-demo` | localStorage | Seluruh data, sekitar 0,5 MB saat baru |
| `hmt-demo-akun` | sessionStorage | Akun yang sedang masuk. Berbeda tiap tab, jadi dua peran bisa dibuka berdampingan |
| `hmt-popup-<id>` | localStorage | Versi pop-up yang terakhir ditutup. Pop-up yang diubah akan muncul sekali lagi |

**Bila bentuk `State` berubah, naikkan `VERSION` di `seed.ts`** (sekarang 3). Tanpa itu, browser yang menyimpan data lama akan error. Menaikkannya menghapus semua perubahan demo di browser pengguna.

Data contoh berisi 140 anggota, 18 divisi, 117 agenda, dan 4 dokumen. Acaknya memakai benih tetap, jadi nama dan susunannya selalu sama, sedangkan tanggalnya mengikuti hari pembuatan. Bila tanggalnya sudah lewat, halaman pilih akun menawarkan mulai ulang.

Semua waktu disimpan sebagai ISO UTC dan ditampilkan dalam WIB. Pakai fungsi di `time.ts`, jangan `new Date().getHours()`, karena hasilnya mengikuti zona waktu perangkat.

## 6. Peran dan izin

Satu orang bisa memegang beberapa peran. Peran terikat pada divisi atau bidang dan pada periode. Saat periode baru dimulai, semua peran lama langsung tidak berlaku.

| Peran | Yang didapat |
|---|---|
| Anggota | Semua halaman anggota, rapor sendiri |
| Magang | Seperti staf, tanpa menerbitkan kabar dan tanpa meninjau foto presensi |
| Staf | Kabar, data divisi, mengerjakan kartu, ditambah kewenangan divisinya |
| Kadiv | Seperti staf, ditambah mengatur papan dan menambah staf atau magang |
| Kabid | Konfirmasi kehadiran, kinerja staf di bidangnya |
| Ring 0, Kahim | Konfirmasi kehadiran, rekap semua divisi tanpa nilai per orang, parameter penilaian |
| Super Admin | Akun, peran, pengaturan, log, dan semua isi. **Sengaja tidak bisa** melihat nilai orang lain, nilai diri, dan foto wajah |

Kewenangan fungsi menempel pada divisi dan bisa diubah Super Admin lewat Kelola → Akun dan peran → Kewenangan divisi:

| Divisi | Kewenangan bawaan |
|---|---|
| Sekjen | Jadwal himpunan, buka presensi, tinjau foto presensi |
| PAB | Terbitkan dokumen wajib baca |
| PSDA | Terbitkan dokumen, nilai diri |
| MSDA | Nilai kinerja |
| Kesra | Jadwal akademik |

Fungsi yang perlu diketahui:

- `can(state, anggota, izin, divisi?)` adalah satu-satunya pintu izin. Kewenangan fungsi berlaku lintas divisi, kecuali `document.publish` yang hanya berlaku untuk divisinya.
- `canSeeScore`, `canSeeValues`, `canSeePhoto`, `canSeeRecap` mengatur data yang sensitif.
- `adminMenus` di `selectors.ts` menentukan menu Kelola yang muncul. Halaman admin juga menolak bila dibuka langsung lewat alamatnya.

### Akun demo untuk mencoba

| Kelompok | Nama |
|---|---|
| Anggota | Raka (24, K1), Nadia (24, K2, sudah punya wajah contoh), Sekar (25), Tania (22) |
| Sekjen | Yoga (Kadiv), Galih (Staf) |
| PAB | Intan (Kadiv), Kirana (Staf) |
| MSDA | Salma (Kadiv), Melati (Staf) |
| PSDA | Fikri (Kadiv), Yoga (Staf) |
| Kesra | Wulan (Kadiv), Intan (Staf) |
| Yudha Bumi | Dewi (Kadiv), Citra (Staf) |
| Kahim, Ring 0 | Bayu, Nadia |
| Super Admin | Farhan, Anisa |

Kabid dan Kadiv divisi lain juga tersedia di halaman pilih akun. Semua nama ini karangan.

## 7. Aturan bisnis

| Aturan | Nilai | Letak |
|---|---|---|
| Kuorum dan ambang baca | `floor(n / 2) + 1`. Untuk 140 orang hasilnya 71 | `quorum` |
| n untuk ambang baca | Jumlah anggota aktif, dikunci saat versi dokumen terbit | `locked` |
| n untuk kuorum agenda | Anggota yang menjadi sasaran agenda | `sessionStats` |
| Kelas K1 atau K2 | NIM ganjil K1, genap K2, bisa dikoreksi | `kelasFromNim` |
| Jendela konfirmasi bawaan | Dibuka Minggu sebelum agenda pukul 08.00, ditutup H-1 pukul 21.00 | `defaultWindow` |
| Koprik | Paling cepat 1 hari setelah unggah; terkunci sampai ambang baca, atau dibuka manual dengan alasan yang terlihat semua anggota | `scheduleKoprik`, `startKoprik` |
| Versi baru dokumen | Tanda baca mulai dari nol, anggota harus mencentang "Sudah paham revisi" | `publishRevision`, `markRead` |
| Pengesahan | Satu sampai tiga dokumen per agenda kuorum. "Sah" butuh kuorum | `planRatification`, `ratify` |
| Halaman dianggap tampil | Bagian bawah halaman terlihat selama 0,5 detik | `Sheet` di `pages/Dokumen.tsx` |
| Langsung hadir | Wajah cocok, jarak dalam radius 150 m, akurasi lokasi maksimal 200 m. Selain itu ditinjau petugas | `photoVerdict` |
| Masa simpan foto presensi | 30 hari, bisa diatur 1 sampai 90 | `photoDays`, `purgePhotos` |
| Poin hadir | Kuorum 10, non-kuorum 6, rapat 5 (contoh) | `settings.score` |
| Poin pendapat | 4, 3, 2 per pendapat, maksimal 3 yang dihitung (contoh) | `points` |
| Nilai diri | 6 nilai untuk angkatan termuda, lalu 8, 10, 11; skala 1 sampai 5. Nama nilainya contoh | `valuesFor` |
| Menyelesaikan kartu Kanban | Hanya Kadiv. Mengembalikan kartu wajib memakai catatan revisi | `moveCard` |
| Aspirasi bulanan | Wajib sekali sebulan. Bila tanpa nama, sistem hanya mencatat bahwa orang itu sudah mengisi | `sendAspiration` |
| Pilihan software DPKK | Terkunci setelah modul pertama dikumpulkan | `chooseTrack` |
| Tautan | Hanya `http` dan `https`. Selain itu ditolak | `safeUrl` |
| Super Admin terakhir | Tidak bisa dicabut | `revokeRole` |

Tahap dokumen dihitung dari data, tidak disimpan:

```mermaid
stateDiagram-v2
  [*] --> dibaca
  dibaca --> siap: ambang baca tercapai
  dibaca --> koprik: dibuka manual dengan alasan
  siap --> koprik: koprik dimulai
  koprik --> revisi: perlu revisi
  koprik --> menunggu: siap disahkan
  revisi --> dibaca: versi baru terbit
  menunggu --> sah: disahkan di agenda kuorum
  sah --> [*]
```

## 8. Halaman dan rute

### Publik (Astro)

| Alamat | Isi |
|---|---|
| `/` | Hero, manifesto, kabar, bidang, organogram, kajian dan majalah, alumni, merchandise, Sosmas |
| `/kabar`, `/kabar?id=` | Daftar dan isi kabar publik |
| `/alumni`, `/katalog`, `/privasi` | Cerita alumni, merchandise, kebijakan privasi |

HTML publik dibuat saat build dari data contoh, lalu `live.tsx` menggantinya dengan data di browser pengunjung. Hanya isi yang ditandai publik yang dipakai.

### Anggota (`/app/...`)

| Alamat | Isi |
|---|---|
| `/` | Presensi yang dibuka, Today Agenda, Perlu kamu isi (3 teratas, sisanya lewat tombol), Upcoming events, to-do, kabar, indikator. Pop-up dari Biro Yudha Bumi bila sedang tayang |
| `/jadwal`, `?tampil=bulan` | Jadwal mingguan atau bulanan, Google Calendar |
| `/agenda/:id`, `/presensi/:id` | Detail agenda, isi presensi |
| `/akademik`, `/akademik/tutor/:id` | Ujian, tugas, kelas, tutor, beasiswa |
| `/hmt/kabar`, `/hmt/dokumen`, `/hmt/layanan`, `/hmt/divisi` | Empat halaman HMT, satu kelompok di sidebar. `/hmt` dan alamat lama `/hmt?tab=` diarahkan ke sini |
| `/hmt/kabar/:id`, `/hmt/dokumen/:id`, `/hmt/divisi/:id`, `/hmt/apresiasi` | Isi masing-masing |
| `/rapor`, `?tab=nilai`, `peringkat` | Kinerja, nilai diri, top 10 |
| `/profil`, `?wajah=daftar` | Biodata, data wajah, unduh data |
| `/anggota`, `/cari`, `/notifikasi`, `/desain`, `/papan/:divisi` | Direktori, pencarian, kotak masuk, permintaan desain, Kanban |

Halaman HMT sengaja dibagi menurut keperluan anggota, bukan menurut divisi: **Kabar** untuk yang baru, **Dokumen** untuk yang wajib dibaca, **Layanan** untuk yang ingin diminta atau dicari, **Divisi** untuk mengetahui siapa mengurus apa. Fitur baru sebaiknya masuk ke salah satunya, bukan menambah halaman.

Sidebar punya tiga kelompok yang dipisah garis: Home, Jadwal, Akademik; lalu HMT; lalu Rapor, Direktori anggota, Permintaan desain, Papan tugas, dan Kelola. Di HP, keempat halaman HMT ada di satu tombol dan pindahnya lewat baris di atas halaman.

**Upcoming events** di Home membuka detail event, daftar orang yang ikut, dan tombol daftar. Semua anggota bisa melihat nama dan angkatan peserta, tanpa NIM atau kontak.

### Kelola (`/app/kelola/...`)

`agenda`, `kehadiran/:id`, `presensi/:id`, `dokumen`, `kinerja`, `nilai`, `konten`, `data/:jenis`, `akun`, `sistem`. Menu yang muncul mengikuti izin.

`data/:jenis` dibuat dari satu tabel skema bernama `S` di [admin/Data.tsx](hmt-superapp/src/app/pages/admin/Data.tsx), jadi 18 formulir data divisi memakai satu komponen.

## 9. Biometrik wajah

| Bagian | Yang dipakai | Lisensi |
|---|---|---|
| Titik wajah, arah kepala, kedip | MediaPipe Face Landmarker | Apache-2.0 |
| Pola wajah 128 angka | SFace int8 dari OpenCV Zoo | Apache-2.0 |
| Menjalankan SFace | onnxruntime-web | MIT |

Alternatif yang ditolak: model pretrained InsightFace (hanya untuk riset non-komersial) dan `@vladmandic/face-api` (repo sudah diarsipkan).

**Pendaftaran** ada di Profil. Persetujuannya terpisah, lalu video sekitar 10 detik: lihat lurus, toleh kiri, toleh kanan, kedip, lihat lurus. **Presensi** memakai lihat lurus, satu gerakan acak, lalu lihat lurus. Wajah yang hilang di tengah video mengulang proses dari awal, dan semua potongan video harus berisi orang yang sama.

Videonya tidak pernah direkam. Yang tersimpan hanya pola 128 angka dan satu foto kecil saat presensi untuk peninjauan petugas.

| Kemiripan kosinus | Hasil |
|---|---|
| 0,45 ke atas | Cocok |
| 0,30 sampai 0,45 | Ragu, ditinjau petugas |
| Di bawah 0,30 | Berbeda, ditinjau petugas |

Ambangnya ada di `AMBANG` dalam `wajah.ts`. Ambang bawaan OpenCV 0,363.

**Hasil uji sejauh ini**

- 26 foto tokoh publik: pasangan orang yang sama dan menghadap depan paling rendah 0,54; orang berbeda paling tinggi 0,34. Foto yang tidak menghadap depan bisa turun sampai 0,13, dan karena itu aplikasi hanya mengambil pola saat wajah lurus.
- Video buatan di situs yang tayang: orang yang sama hadir, orang lain masuk tinjauan.
- Belum dites: kamera HP sungguhan, Safari iPhone, cahaya redup, kacamata, kerudung, masker. Sampel 26 foto terlalu kecil untuk menyebut angka akurasi.

**Batasnya**

- Perhitungan ada di browser, jadi orang yang paham teknis bisa memalsukannya.
- Gerakan acak menahan foto cetak dan foto di layar, tetapi tidak menjamin menahan video deepfake.
- Pemakaian pertama mengunduh sekitar 18,6 MB, lalu tersimpan di cache browser.

Model ada di `public/biometrik/v1`. Bila modelnya diganti, buat folder `v2`, karena `v1` disimpan browser selama setahun. Pola dari model berbeda tidak bisa dibandingkan, jadi semua anggota harus daftar ulang.

Akun tanpa pola (misalnya Nadia, atau yang menekan "Pakai wajah contoh") memilih hasilnya sendiri. Ini khusus demo: hapus `face` dari `checkIn` dan tombol wajah contoh di versi asli.

## 10. Google Calendar

**Sekarang:** anggota mengekspor kalendernya dari Google lalu mengunggah berkas `.zip` atau `.ics`. Berkas dibaca di browser. Yang disalin 30 hari ke belakang sampai 180 hari ke depan. Unggahan baru mengganti salinan lama, jadi tidak ada jadwal ganda. Perubahan di Google tidak ikut otomatis.

Pembacanya mendukung zona waktu, acara seharian, pengulangan harian sampai tahunan, tanggal yang dihapus atau dipindah, dan acara batal. Belum didukung: `BYSETPOS`, beberapa `BYDAY` pada pengulangan bulanan, dan `BYMONTH`.

**Yang diinginkan:** perubahan di web ikut muncul di Google Calendar anggota. Ini butuh backend. Ada dua cara:

| | Kalender bersama HMT (disarankan untuk awal) | Tersambung ke akun tiap anggota |
|---|---|---|
| Cara kerja | Server menulis ke kalender milik HMT, anggota mengikutinya sekali | Anggota login Google, server menulis ke kalendernya |
| Isi | Sama untuk semua, bisa dipisah per divisi atau angkatan | Bisa berbeda tiap orang |
| Arah | Web ke Google | Bisa dua arah |
| Izin akun anggota | Tidak perlu | Perlu, tokennya harus disimpan terenkripsi |
| Verifikasi Google | Tidak perlu untuk data anggota | Kemungkinan perlu |

Langkah untuk kalender bersama:

1. Buat akun Google atas nama HMT, buat kalender "HMT", lalu beri akses tulis ke service account.
2. Tambah kolom `google_event_id` di tabel agenda.
3. Setelah agenda dibuat, diubah, atau dihapus, masukkan pekerjaan sinkron ke antrean. Jangan memanggil Google langsung di permintaan pengguna, supaya web tetap jalan saat Google bermasalah.
4. Tambah tombol "Ikuti kalender HMT".
5. Jangan taruh agenda internal di kalender yang bisa dibuka publik. Web tetap menjadi sumber utama.

Yang perlu diketahui soal batas Google (dicek 13 Desember 2026):

- Aplikasi berstatus Testing dibatasi 100 pengguna uji, dan izinnya kedaluwarsa setelah 7 hari ([sumber](https://support.google.com/cloud/answer/15549945?hl=en)). Jadi cara kedua tidak bisa dipakai sekitar 300 anggota sebelum aplikasinya dirilis dan, bila diminta, diverifikasi.
- Kuota Calendar API 10.000 permintaan per menit per proyek ([sumber](https://developers.google.com/workspace/calendar/api/guides/quotas)), jauh di atas kebutuhan HMT. Google sedang mengubah aturan tarifnya dan penagihannya mulai 1 April 2027 ([sumber](https://developers.google.com/workspace/guides/quota-pricing)). Cek lagi sebelum mulai.

## 11. Organogram

Ada di landing page, datanya di [pengurus.ts](hmt-superapp/src/lib/pengurus.ts), tampilannya di [Organogram.astro](hmt-superapp/src/site/Organogram.astro). Orang yang disorot keluar dari bingkainya dan garis komandonya menyala sampai Chairman. Di layar sentuh, pimpinan timbul saat digulir dan yang lain saat diketuk. Garis putus-putus berarti koordinasi.

- **Isinya sengaja contoh.** Semua nama ditulis `xx` dan fotonya siluet berhelm, karena susunan yang dipakai berasal dari kepengurusan lama. Jabatan dan garisnya dipertahankan.
- Saat data baru siap: isi `nama` di `pengurus.ts`, taruh foto tanpa latar di `public/pengurus/<id>.webp`, lalu ubah `src` di [Orang.astro](hmt-superapp/src/site/Orang.astro) dan isi lagi teks `alt`-nya.
- Minta persetujuan setiap orang sebelum nama dan fotonya tampil. NIM tidak ditampilkan.
- Nama dan foto kepengurusan lama masih ada di riwayat git repo ini, walau tidak lagi dipakai situs.

Susunan ini terpisah dari data demo. Nama divisi di dashboard memakai singkatan himpunan, sedangkan organogram memakai nama resmi berbahasa Inggris:

| Di dashboard | Di organogram |
|---|---|
| PAB | Member Development |
| PSDA | Member Resources Development |
| MSDA | Member Resources Management |
| Internal | Internal Relations |
| Kesra | Member Welfare |
| PMB | Talent & Interest |
| Kaprop | Research & Advocacy |
| DPKK | Career & Professional Education |
| DKK | Competition & Innovation |
| Intrakampus, Ekstrakampus | Intra-Campus, Extra-Campus Relations |
| Badan Usaha, Sosmas, OSD | Entrepreneurship, Social & Community, Orkes Semi-Dangdut Team |
| Yudha Bumi | Bureau of Yudha Bumi (Creative Production, Media & Marketing) |

### Landing page dan gambar

Susunannya di [index.astro](hmt-superapp/src/pages/index.astro), gayanya di [landing.css](hmt-superapp/src/styles/landing.css). Animasi gulir ditulis sendiri tanpa library: skrip mengisi variabel CSS `--p` (0 sampai 1) untuk setiap bagian, dan CSS yang menggerakkannya. Tanpa JavaScript atau saat pengguna meminta gerakan dikurangi, semua isi tetap terlihat.

| Gambar di `public/media` | Asal |
|---|---|
| `berita/*` | Foto berita asli dari itb.ac.id, dengan kredit dan tautan ke artikelnya. **Minta izin ITB dan orang di foto sebelum rilis resmi** |
| Selebihnya (hero, kristal, strata, helm, merchandise, ilustrasi kabar) | Dibuat dengan AI. Ganti foto merchandise dengan barang aslinya sebelum dijual |

Enam kabar yang mencantumkan itb.ac.id itu nyata dan diringkas dengan kalimat sendiri. Kabar lain hanya contoh. Pengurus bisa memasang gambar saat menulis kabar; gambar dikecilkan di browser sebelum disimpan.

## 12. Tampilan dan gaya penulisan

**Warna** ada di [global.css](hmt-superapp/src/styles/global.css) dan berasal dari dua palet pilihan HMT. Jangan mengubah atau menambah warna di luar daftar ini:

| Nama | Nilai | Nama | Nilai |
|---|---|---|---|
| `r50` | #FEE5D9 | `r600` | #99000D |
| `r100` | #FCBBA1 | `navy` | #0E367C |
| `r200` | #FC9272 | `brick` | #AB3434 |
| `r300` | #FB6A4A | `orange` | #F0781C |
| `r400` | #EF3B2C | `yellow` | #F7BC53 |
| `r500` | #CB181D | `sand` | #E9E1B9 |

Warna lain di berkas itu (`ink`, `mute`, `line`, `wash`, dan versi mudanya) adalah turunan untuk teks dan latar.

- Huruf: Archivo Variable, disimpan di repo lewat Fontsource. Pakai kelas `display` untuk judul besar, `head` untuk judul kecil, `num` untuk angka.
- Pakai komponen di [kit.tsx](hmt-superapp/src/app/ui/kit.tsx) dulu: `Page`, `Panel`, `Button`, `Modal`, `FormModal`, `Ask`, `Table`, `Tabs`, `Segment`, `Switch`, `Chip`, `Note`, `Empty`.
- Dirancang untuk HP dulu. Di layar lebar, Profil ada di kiri bawah; di HP ada di ujung kanan bilah bawah. Tes memastikan 28 halaman tidak melebar di layar 360 px.
- Status tidak boleh hanya dibedakan dengan warna. Target sentuh sekitar 44 px. Animasi mati bila pengguna meminta gerakan dikurangi.

**Tulisan** memakai bahasa Indonesia sehari-hari dengan istilah Inggris yang memang lebih lazim: deadline, upload, download, link, file, event, top 10, login, dan status Kanban (Unassigned, Assigned, On progress, Review, Done). Jangan memaksakan padanan yang jarang dipakai seperti "tenggat" atau "lini masa". Tulisannya menyapa "kamu", dan langsung ke intinya. Pesan error menyebut apa yang salah dan apa yang harus dilakukan. Contoh: "Gulir semua halaman sampai akhir dulu."

## 13. Pengujian

Hasil terakhir, 14 Desember 2026: 65 dari 65 tes unit dan 34 dari 34 tes e2e lolos, pemeriksaan tipe tanpa error.

| Berkas | Yang diperiksa |
|---|---|
| `tests/rules.test.ts` | Kuorum, WIB, jendela konfirmasi, pengulangan, jarak, tautan aman |
| `tests/actions.test.ts` | Hak akses, presensi, dokumen sampai pengesahan, rapor, Kanban, RSVP, aspirasi anonim |
| `tests/ics.test.ts` | Zona waktu, pengulangan, pengecualian, zip dari Google |
| `tests/wajah.test.ts` | Urutan gerakan, foto diam ditolak, dua orang ditolak, ambang |
| `tests/seed.test.ts` | Data contoh konsisten |
| `e2e/alur.spec.ts` | Alur penuh di laptop dan HP, semua menu tiap pengurus, semua formulir data divisi |

- Tes e2e gagal bila ada error di konsol browser.
- Tes e2e mencari nama dari data contoh (Raka, Intan, Yoga, dan lainnya). Bila `seed.ts` diubah, tesnya mungkin ikut diubah.
- Chrome memakai kamera palsu yang tidak berisi wajah, jadi e2e hanya memastikan aplikasi menjawab "Wajah belum terlihat". Pencocokan wajah sungguhan perlu dites manual.
- Perilaku di `tests/actions.test.ts` sebaiknya menjadi daftar tes backend.

## 14. Deploy

Proyek Vercel `hmt-superapp` memakai framework Astro dan Root Directory `hmt-superapp`.

**Deploy otomatis belum aktif.** Aplikasi Vercel belum terpasang di akun GitHub pemilik repo. Pasang dari https://github.com/apps/vercel untuk repo ini saja, lalu buka Vercel → proyek `hmt-superapp` → Settings → Git dan hubungkan `owfarisz/hmt-superapp`. Setelah itu, setiap push ke `main` akan langsung tayang, jadi kerjakan perubahan di branch dan gabungkan lewat pull request.

Sampai itu selesai, pemilik akses Vercel men-deploy dari **akar repo**, bukan dari folder aplikasi, karena Root Directory sudah diatur:

```bash
npx vercel link      # sekali saja, pilih proyek hmt-superapp
npx vercel deploy --prod
```

Bila versi baru bermasalah, kembalikan versi sebelumnya dari menu Deployments di Vercel.

- `prebuild` menyalin mesin WASM dari `node_modules` ke `public/biometrik/wasm`. Folder itu tidak masuk git.
- [vercel.json](hmt-superapp/vercel.json) mengarahkan semua `/app/*` ke satu halaman dan mengatur header keamanan serta cache. Bila rute ini diubah, samakan juga di `astro.config.mjs` dan `e2e/serve.mjs`.
- Service worker menyimpan berkas dashboard supaya tetap terbuka saat sinyal hilang. Bila cara cache diubah, naikkan `hmt-v1` di `public/sw.js`.
- **Situs sengaja tidak muncul di Google.** Saat rilis resmi, hapus `noindex` di dua tempat: `Base.astro` dan header `X-Robots-Tag` di `vercel.json`.
- `.gitignore` di akar repo memakai daftar izin. Berkas baru di akar tidak masuk git sampai ditambahkan ke sana.

Commit memakai format semantik, misalnya `feat(schedule): add month view`, dalam bahasa Inggris.

## 15. Masalah yang sudah diketahui

### Keamanan, karena belum ada server

- Semua data dan pemeriksaan izin ada di browser. Siapa pun bisa membaca dan mengubahnya lewat DevTools.
- Seluruh data, termasuk nilai semua orang, ikut tersimpan di browser setiap pengguna. Tampilan hanya menyembunyikannya.

### Bug

Delapan bug yang sebelumnya tercatat di sini sudah diperbaiki pada 14 Desember 2026. Yang perlu diketahui dari perbaikannya:

- Agenda yang dipakai pengesahan tidak bisa dihapus sampai jadwal pengesahannya dibatalkan di Kelola → Dokumen dan koprik.
- Rapor dan rekap sekarang benar-benar menghitung delapan minggu terakhir (`eightWeeks`).
- Kabar terjadwal memberi tahu anggota lewat `releasePosts`, yang jalan selama ada dashboard yang terbuka. Di versi asli ini menjadi pekerjaan terjadwal di server.
- Lokasi presensi dikelola di Kelola → Sistem dan dipilih di formulir agenda. Koordinat contohnya perkiraan, jadi periksa dulu sebelum dipakai.

### Batas prototipe

- `localStorage` umumnya hanya sekitar 5 MB. Banyak foto presensi atau PDF panjang bisa memenuhinya, dan aplikasi akan meminta reset.
- PDF maksimal 15 MB dan 60 halaman. PDF hasil pindaian ditolak karena tidak punya teks.
- Pengulangan agenda hanya mingguan dan hanya untuk jadwal kuliah.
- `npm audit` melaporkan 4 kerentanan tingkat sedang dari `css-what`, yang dibawa Astro lewat svgo. **Jangan jalankan `npm audit fix --force`**, karena perintah itu menurunkan Astro ke versi 5. Tunggu pembaruan dari Astro.

### Yang belum pernah dites

Kamera dan lokasi di HP sungguhan, Safari iPhone, pembaca layar, dan beban banyak pengguna.

## 16. Memindahkan ke backend asli

Rancangan lengkapnya di [TRD](docs/TRD.md): Astro, React, FastAPI, Supabase (Postgres dan login), Cloudflare R2, satu VPS. Bagian ini menjelaskan jarak dari kode sekarang ke sana.

**Mengganti `store.ts` saja tidak cukup.** Ada tiga hal yang ikut berubah:

1. **`dispatch` sekarang langsung selesai.** Semua halaman memakai hasilnya saat itu juga, termasuk `run()` dan `FormModal` yang menutup dialog bila berhasil. Pemanggilan API butuh waktu, jadi keduanya perlu versi async dengan tanda sedang memuat dan pencegah klik ganda.
2. **Selector menghitung dari data semua orang.** Jumlah pembaca, kuorum, peringkat, rekap, dan pencarian harus dihitung di server. Browser hanya boleh menerima hasilnya.
3. **`useMe()` memberi seluruh `State` ke setiap halaman.** Server harus mengirim hanya data yang boleh dilihat akun itu.

### Cara pindah yang disarankan

1. Buat tabel dan migrasi dari `types.ts` dan model data di TRD.
2. Tulis ulang `rules.ts` dan `permissions.ts` ke Python beserta tesnya.
3. Buat login dan `GET /me`, termasuk daftar izin, lalu ganti `Login.tsx`.
4. Pindahkan satu fitur penuh sebagai contoh. Agenda dan to-do paling cocok karena datanya sederhana.
5. Buat versi async dari `run` dan `FormModal` di `kit.tsx`, lalu pindahkan fitur lain satu per satu.
6. Hapus `seed.ts`, `demoAccounts`, dan semua kotak "Simulasi demo" dari versi produksi. Simpan prototipe ini di branch atau alamat terpisah untuk demo.

### Dari aksi ke API

| Kelompok aksi | Isi | Izin |
|---|---|---|
| Jadwal pribadi | `savePersonal`, `deletePersonal`, `importGcal`, `clearGcal`, `saveTodo`, `toggleTodo`, `deleteTodo` | Pemilik |
| Agenda | `saveEvent`, `deleteEvent`, `setException`, `clearException` | `event.manage` atau `academic.manage` |
| Konfirmasi | `confirm`; `reviewLeave` | Anggota; Sekjen atau atasan anggota itu |
| Presensi | `checkIn`; `openSession`, `closeSession`; `setAttendance`; `viewPhoto` | Anggota; `attendance.open`; `attendance.open` atau `review`; pemilik atau `attendance.review` |
| Data wajah | `giveConsent`, `enrollFace`, `withdrawFace`, `purgePhotos` | Pemilik; `purgePhotos` menjadi pekerjaan terjadwal |
| Dokumen | `markSeen`, `markRead`, `addComment`, `deleteComment`, `resolveComment` | Anggota |
| Dokumen, pengurus | `publishDoc`, `publishRevision`, `scheduleKoprik`, `startKoprik`, `finishKoprik`, `planRatification`, `cancelRatification`, `ratify` | `document.publish`; tiga terakhir juga `event.manage` |
| Rapor | `object`; `addOpinion`, `adjustScore`, `answerObjection`; `saveValues`; `saveScoreSettings` | Anggota; `score.manage`; `values.manage`; `score.manage` atau pimpinan |
| Kanban dan desain | `saveCard`, `deleteCard`; `moveCard`; `requestDesign` | `kanban.manage`; Kadiv atau penanggung jawab; anggota |
| Pop-up Home | `savePopup` | `module.manage` di Yudha Bumi |
| Kabar | `savePost`, `deletePost`; `releasePosts` (pekerjaan terjadwal); `toggleRsvp`, `addPostComment`, `deletePostComment` | `post.publish`; anggota |
| Data divisi | `saveItem`, `deleteItem`, `setIndicator`, `addDonation`, `reviewModule`, `answerAspiration` | `module.manage` di divisi pemiliknya |
| Anggota | `chooseTrack`, `submitModule`, `sendAspiration`, `sendWish`, `saveProfile`, `readNotif` | Anggota |
| Admin | `importMembers`, `setMemberStatus`, `setKelas`, `grantRole`, `addInterns`, `revokeRole`, `setDenied`, `setCapability`, `startPeriod`, `saveSettings` | `member.manage`, `role.manage`, `staff.manage`, `settings.manage` |

Alamat API yang diusulkan ada di TRD.

### Yang wajib diperiksa server

- Waktu buka dan tutup memakai jam server, bukan jam HP.
- Satu presensi, konfirmasi, RSVP, dan tanda baca per orang dijaga constraint unik di database.
- Kuota RSVP diperiksa di dalam transaksi.
- Wajah dan jarak dihitung ulang. Jangan menerima hasil jadi dari browser.
- Log hanya bisa ditambah. Aspirasi tanpa nama tidak meninggalkan identitas di tabel, log, maupun log server.

## 17. Urutan kerja yang disarankan

**Segera, tanpa backend**

- [ ] Hubungkan Vercel ke GitHub
- [ ] Coba pendaftaran wajah dan presensi di beberapa HP Android dan iPhone
- [ ] Minta HMT: logo, nama dan foto pengurus baru beserta persetujuannya, izin memakai foto berita
- [ ] Tunjukkan prototipe ke HMT dan kumpulkan jawaban [bagian 18](#18-keputusan-yang-masih-ditunggu)

**Minggu pertama backend.** Dua hal ini bisa mengubah rancangan, jadi uji paling awal:

- [ ] Login dengan akun Microsoft ITB. Bila tenant kampus menolak, pakai Google dengan email terdaftar
- [ ] Kecepatan pencocokan wajah di VPS pilihan, targetnya di bawah 2 detik per foto

**Setelah itu, per gelombang di PRD**

1. Fondasi: login, anggota, peran, agenda, kabar, RSVP, log, backup harian
2. Alur berhimpun: konfirmasi, izin, presensi satu ketukan, dokumen, koprik, pengesahan, kalender bersama HMT
3. Presensi wajah dan rapor, setelah ambang dikalibrasi minimal dengan 30 anggota dan penilaian dampak disetujui
4. Kanban, desain, dan modul khusus divisi

Perkiraan di PRD sekitar 25 minggu-orang. Karena itu target realistis awal Maret 2027 adalah gelombang 1 dan 2.

**Sebelum data asli masuk**

- [ ] Semua izin diperiksa di server dan dites untuk setiap peran
- [ ] Kebijakan privasi disetujui HMT
- [ ] Penilaian dampak untuk data wajah dan penskoran
- [ ] Backup pernah dicoba dipulihkan
- [ ] Akun VPS, Supabase, Cloudflare, domain, dan GitHub atas nama HMT, dipegang minimal dua orang
- [ ] Fitur demo dihapus, `noindex` dicabut

## 18. Keputusan yang masih ditunggu

Daftar lengkap dan usulan jawabannya ada di [PRD, bagian Keputusan terbuka](docs/PRD.md#keputusan-terbuka). Yang paling menghambat:

| Pertanyaan | Dampaknya |
|---|---|
| Berapa jumlah resmi anggota wajib? | Semua ambang kuorum dan baca |
| Akun ITB atau email biasa untuk login? | Rancangan login |
| Apakah alur koprik dan pengesahan gabungan sah menurut AD/ART? | Fitur dokumen |
| Apa parameter dan bobot resmi MSDA dan PSDA? | Rapor. Angka sekarang contoh |
| Siapa Super Admin dan siapa cadangannya? | Serah terima |

Pertanyaan baru yang muncul saat membuat prototipe:

| Pertanyaan | Kondisi sekarang |
|---|---|
| Apakah izin yang diterima mengurangi persentase hadir? | Ya. Agenda itu tetap dihitung, labelnya saja yang menjadi "Izin" |
| Apakah semua pengurus baru setuju nama dan fotonya tampil di internet? | Belum ditanyakan; sekarang siluet |
| Di mana saja titik lokasi presensi dan berapa radiusnya? | Dua titik contoh, bisa diubah di Kelola → Sistem |
| Kalender Google bersama: satu untuk semua, atau per divisi? | Belum diputuskan |

## 19. Resep perubahan yang sering dilakukan

| Ingin | Lakukan |
|---|---|
| Menambah halaman anggota | Buat komponen di `app/pages`, daftarkan di `App.tsx`, tambah menu di `Shell.tsx` bila perlu, masukkan ke tes 360 px |
| Menambah aksi | Tulis fungsi di `actions.ts` dengan `(s, a, ...)`, periksa izin di baris pertama, catat `log` bila menyangkut pengurus, tambah tes penolakan |
| Menambah jenis data divisi | Tambah tipe dan isi `State` di `types.ts`, `ModuleKey` dan `MODULE_DIVISION` di `actions.ts`, skema di `admin/Data.tsx`, data di `seed.ts`, lalu naikkan `VERSION` |
| Menambah izin | Tambah di `Perm` dan `PERM_LABEL`. Bila menempel pada divisi, tambah ke `CAPABILITIES` |
| Menambah divisi | Tambah di `DIV` dalam `seed.ts`, buat tampilan khusus di `SPECIAL` dalam `Divisi.tsx` bila perlu, naikkan `VERSION` |
| Mengganti pengurus | Ikuti [bagian 11](#11-organogram). Tes e2e mengharapkan 28 orang |
| Mengubah teks persetujuan wajah | Ubah di `FaceEnroll.tsx` dan naikkan versi di `giveConsent`. Anggota lama perlu menyetujui ulang; mekanismenya belum ada |

Sebelum push: `npm test && npm run check && npm run build && npm run e2e`.

Bila memakai asisten AI, minta ia membaca dokumen ini, `types.ts`, dan `actions.ts` sebelum mengubah kode.

## 20. Daftar istilah

| Istilah | Arti |
|---|---|
| Koprik | Forum membahas dokumen lewat Zoom, tidak butuh kuorum |
| Pengesahan | Penetapan dokumen di agenda yang butuh kuorum |
| GDK | Grand Design Kaderisasi, dokumen utama dari PAB |
| Malam jamer | Evaluasi performa anggota tiap semester |
| Ring 0 | Pimpinan inti di sekitar Kahim |
| Kahim, Kabid, Kadiv | Ketua himpunan, kepala bidang, kepala divisi |
| PAB, PSDA, MSDA | Pembinaan anggota baru, pengembangan anggota, manajemen anggota |
| Nilai diri | Penilaian bulanan PSDA, hanya dilihat pemiliknya dan PSDA |
| HBA | Harga batubara acuan |
| Mineria | Majalah tahunan himpunan |
| Pola wajah | 128 angka hasil perhitungan dari wajah, dipakai untuk mencocokkan |
