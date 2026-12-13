# HMT Superapp, prototipe

Web himpunan untuk HMT-ITB: halaman publik dan dashboard anggota. Cakupannya mengikuti [PRD](../docs/PRD.md) dan [TRD](../docs/TRD.md).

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
| `src/lib/seed.ts` | Data contoh, dihitung dari tanggal hari ini |
| `src/lib/store.ts` | Penyimpanan |

## Yang disimulasikan

- Login: tombol akun demo, tanpa kata sandi.
- Data: tersimpan di `localStorage` browser masing-masing. Dua tab di browser yang sama saling sinkron. Dua perangkat tidak.
- Pencocokan wajah: hasilnya dipilih sendiri di kotak "Simulasi demo". Pola wajah tidak dihitung.
- Notifikasi: hanya di dalam aplikasi. Belum ada web push atau email.
- Nama orang, angka, harga, nomor HP, dan tautan luar: karangan.

Karena pemeriksaan izin berjalan di browser, prototipe ini belum aman untuk data asli.

## Menyambung ke FastAPI

1. Ganti `dispatch` dan `getState` di `src/lib/store.ts` menjadi pemanggilan API.
2. Pindahkan `rules.ts`, `permissions.ts`, dan `actions.ts` ke server. Tes di `tests/` bisa dipakai sebagai daftar perilaku yang harus sama.
3. Ganti `src/app/pages/Login.tsx` dengan login asli.
