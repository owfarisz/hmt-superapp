# PRD HMT Superapp (Web)

13 Desember 2026

## Ringkasan dan tujuan

HMT Superapp adalah website satu pintu untuk anggota HMT-ITB: agenda harian, dokumen wajib baca, presensi, rapor, dan informasi semua divisi. WhatsApp tetap dipakai untuk mengobrol, sedangkan informasi resmi ada di web.

Bentuknya landing page publik dan dashboard internal setelah login, dalam satu domain, dengan hak akses berbasis peran. Patokannya hmif.dev dan app.hmif.dev. Pengembangan dimulai Desember 2026 dan target mulai dipakai sekitar Maret 2027.

Sumber dokumen ini: brief tertulis HMT, meeting dengan calon Kahim, dan catatan tangan dari meeting itu. Bila brief dan meeting berbeda, hasil meeting yang dipakai.

**Masalah yang diselesaikan**

- Jadwal kuliah, jadwal himpunan, jadwal pribadi, dan bahan tutorial tersebar di SIX, WhatsApp, dan Google Calendar.
- Dokumen baru dibagikan saat koprik dimulai. Forum bisa dihadiri sekitar 260 orang selama sekitar 5 jam, padahal yang fokus sekitar 20 orang.
- Anggota tidak tahu kondisi kehadiran dan performanya sampai malam jamer.
- Pengawasan tugas tiap divisi belum seragam.

**Tujuan**

- Navigasi harian: semua jadwal hari itu terlihat dalam satu halaman.
- Ruang berhimpun digital: dokumen, koprik, presensi, dan izin dikelola di satu tempat.
- Transparansi: anggota melihat capaian dirinya secara berkala.
- Informasi dan apresiasi: isu tambang, kajian, lomba, beasiswa, dan penghargaan mudah ditemukan.

**Metrik sukses (usulan, perlu disepakati)**

| Metrik | Target usulan |
| --- | --- |
| Anggota yang login minimal sekali seminggu | ≥ 70% |
| Konfirmasi kehadiran masuk sebelum ditutup | ≥ 80% |
| Dokumen mencapai ambang baca sebelum jadwal koprik | ≥ 80% dokumen |
| Data kehadiran masuk ke rapor | Paling lambat H+1 |
| Divisi yang memperbarui kontennya tiap bulan | Semua divisi |

**Jumlah anggota perlu dipastikan.** Meeting menyebut sekitar 300 pengguna, tetapi juga menyebut ½n+1 sekitar 200 orang dan angka 395 orang. Untuk n = 300 ambangnya 151; untuk n = 395 ambangnya 198. Sistem menghitung ambang dari daftar anggota wajib, jadi daftar ini harus resmi sebelum koprik pertama.

## Peran dan hak akses

Peran diberikan dan diubah lewat panel admin, tanpa menyentuh kode atau database. Satu orang bisa memegang beberapa peran, dan setiap peran terikat pada divisi serta periode kepengurusan.

| Peran | Siapa | Kewenangan utama |
| --- | --- | --- |
| Guest | Siapa pun tanpa login | Melihat landing page dan konten yang ditandai publik |
| Anggota | Semua anggota terdaftar | Agenda, to-do, konfirmasi dan izin, baca dan komentar, presensi, RSVP, rapor sendiri |
| Staf dan magang | Ditambahkan Kadiv lewat daftar NIM | Mengisi konten divisinya sesuai batas dari Kadiv |
| Kadiv | Kepala divisi | Mengelola konten, staf, dan Kanban divisinya; menerima notifikasi izin |
| Kabid | Kepala bidang | Melihat kinerja staf di bidangnya; menerima notifikasi izin. Kabid Pengembangan diusulkan menjadi supervisor dokumen di web |
| Ring 0 dan Kahim | Pimpinan himpunan | Melihat rekap semua divisi; menerima notifikasi izin |
| Super Admin | Satu PIC dari Biro Yudha Bumi, bukan Kadiv | Membuat akun, mengatur peran dan batasnya, melihat log, menunjuk penerus saat pergantian kepengurusan |

Peran fungsi menempel pada divisi: Sekjen (jadwal berhimpun dan rekap presensi), MSDA (nilai kinerja), PSDA (nilai diri), PAB (dokumen kaderisasi), Kesra (akademik), Bendahara (laporan keuangan).

PIC Super Admin perlu rajin, terorganisir, dan paham cara memakai web. Tidak perlu bisa coding.

**Struktur unit menurut organogram**

Penempatan di bawah mengikuti organogram kepengurusan 2026/2027.

| Unit di organogram | Divisi di bawahnya |
| --- | --- |
| Chairman HMT-ITB (Kahim) | - |
| General Secretariat | Sekjen, Bendahara |
| Senator | - |
| Bureau of Yudha Bumi | Media, Kreatif |
| Department of Organizational Development | PAB, PSDA, MSDA |
| Department of Internal Affairs | Internal, Kesra, PMB |
| Department of Professional Development | Kaprop, DPKK, DKK |
| Department of External Affairs | Intrakampus, Ekstrakampus |
| Entrepreneurship Team | Badan Usaha |
| Social Community Team | Sosmas |
| Orkes Semi-Dangdut Team | OSD |

**Matriks akses**

| Kemampuan | Guest | Anggota | Staf | Kadiv | Kabid, Ring 0, Kahim | Super Admin |
| --- | --- | --- | --- | --- | --- | --- |
| Konten publik | Ya | Ya | Ya | Ya | Ya | Ya |
| Agenda, dokumen, pengumuman internal | Tidak | Ya | Ya | Ya | Ya | Ya |
| Mengisi konten divisi | Tidak | Tidak | Divisinya | Divisinya | Tidak | Ya |
| Membuka sesi presensi | Tidak | Tidak | Jika diberi izin | Jika diberi izin | Tidak | Ya |
| Melihat kinerja orang lain | Tidak | Tidak | Hanya MSDA | Belum diputuskan | Kabid: stafnya. Ring 0 dan Kahim: rekap | Tidak |
| Membuka foto presensi | Tidak | Miliknya | Hanya petugas presensi | Tidak | Tidak | Tidak |
| Menambah staf ke peran | Tidak | Tidak | Tidak | Divisinya | Tidak | Ya |
| Membuat akun, mengubah peran, melihat log | Tidak | Tidak | Tidak | Tidak | Tidak | Ya |

Meeting sempat mengarah ke Kadiv yang bisa mengakses semua fitur, dengan arahan agar tidak mengganggu divisi lain. Usulan di sini: Kadiv melihat semua divisi, tetapi hanya mengubah divisinya. Super Admin sengaja tidak otomatis melihat nilai dan foto wajah.

## Struktur halaman

Navigasi anggota tetap ringkas seperti di brief, ditambah panel admin sesuai peran.

| Halaman | Isi |
| --- | --- |
| Landing (publik) | Profil HMT dan pengurus, berita kegiatan, kajian Kaprop, profil alumni, kegiatan Sosmas, katalog merchandise, majalah, tombol login |
| Home | Today Agenda, to-do, banner presensi dan konfirmasi, dokumen yang belum dibaca, upcoming events, kabar HMT, indikator tambang, pop-up pengumuman dari Biro Yudha Bumi |
| Jadwal | Tampilan mingguan dan bulanan dari ketiga sumber jadwal, ditambah salinan Google Calendar |
| Akademik | EduLink dan CP bantuan kesejahteraan disematkan di atas; jadwal, ujian terdekat, tugas, tutor, beasiswa |
| HMT | Pengumuman, dokumen baca penuh, koprik, kajian, apresiasi, halaman tiap divisi |
| Profil | Data diri, pengaturan opt-in, rapor, nilai diri, persetujuan data wajah |
| Panel admin | Jadwal, konten, dokumen, presensi, Kanban, akun, dan log sesuai peran |

Warna utama merah HMT dengan tampilan bersih dan modern. Prototipe dari HMT menjadi acuan tata letak; sketsa beranda dari HMT masih ditunggu.

## Fitur inti

### F1. Akun, profil, dan direktori anggota

- Super Admin mengimpor daftar anggota (nama, NIM, angkatan, email). Email di luar daftar tidak bisa masuk.
- Anggota melengkapi biodata dan memilih data yang boleh dilihat anggota lain. NIM, tanggal lahir, alamat, dan kontak tertutup secara default.
- Pencarian anggota berdasarkan nama dan angkatan, seperti name finder dan angkatan finder milik HMIF. Hasilnya hanya memuat data yang dibuka pemiliknya.
- Pergantian kepengurusan dilakukan per periode: peran lama berakhir, riwayat tetap ada.

**Diterima bila:** Kadiv bisa menambahkan daftar NIM sebagai magang tanpa bantuan developer; peran yang dicabut langsung kehilangan akses; anggota lain tidak melihat data yang belum dibuka.

### F2. Today Agenda, jadwal, dan to-do

- Menggabungkan jadwal himpunan (Sekjen), kuliah (Kesra), dan pribadi (anggota), urut jam, dengan label warna per sumber.
- Kesra menugaskan jadwal dan tugas ke satu angkatan atau kelas K1/K2. Kelas bisa diisi otomatis dari NIM ganjil/genap dan dikoreksi manual. Mata kuliah pilihan boleh ditugaskan ke seluruh angkatan.
- Anggota menambah, mengubah, dan menghapus jadwal pribadi serta to-do dengan tenggat.
- Anggota bisa menyalin jadwal dari Google Calendar dengan mengunggah berkas ekspornya. Unggahan berikutnya mengganti salinan lama, jadi tidak ada jadwal ganda.
- Jadwal berulang cukup diinput sekali per semester, dengan pengecualian untuk libur atau pindah jam.

**Diterima bila:** anggota K1 tidak melihat jadwal K2; perubahan oleh Kesra muncul di Home tanpa input ulang oleh anggota.

### F3. Konfirmasi kehadiran dan izin

- Konfirmasi dibuka sebelum agenda. Contoh untuk agenda Jumat: dibuka Minggu, ditutup Rabu atau Kamis.
- Anggota yang tidak hadir wajib mengisi izin di tempat yang sama, dengan alasan dan bukti.
- Izin memberi notifikasi ke Kadiv, Kabid, ring 0, dan Kahim.
- Pengurus melihat daftar yang belum mengisi dan bisa membuka chat wa.me berisi pesan siap kirim, satu klik per orang.

**Diterima bila:** setelah ditutup, anggota tidak bisa mengubah jawaban; rekap hadir, izin, dan belum mengisi bisa diunduh.

### F4. Presensi agenda

- Petugas membuka dan menutup sesi presensi. Anggota menekan satu tombol dan waktunya tercatat.
- Untuk agenda yang ditandai wajib foto, tombol itu membuka kamera. Server memeriksa kecocokan wajah dan koordinat. Petugas bisa menambahkan kode singkat yang ditampilkan di lokasi untuk menekan titip absen.
- Anggota mendaftarkan wajah sekali di halaman Profil lewat video singkat dengan gerakan yang diminta, setelah menyetujui penggunaan datanya. Yang tidak setuju presensi lewat petugas, tanpa sanksi.
- Hasil yang meragukan masuk antrean tinjauan petugas, bukan langsung dianggap tidak hadir.
- Foto disimpan selama masa simpan untuk peninjauan ulang, lalu dihapus otomatis.
- Rekap kehadiran dan status kuorum tampil langsung dan bisa diunduh.

**Diterima bila:** satu anggota hanya punya satu presensi per sesi; presensi di luar waktu ditolak; petugas bisa mengoreksi dengan alasan yang tercatat; penarikan persetujuan menghapus data wajah.

### F5. Dokumen baca penuh, koprik, dan pengesahan

Koprik adalah forum pembahasan dokumen lewat Zoom dan tidak butuh kuorum. Pengesahan butuh kuorum ½n+1. Koprik baru dimulai setelah ½n+1 anggota menandai sudah baca.

```mermaid
flowchart LR
  A[Unggah PDF<br/>paling lambat H-1] --> B[Anggota membaca<br/>dan berkomentar]
  B --> C{Sudah baca<br/>mencapai n/2 + 1?}
  C -- belum --> B
  C -- ya --> D[Koprik lewat Zoom<br/>tanpa kuorum]
  D -- masih ada perdebatan --> E[Revisi jadi versi baru<br/>status baca direset]
  E --> B
  D -- selesai dibahas --> F[Pengesahan 2-3 dokumen<br/>wajib kuorum n/2 + 1]
```

- PAB, PSDA, dan divisi berwenang mengunggah PDF paling lambat H-1 sebelum koprik. Contoh utamanya dokumen GDK dari PAB.
- Dokumen wajib baca harus diunggah ke web, bukan tautan Drive. Pelacakan gulir dan komentar per baris tidak bisa dilakukan pada tautan Drive.
- Tombol "Sudah baca" aktif setelah dokumen digulir sampai akhir. Penghitung pembaca terlihat semua anggota.
- Komentar per baris bersifat opsional, terlihat semua anggota, dan menjadi bahan koprik.
- Revisi menjadi versi baru dengan ringkasan perubahan. Status baca direset dan anggota menandai "Sudah paham revisi".
- Koprik diulang sampai tidak ada perdebatan. Pengesahan 2-3 dokumen digabung dalam satu agenda kuorum.
- Contoh ritme: unggah Minggu, baca Senin-Selasa, koprik dokumen A, B, dan C pada Rabu-Jumat, pengesahan Sabtu atau minggu berikutnya.

**Diterima bila:** koprik tidak bisa dibuka sebelum ambang tercapai, kecuali dibuka manual dengan alasan; versi lama dan komentarnya tetap bisa dilihat; pengesahan mencatat dokumen, versi, jumlah hadir, dan hasilnya.

### F6. Rapor, nilai diri, dan leaderboard

Ada dua penilaian terpisah, dengan pemilik dan aturan buka yang berbeda.

|  | Kinerja berhimpun (MSDA) | Nilai diri (PSDA) |
| --- | --- | --- |
| Yang dinilai | Kehadiran dan berpendapat, masing-masing pada agenda kuorum, agenda non-kuorum, dan rapat divisi | Penanaman nilai profil alumni ideal, akumulatif: 6 nilai untuk angkatan termuda, lalu 8, 10 (angkatan 23), dan 11 (angkatan 22) |
| Pembaruan | Paling lambat H+1 setelah agenda | Sebulan sekali |
| Yang bisa melihat | Pemiliknya, MSDA, dan Kabid untuk stafnya | Arah saat ini: hanya pemiliknya dan PSDA |

- Kehadiran diambil otomatis dari F4. Pendapat dicatat petugas MSDA saat agenda.
- Leaderboard mingguan menampilkan peringkat teratas. Lima terbawah hanya muncul di rekap MSDA untuk malam jamer, evaluasi performa tiap semester.
- Selama parameter belum boleh dibuka, anggota hanya melihat capaiannya, misalnya persentase hadir dan jumlah berpendapat, tanpa batas minimum.
- Anggota bisa mengajukan keberatan atas data yang salah.

**Diterima bila:** anggota tidak bisa membuka nilai orang lain lewat cara apa pun; setiap koreksi menyimpan nilai lama, pelaku, dan alasan; batas minimum bisa disembunyikan atau ditampilkan lewat satu pengaturan.

### F7. Kanban tugas dan permintaan desain

- Status kartu: Unassigned, Assigned, Ongoing, Review, Done. Kadiv bisa mengembalikan kartu dari Review ke Ongoing dengan catatan revisi.
- Kartu memuat penanggung jawab, tenggat, lampiran tautan, dan riwayat.
- KPI divisi dihitung dari kartu: jumlah selesai, ketepatan waktu, dan jumlah revisi.
- Form permintaan desain mengikuti design brief dan SOP yang ada, lalu otomatis menjadi kartu di papan desain. Pemesan bisa melacak progresnya.

**Diterima bila:** pemesan desain melihat status tanpa perlu bertanya; Kadiv melihat beban dan keterlambatan tiap staf.

### F8. Pengumuman dan RSVP

Semua divisi memakai mesin pengumuman yang sama, jadi modul divisi tidak dibuat satu per satu dari nol.

- Pengumuman punya divisi, kategori, lampiran tautan, jadwal terbit, target angkatan, dan pilihan publik atau internal.
- RSVP mengambil nama dan NIM dari profil, dengan kuota, tenggat, dan daftar peserta yang bisa diunduh.
- Anggota bisa berkomentar di kabar kegiatan.

**Diterima bila:** staf divisi bisa menerbitkan pengumuman dengan RSVP dalam beberapa menit tanpa Google Form.

### F9. Pencarian

Satu kotak pencarian untuk dokumen, materi tutor, pengumuman, kajian, dan anggota. Hasilnya mengikuti hak akses pencari.

### F10. Notifikasi

- Notifikasi dalam aplikasi untuk konfirmasi, izin, dokumen baru, revisi, koprik siap, kartu Kanban, dan pengumuman.
- Web Push bersifat opsional. Di iPhone perlu iOS 16.4 ke atas, web ditambahkan ke Home Screen, dan izin dari pengguna.
- Tidak ada pengiriman WhatsApp otomatis; pengingat tetap lewat tombol wa.me.

### F11. Panel admin dan log

- Setiap peran hanya melihat menu yang boleh dikelolanya.
- Log mencatat pelaku, waktu, dan perubahan untuk peran, nilai, presensi, dokumen, dan pembukaan foto presensi.

## Modul per divisi

Sebagian besar kebutuhan divisi terpenuhi oleh pengumuman, RSVP, tautan tersemat, dan kartu profil. Kolom "Khusus" memuat bagian yang perlu dibuat tersendiri. Nama unit mengikuti organogram HMT; tanda \[?\] berarti istilahnya masih perlu dipastikan.

| Divisi | Kebutuhan | Khusus |
| --- | --- | --- |
| Sekjen | Jadwal berhimpun, rekap presensi | F2, F4 |
| Bendahara | Laporan keuangan bulanan, terbuka untuk semua anggota | Arsip laporan per bulan |
| PAB | Dokumen kaderisasi (GDK) wajib baca, koprik, pengesahan | F5 |
| PSDA | Dokumen penanaman nilai untuk dikritisi; nilai diri bulanan | F5, F6 |
| MSDA | Kehadiran dan pendapat, rekap malam jamer, data untuk penghargaan | F4, F6 |
| Internal | Best staff bulanan (data MSDA dan masukan Kadiv), "orang paling HMT" bulanan, penghargaan keseimbangan akademik dan HMT (Arunara Sarana atau Nawasena \[?\]; masukan tiga teratas dari ketua angkatan), juara lomba, ulang tahun, internalisasi seperti makan bersama dosen | Halaman apresiasi; ulang tahun hanya untuk yang opt-in |
| Kesra | Beasiswa; jadwal kuliah, ujian, dan tugas; pusat tutorial per mata kuliah (jadwal tutor, link Zoom, rekaman YouTube, bahan ajar Drive); EduLink dan CP bantuan kesejahteraan disematkan di atas | Pusat tutorial per mata kuliah |
| PMB | Olahraga bersama, jadwal tanding Olim KM dan sparing, daftar inventaris dengan ketersediaan dan CP Kadiv | Daftar inventaris, tanpa peminjaman online |
| Kaprop | Kajian isu tambang, tautan berita harian atau mingguan, pengumuman video TikTok tanpa embed | Indikator di Home: HBA, ICI, emas, kurs dolar, indeks batubara IDX \[?\], diinput admin |
| DPKK | Kurikulum software tambang untuk angkatan 24 dan 25: tiap angkatan 3 software, pilih satu, 4-5 modul, satu modul per bulan, materi di Drive | Progres modul per anggota; hasilnya bisa masuk bahan malam jamer |
| DKK | Info lomba, referensi lomba, direktori ahli per kategori (BCC, paper, dan lainnya) dengan nama, keahlian, portofolio, kontak | Kartu ahli, tampil atas izin orangnya |
| Intrakampus | SOP, misalnya cara menghubungi dosen; acara kampus dengan RSVP | Arsip SOP |
| Ekstrakampus | Profil hasil wawancara alumni (foto, nama, instansi, angkatan, cerita, pesan); camping bersama Tambang Bandung | Halaman profil alumni, bukan database semua alumni |
| Badan Usaha | Katalog merchandise dan jaket | Katalog dengan tombol pesan lewat WhatsApp, tanpa pembayaran |
| Sosmas | Info kunjungan, RSVP, donasi seperti kurban | Progres donasi terhadap target; dana dicatat manual |
| OSD (Orkes Semi-Dangdut) | Jadwal latihan, info konser, tautan Spotify | Tidak ada |
| Biro Yudha Bumi, media dan kreatif | Permintaan desain, majalah tahunan Mineria \[?\], desain kartu ulang tahun | F7, arsip majalah |
| Senator | Aspirasi bulanan wajib, aspirasi terkait isu, agenda yang dihadiri beserta wakil dan hasilnya | Form aspirasi dengan periode dan status tindak lanjut |

Aspirasi Senator perlu satu keputusan: pengirim tercatat atau anonim.

### Konten landing page

Guest melihat profil HMT dan pengurus, berita kegiatan, kajian Kaprop, profil alumni, kegiatan Sosmas, katalog merchandise, dan majalah. Setiap konten internal secara default dan baru tampil di publik bila pengurus memilih "publik". Anggota tetap bisa membuka landing page setelah login.

## Kebutuhan non-fungsional

Angka di tabel ini adalah target usulan.

| Aspek | Kebutuhan |
| --- | --- |
| Perangkat | Dirancang untuk HP dulu, tetap rapi di desktop; bisa ditambahkan ke Home Screen |
| Kecepatan | Home tampil dalam 3 detik di jaringan 4G |
| Beban | 400 anggota aktif; 300 presensi dalam 10 menit tanpa ada yang hilang |
| Ketersediaan | 99% per bulan; perawatan di luar jam agenda |
| Pemulihan | Backup harian; data yang hilang paling banyak 24 jam; pulih dalam 1 hari |
| Kemudahan admin | Konten, jadwal, peran, ambang, dan batas waktu diubah lewat panel |
| Aksesibilitas | Teks terbaca, kontras cukup, status tidak hanya dibedakan warna |
| Kepemilikan | Kode, hosting, domain, dan semua akun layanan atas nama HMT |
| Biaya | Server sekitar Rp160-200 ribu per bulan menurut patokan meeting |

### Privasi dan UU Pelindungan Data Pribadi

UU 27/2022 hanya mengecualikan kegiatan pribadi atau rumah tangga (Pasal 2). "Korporasi" di UU ini mencakup kumpulan orang yang tidak berbadan hukum (Pasal 1), jadi HMT sebaiknya menganggap dirinya terikat. Ini pembacaan teks UU, bukan nasihat hukum.

| Kewajiban | Pasal | Artinya untuk web ini |
| --- | --- | --- |
| Data biometrik adalah data spesifik | 4 | Data wajah mendapat perlindungan paling ketat |
| Persetujuan eksplisit, tertulis atau terekam, dengan penjelasan tujuan, jenis data, masa simpan, dan hak | 20-22 | Persetujuan data wajah terpisah dari persetujuan akun |
| Penilaian dampak untuk data spesifik dan untuk penskoran sistematis | 34 | Wajib dibuat sebelum presensi foto dan rapor dipakai |
| Keberatan atas keputusan otomatis yang berdampak signifikan | 10 | Hasil wajah selalu bisa ditinjau manusia |
| Pemrosesan berhenti paling lambat 3 x 24 jam setelah persetujuan ditarik | 40 | Tombol tarik persetujuan menghapus data wajah |
| Permintaan akses dan perbaikan dilayani dalam 3 x 24 jam | 30, 32 | Perlu petugas yang menangani permintaan |
| Pemberitahuan tertulis paling lambat 3 x 24 jam bila data bocor, kepada anggota dan lembaga PDP | 46 | Perlu prosedur insiden |
| Syarat transfer data ke luar negeri | 56 | Berlaku bila database atau file disimpan di luar Indonesia |

Sumber: [UU 27/2022, salinan resmi BPK](https://peraturan.bpk.go.id/Details/229798/uu-no-27-tahun-2022).

Persetujuan harus bisa ditolak tanpa kerugian. Karena itu presensi lewat petugas wajib tersedia sejak hari pertama. Kebijakan privasi satu halaman ditampilkan saat login pertama.

## Rencana rilis

Semua fitur di dokumen ini masuk V1, tetapi dirilis dalam empat gelombang. Gelombang 1 dan 2 adalah syarat minimum untuk mulai dipakai.

| Gelombang | Isi | Perkiraan kerja |
| --- | --- | --- |
| 1. Fondasi | F1, F2, F8, F11, landing page, pusat tutorial Kesra | 5 minggu-orang |
| 2. Alur berhimpun | F3, presensi satu tombol dari F4, F5, F10 | 6 minggu-orang |
| 3. Presensi foto dan rapor | Wajah dan koordinat dari F4, F6 | 6 minggu-orang |
| 4. Kanban dan modul khusus | F7, F9, kolom "Khusus" tiap divisi | 5 minggu-orang |
| Peluncuran | Uji coba, perbaikan, pelatihan, serah terima | 3 minggu-orang |

Totalnya sekitar 25 minggu-orang, perkiraan kasar dengan ketelitian sekitar ±30%. Dua developer penuh waktu butuh 12-13 minggu, sedangkan 14 Desember sampai 1 Maret hanya 11 minggu dan terpotong libur serta ujian. Bila paruh waktu, durasinya kira-kira dua kali lipat.

Karena itu target realistis awal Maret adalah gelombang 1 dan 2. Gelombang 3 dimulai sebagai uji coba di satu agenda kecil, dan gelombang 4 menyusul per divisi.

## Keputusan terbuka

Kolom "Usulan" dipakai sebagai default bila belum ada jawaban saat gelombangnya dimulai.

| Pertanyaan | Usulan | Dibutuhkan sebelum |
| --- | --- | --- |
| Berapa jumlah anggota wajib untuk ½n+1? | Daftar resmi dari Sekjen | Gelombang 1 |
| Super Admin satu atau beberapa orang? | Satu PIC ditambah satu cadangan | Gelombang 1 |
| Login memakai akun ITB atau email biasa? | Akun Microsoft ITB, setelah dicoba dengan akun anggota | Gelombang 1 |
| Apakah benar tidak ada integrasi SIX dan Edunex? Catatan tangan menaruhnya di urutan 1 dan 2 | Tidak ada; Kesra input manual | Gelombang 1 |
| Landing page dan dashboard terpisah? | Terpisah, satu domain | Gelombang 1 |
| Apakah alur koprik baru dan pengesahan gabungan sah menurut AD/ART? | Minta persetujuan sebelum dipakai | Gelombang 2 |
| Perlu minimum waktu baca? | Tidak; tersedia sebagai pengaturan | Gelombang 2 |
| Agenda mana yang wajib foto? | Hanya agenda kuorum | Gelombang 3 |
| Berapa lama foto presensi disimpan dan siapa yang boleh membukanya? | 30 hari, petugas presensi | Gelombang 3 |
| Parameter penilaian boleh dibuka? | Tutup batas minimum, tampilkan capaian | Gelombang 3 |
| Boleh melihat nilai orang lain? | Tidak | Gelombang 3 |
| Apa parameter lengkap MSDA dan bobotnya? | Belum ada; HMT perlu mengirim | Gelombang 3 |
| Divisi mana yang memakai Kanban? | Semua bisa, mulai dari desain | Gelombang 4 |
| Pengumpulan tugas DPKK lewat apa? | Tautan Drive yang ditempel di web | Gelombang 4 |
| RSVP berbayar dan bukti bayar? | Di luar web pada V1 | Gelombang 4 |
| Aspirasi Senator anonim? | Pilihan pengirim | Gelombang 4 |

### Yang perlu disiapkan HMT

- [ ] Menunjuk PIC Super Admin dan PJ yang responsif
- [ ] Daftar anggota resmi: nama, NIM, angkatan, kelas, email
- [ ] Daftar divisi, tugas, dan calon pengguna tiap divisi
- [ ] Sketsa beranda yang diinginkan
- [ ] Parameter MSDA dan PSDA
- [ ] Logo, warna resmi, dan foto untuk landing page
- [ ] Keputusan anggaran bulanan dan akun pembayaran atas nama HMT
- [ ] Sikap resmi soal parameter nilai dan aturan koprik

## Risiko

| Risiko | Penanganan |
| --- | --- |
| Cakupan V1 tidak muat sampai Maret | Rilis bergelombang; gelombang 4 yang pertama digeser |
| Data wajah bocor atau dipermasalahkan | Persetujuan terpisah, masa simpan pendek, penilaian dampak, jalur tanpa wajah |
| Presensi foto salah menolak anggota | Tinjauan petugas dan uji coba sebelum dipakai untuk rapor |
| Titip absen dengan foto atau lokasi palsu | Video dengan gerakan acak, pemeriksaan server dan pengecekan acak; tidak bisa dicegah sepenuhnya |
| Tombol baca ditekan tanpa membaca | Diterima sebagai keterbatasan; komentar dan koprik menjadi pengimbang |
| Anggota kembali ke WhatsApp | Info resmi hanya terbit di web, WA cukup membagikan tautannya |
| Konten basi karena pengurus tidak mengisi | Satu penanggung jawab per divisi dan metrik pembaruan bulanan |
| Pergantian pengurus memutus pengelolaan | Dua orang Super Admin, panduan, dan akun atas nama HMT |

## Di luar cakupan V1

- Integrasi atau pengambilan data otomatis dari SIX dan Edunex.
- Aplikasi native Android dan iPhone.
- Chatbot atau fitur AI.
- Pembayaran online, peminjaman inventaris, dan sertifikasi software.
- Database lengkap alumni dan embed video TikTok.
- Bot atau pesan WhatsApp otomatis.

## Pemetaan ke brief

Semua fitur di brief tercakup. Urutannya mengikuti gelombang di atas, bukan tahap di brief.

| Fitur di brief | Tahap brief | Bagian di dokumen ini |
| --- | --- | --- |
| Login anggota | 1 | F1 |
| Today Agenda, jadwal pribadi, to-do | 1 | F2 |
| Pusat tutorial | 1 | Modul Kesra |
| Panel admin | 1 | F11 |
| Dokumen baca penuh | 2 | F5 |
| Update HMT dan komentar | 2 | F8, F5 |
| Presensi agenda berkuorum | 2 | F4 |
| Pencarian | 2 | F9 |
| Isu pertambangan dan indikator | 3 | Modul Kaprop |
| Kajian dan video edukatif | 3 | Modul Kaprop |
| Apresiasi anggota | 3 | Modul Internal |
