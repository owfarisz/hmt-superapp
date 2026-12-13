# HMT Superapp, prototipe

Web himpunan untuk HMT-ITB: halaman publik dan dashboard anggota. Cakupannya mengikuti [PRD](../docs/PRD.md) dan [TRD](../docs/TRD.md).

**Baru melanjutkan proyek ini? Mulai dari [HANDOFF.md](../HANDOFF.md).**

## Menjalankan

Butuh Node 22 atau lebih baru.

```bash
npm install
npm run dev      # http://localhost:4321
npm run build    # hasil di dist/
npm test         # aturan bisnis dan izin
npm run check    # tipe
npm run e2e      # alur di Chrome, setelah npm run build
```

Menguji situs yang sudah tayang: `ALAMAT=https://alamat-situs npm run e2e`.

## Susunan

| Folder | Isi |
|---|---|
| `src/pages`, `src/layouts`, `src/site` | Halaman publik (Astro, dengan bagian React yang membaca data demo) |
| `src/app` | Dashboard React di `/app` |
| `src/app/pages/admin` | Menu Kelola |
| `src/lib/rules.ts` | Rumus: kuorum, ambang baca, jendela konfirmasi, skor |
| `src/lib/permissions.ts` | Peran dan izin |
| `src/lib/actions.ts` | Semua perubahan data. Tiap aksi memeriksa izin sendiri |
| `src/lib/wajah.ts`, `wajah-mesin.ts` | Aturan dan mesin biometrik wajah |
| `src/lib/ics.ts` | Pembaca ekspor Google Calendar (.zip atau .ics) |
| `src/lib/pengurus.ts`, `public/pengurus` | Struktur organogram; nama masih `xx` dan fotonya siluet |
| `src/lib/seed.ts` | Data contoh, dihitung dari tanggal hari ini |
| `src/lib/store.ts` | Penyimpanan |

## Yang disimulasikan

- Login: tombol akun demo, tanpa kata sandi.
- Data: tersimpan di `localStorage` browser masing-masing. Dua tab di browser yang sama saling sinkron. Dua perangkat tidak.
- Lokasi presensi: bisa dipilih di kotak "Simulasi demo".
- Google Calendar: disalin dari berkas ekspor, bukan sambungan langsung.
- Notifikasi: hanya di dalam aplikasi. Belum ada web push atau email.
- Selain susunan pengurus, nama orang, angka, harga, nomor HP, dan tautan luar: karangan.

Karena pemeriksaan izin berjalan di browser, prototipe ini belum aman untuk data asli.

## Biometrik wajah

Pendaftaran ada di Profil: video sekitar 10 detik dengan urutan lihat lurus, toleh kiri, toleh kanan, kedip, lihat lurus. Presensi memakai video lebih pendek dengan satu gerakan acak. Videonya tidak direkam.

| Bagian | Yang dipakai | Lisensi |
|---|---|---|
| Titik wajah, arah kepala, kedip | [MediaPipe Face Landmarker](https://github.com/google-ai-edge/mediapipe) | Apache-2.0 |
| Pola wajah 128 angka | [SFace, OpenCV Zoo](https://github.com/opencv/opencv_zoo/tree/main/models/face_recognition_sface) (int8) | Apache-2.0 |
| Menjalankan SFace di browser | [onnxruntime-web](https://github.com/microsoft/onnxruntime) | MIT |

Keputusan memakai kemiripan kosinus: 0,45 ke atas cocok, 0,30 sampai 0,45 ditinjau petugas, di bawahnya dianggap berbeda dan juga ditinjau. Ambang bawaan OpenCV 0,363. Pada uji kecil dengan 26 foto tokoh publik, pasangan orang yang sama dan menghadap depan paling rendah 0,54, sedangkan orang berbeda paling tinggi 0,34. Uji ini terlalu kecil untuk dipakai sebagai angka akurasi. Kalibrasi ulang dengan anggota HMT sebelum dipakai sungguhan.

Batasnya: perhitungan masih di browser, jadi orang yang paham teknis bisa memalsukan hasilnya. Gerakan acak menahan foto cetak dan foto di layar, tetapi tidak menjamin menahan video deepfake. Di versi asli, pencocokan dihitung ulang di server.

## Menyambung ke FastAPI

Mengganti `src/lib/store.ts` saja tidak cukup, karena izin, hitungan, dan penyaringan data juga harus pindah ke server. Langkahnya ada di [HANDOFF, bagian 16](../HANDOFF.md#16-memindahkan-ke-backend-asli).
