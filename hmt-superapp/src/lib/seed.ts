import type { AttRecord, Card, CardStatus, Division, HEvent, Id, Kelas, Member, Perm, Post, Receipt, RoleAssignment, RoleKey, Session, State, BidangId, EventKind } from './types';
import { DAY, MIN, addDays, addMonths, at, dateKey, monday, monthKey, weekday, fmtMonth } from './time';
import { kelasFromNim, quorum, valuesFor } from './rules';
import { FORUM_DOC, GDK_V1, GDK_V2, SOP_DOC, VALUES_DOC } from './seed-text';

export const VERSION = 3;
const rng = (a: number) => () => { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };

// Nama karangan. Tidak diambil dari daftar anggota atau organogram.
const FIRST = 'Raka Nadia Bima Tiara Galih Sekar Damar Kirana Yoga Melati Arga Intan Fikri Salma Reno Wulan Dion Laras Haris Ayu Naufal Citra Rangga Putri Satrio Dewi Ilham Rani Bagas Maya Farhan Anisa Gilang Vina Rizal Tania Adit Nisa Surya Dinda'.split(' ');
const LAST = 'Pradana Larasati Santoso Maheswari Wibisono Anggraini Nugraha Permata Saputra Kusuma Hidayat Lestari Ramadhan Utami Wijaya Puspita Firmansyah Handayani Setiawan Safitri Mahendra Wulandari Kurniawan Rahmawati Prakoso'.split(' ');

const DIV: [Id, string, string, BidangId, string, Perm[]][] = [
  ['sekjen', 'Sekjen', 'Sekretariat Jenderal', 'pimpinan', 'Mengatur jadwal berhimpun, konfirmasi kehadiran, dan rekap presensi.', ['event.manage', 'attendance.open', 'attendance.review']],
  ['bendahara', 'Bendahara', 'Bendahara', 'pimpinan', 'Mengelola keuangan himpunan dan membuka laporannya setiap bulan.', []],
  ['senator', 'Senator', 'Senator', 'pimpinan', 'Menampung aspirasi anggota dan mewakili HMT di forum kampus.', []],
  ['pab', 'PAB', 'Pembinaan Anggota Baru', 'pengembangan', 'Menyusun kaderisasi dan dokumen GDK yang dibaca seluruh anggota.', ['document.publish']],
  ['psda', 'PSDA', 'Pengembangan Sumber Daya Anggota', 'pengembangan', 'Menumbuhkan nilai profil alumni ideal di setiap angkatan.', ['document.publish', 'values.manage']],
  ['msda', 'MSDA', 'Manajemen Sumber Daya Anggota', 'pengembangan', 'Mencatat kehadiran dan pendapat, serta menyiapkan malam jamer.', ['score.manage']],
  ['internal', 'Internal', 'Internal', 'internal', 'Merawat kedekatan dan apresiasi antaranggota.', []],
  ['kesra', 'Kesra', 'Kesejahteraan Anggota', 'internal', 'Membantu urusan akademik, beasiswa, dan kesejahteraan anggota.', ['academic.manage']],
  ['pmb', 'PMB', 'Pengembangan Minat dan Bakat', 'internal', 'Olahraga bersama, Olim KM, sparing, dan inventaris.', []],
  ['kaprop', 'Kaprop', 'Kajian dan Propaganda', 'keprofesian', 'Mengkaji isu pertambangan dan menyebarkannya ke publik.', []],
  ['dpkk', 'DPKK', 'DPKK', 'keprofesian', 'Menjalankan kurikulum software tambang untuk angkatan 24 dan 25.', []],
  ['dkk', 'DKK', 'DKK', 'keprofesian', 'Menghubungkan anggota dengan lomba dan para ahlinya.', []],
  ['intrakampus', 'Intrakampus', 'Intrakampus', 'eksternal', 'Hubungan dengan dosen, himpunan lain, dan kabinet kampus.', []],
  ['ekstrakampus', 'Ekstrakampus', 'Ekstrakampus', 'eksternal', 'Hubungan dengan alumni dan himpunan tambang lain.', []],
  ['bu', 'Badan Usaha', 'Badan Usaha', 'tim', 'Merchandise dan jaket himpunan.', []],
  ['sosmas', 'Sosmas', 'Sosial Masyarakat', 'tim', 'Kunjungan, pengabdian, dan penggalangan donasi.', []],
  ['osd', 'OSD', 'Orkes Semi-Dangdut', 'tim', 'Latihan, konser, dan rilisan orkes himpunan.', []],
  ['yb', 'Yudha Bumi', 'Biro Yudha Bumi, media dan kreatif', 'yb', 'Desain, dokumentasi, majalah, dan pengelola web ini.', []],
];

export const AULA = { label: 'Kampus Ganesha', lat: -6.8915, lng: 107.6107, radius: 150 };
const link = (p: string) => `https://example.com/${p}`;

export function seed(now = new Date()): State {
  const r = rng(20261213);
  const t = dateKey(now), T = now.getTime();
  const iso = (ms: number) => new Date(T + ms).toISOString();
  const d = (n: number, hm = '00:00') => at(addDays(t, n), hm);
  const wd = weekday(t), month = monthKey(now);
  let c = 0; const id = (p: string) => `${p}${(++c).toString(36)}`;

  // Anggota: 22 → 25 orang, 23 → 35, 24 → 45, 25 → 35. Total 140.
  const members: Member[] = [];
  const sizes: [number, number][] = [[24, 45], [25, 35], [23, 35], [22, 25]];
  for (const [ang, size] of sizes) for (let i = 1; i <= size; i++) {
    const k = members.length, nim = `121${ang}${String(i).padStart(3, '0')}`;
    const name = k === 80 ? 'Bayu Firmansyah' : `${FIRST[k % 40]} ${LAST[(k * 7 + Math.floor(k / 40) * 3) % 25]}`;
    const birthDay = k === 47 ? t.slice(5) : addDays('2004-01-01', Math.floor(r() * 365)).slice(5);
    const open = r() > 0.45;
    members.push({
      id: `m${k}`, nim, name, angkatan: ang, kelas: kelasFromNim(nim), status: 'aktif',
      email: `${name.toLowerCase().replace(' ', '.')}.${nim.slice(-3)}@contoh.id`,
      birth: `${1980 + ang}-${birthDay === '02-29' ? '02-28' : birthDay}`,
      phone: `62800000${String(1000 + k)}`, address: 'Bandung', bio: '',
      visibility: { nim: open, birth: k === 47 || r() > 0.6, phone: open && r() > 0.5, address: false, email: open },
    });
  }
  const ang = (a: number) => members.filter((m) => m.angkatan === a);

  const divisions: Division[] = DIV.map(([i, name, full, bidang, about, capabilities]) => ({ id: i, name, full, bidang, about, capabilities }));
  const assignments: RoleAssignment[] = [];
  const grant = (m: Member, role: RoleKey, x: Partial<RoleAssignment> = {}) =>
    assignments.push({ id: id('ra'), memberId: m.id, role, periodId: 'p27', grantedBy: 'm30', grantedAt: d(-60, '10:00'), ...x });
  const m23 = ang(23), m24 = ang(24), m25 = ang(25);
  grant(m23[0], 'kahim'); grant(m23[1], 'ring0'); grant(m23[2], 'ring0');
  (['pengembangan', 'internal', 'keprofesian', 'eksternal', 'tim'] as BidangId[]).forEach((b, i) => grant(m23[3 + i], 'kabid', { bidang: b }));
  // m24[0..3] sengaja dibiarkan anggota biasa untuk akun demo.
  divisions.forEach((v, i) => {
    grant(m23[8 + i], 'kadiv', { divisionId: v.id });
    grant(m24[4 + i], 'staf', { divisionId: v.id });
    grant(m25[4 + i], 'magang', { divisionId: v.id, denied: ['post.publish', 'attendance.review'] });
  });
  const kadiv = (v: Id) => assignments.find((a) => a.role === 'kadiv' && a.divisionId === v)!.memberId;
  const staf = (v: Id) => assignments.find((a) => a.role === 'staf' && a.divisionId === v)!.memberId;
  const magang = (v: Id) => assignments.find((a) => a.role === 'magang' && a.divisionId === v)!.memberId;
  const supers = [m24[30], m24[31]]; supers.forEach((m) => grant(m, 'superadmin'));
  assignments.forEach((a) => (a.grantedBy = supers[0].id));

  // Agenda himpunan
  const events: HEvent[] = [], sessions: Session[] = [], records: AttRecord[] = [];
  const everyone = { angkatan: [] as number[] };
  const ev = (e: Partial<HEvent> & Pick<HEvent, 'title' | 'start' | 'end'>): HEvent => {
    const x: HEvent = { id: id('e'), source: 'himpunan', divisionId: 'sekjen', location: 'Aula Barat', description: '', kind: 'nonkuorum', target: everyone, ...e };
    events.push(x); return x;
  };
  const tonight = ev({ title: 'Pengesahan pedoman dan tata tertib', kind: 'kuorum', start: d(0, '19:30'), end: d(0, '22:00'), photoRequired: true, geo: AULA,
    confirm: { opensAt: d(-5, '08:00'), closesAt: d(-1, '21:00') }, description: 'Agenda kuorum untuk mengesahkan dua dokumen yang sudah selesai dikoprik. Bawa laptop atau HP yang bisa membuka dokumennya.' });
  const brief = ev({ title: 'Briefing kontingen Olim KM', divisionId: 'pmb', start: d(0, '16:30'), end: d(0, '17:30'), location: 'Selasar Basic Science', description: 'Pembagian cabang dan jadwal latihan untuk semua angkatan.' });
  const forum = ev({ title: 'Forum massa bulanan', kind: 'kuorum', start: d(4, '18:30'), end: d(4, '21:00'), photoRequired: true, geo: AULA,
    confirm: { opensAt: d(-2, '08:00'), closesAt: d(2, '21:00') }, description: 'Laporan bulanan tiap divisi, lalu sesi tanya jawab dengan pimpinan himpunan.' });
  ev({ title: 'Makan bersama dosen', divisionId: 'internal', start: d(6, '11:30'), end: d(6, '13:30'), location: 'Kantin Barat Laut',
    confirm: { opensAt: d(1, '08:00'), closesAt: d(5, '21:00') }, description: 'Ngobrol santai dengan dosen wali. Konfirmasi dipakai untuk menghitung pesanan makan.' });
  const gladi = ev({ title: 'Rapat persiapan malam jamer', divisionId: 'msda', kind: 'rapat', start: d(2, '19:00'), end: d(2, '20:30'), location: 'Sekretariat HMT', target: { angkatan: [], divisionId: 'msda' } });
  void gladi;
  const openSession = (e: HEvent, code?: string): Session => {
    const s: Session = { id: id('s'), eventId: e.id, openedAt: iso(-25 * MIN), openedBy: staf('sekjen'), photoRequired: !!e.photoRequired, geo: e.geo, code };
    sessions.push(s); return s;
  };
  const sPhoto = openSession(tonight), sPlain = openSession(brief);

  const demo = new Set(['m0', 'm1', 'm2', 'm3', m25[0].id, m25[1].id, m23[33].id, ang(22)[0].id, ...supers.map((m) => m.id), ...assignments.map((a) => a.memberId)]);
  const put = (s: Session, m: Member, ms: number, x: Partial<AttRecord> = {}) =>
    records.push({ id: id('r'), sessionId: s.id, memberId: m.id, status: 'hadir', method: s.photoRequired ? 'foto' : 'tombol', at: iso(ms), corrections: [], ...x });
  const crowd = members.filter((m) => !demo.has(m.id));
  crowd.slice(0, 58).forEach((m, i) => put(sPhoto, m, -(24 - i * 0.35) * MIN, { face: 'cocok', distance: 12 + Math.floor(r() * 90), accuracy: 18 }));
  put(sPhoto, crowd[58], -6 * MIN, { status: 'ditinjau', face: 'ragu', distance: 34, accuracy: 22, note: 'Wajah kurang jelas' });
  put(sPhoto, crowd[59], -5 * MIN, { status: 'ditinjau', face: 'cocok', distance: 870, accuracy: 40, note: 'Di luar radius 150 m' });
  put(sPhoto, crowd[60], -3 * MIN, { status: 'ditinjau', face: 'tidak', distance: 21, accuracy: 15, note: 'Wajah tidak cocok dengan data terdaftar' });
  crowd.slice(0, 31).forEach((m, i) => put(sPlain, m, -(20 - i * 0.3) * MIN));

  // Riwayat delapan minggu untuk rapor
  const past: [string, number, EventKind][] = [
    ['Forum massa bulanan', -52, 'kuorum'], ['Diskusi isu nikel', -45, 'nonkuorum'], ['Pengesahan program kerja', -38, 'kuorum'],
    ['Temu angkatan', -31, 'nonkuorum'], ['Forum massa bulanan', -24, 'kuorum'], ['Koprik GDK iterasi 1', -17, 'nonkuorum'],
    ['Diskusi keselamatan tambang', -10, 'nonkuorum'], ['Koprik pedoman kegiatan', -4, 'nonkuorum'], ['Temu wicara alumni', -2, 'nonkuorum'],
  ];
  const opinions: State['opinions'] = [];
  const close = (e: HEvent) => {
    const s: Session = { id: id('s'), eventId: e.id, openedAt: e.start, closedAt: e.end, openedBy: staf('sekjen'), photoRequired: false };
    sessions.push(s); return s;
  };
  const diligence = new Map(members.map((m, i) => [m.id, i < 4 ? 0.8 : 0.5 + r() * 0.48]));
  for (const [title, n, kind] of past) {
    const e = ev({ title, kind, start: d(n, '19:00'), end: d(n, '21:30') });
    const s = close(e);
    for (const m of members) if (r() < diligence.get(m.id)!) {
      records.push({ id: id('r'), sessionId: s.id, memberId: m.id, status: 'hadir', method: 'tombol', at: new Date(Date.parse(e.start) + Math.floor(r() * 20) * MIN).toISOString(), corrections: [] });
      if (r() < 0.16) opinions.push({ id: id('o'), eventId: e.id, memberId: m.id, count: 1 + Math.floor(r() * 2), by: staf('msda'), at: e.end });
    }
  }
  for (const v of divisions) for (const n of [-34, -20, -6]) {
    const e = ev({ title: `Rapat ${v.name}`, divisionId: v.id, kind: 'rapat', start: d(n, '20:00'), end: d(n, '21:00'), location: 'Sekretariat HMT', target: { angkatan: [], divisionId: v.id } });
    const s = close(e);
    for (const a of assignments.filter((q) => q.divisionId === v.id)) if (r() < 0.85) {
      records.push({ id: id('r'), sessionId: s.id, memberId: a.memberId, status: 'hadir', method: 'tombol', at: e.start, corrections: [] });
      if (r() < 0.5) opinions.push({ id: id('o'), eventId: e.id, memberId: a.memberId, count: 1, by: staf('msda'), at: e.end });
    }
  }

  // Akademik
  const COURSES: Record<number, string[]> = {
    25: ['Pengantar Teknologi Mineral', 'Kalkulus', 'Fisika Dasar', 'Kimia Dasar'],
    24: ['Geologi Struktur', 'Mekanika Batuan', 'Statistika Tambang', 'Pengolahan Bahan Galian'],
    23: ['Perencanaan Tambang', 'Tambang Bawah Tanah', 'Geostatistik', 'Ventilasi Tambang'],
    22: ['Ekonomi Mineral', 'Manajemen Tambang'],
  };
  const courses: State['courses'] = [], tutorials: State['tutorials'] = [];
  const start0 = monday(addDays(t, -56)), semEnd = addDays(t, 70);
  const slots = [['07:00', '08:40'], ['09:00', '10:40'], ['13:00', '14:40'], ['15:00', '16:40']];
  for (const a of [22, 23, 24, 25]) COURSES[a].forEach((name, i) => {
    const cid = id('c');
    courses.push({ id: cid, code: name.split(' ').map((w) => w[0]).join('').toUpperCase(), name, angkatan: a });
    (['K1', 'K2'] as Kelas[]).forEach((kelas, k) => {
      const day = (i + k * 2 + a) % 5, [s, e] = slots[(i + k) % 4], key = addDays(start0, day);
      ev({ source: 'kuliah', divisionId: 'kesra', title: name, kind: undefined, start: at(key, s), end: at(key, e), location: `GKU Timur ${7601 + i * 2 + k}`, courseId: cid, target: { angkatan: [a], kelas },
        weekly: { until: semEnd, exceptions: [] } });
    });
    ev({ source: 'ujian', divisionId: 'kesra', title: `UAS ${name}`, kind: undefined, courseId: cid, start: d(9 + i * 2, '09:00'), end: d(9 + i * 2, '11:00'), location: 'GKU Barat', target: { angkatan: [a] }, description: 'Materi mengikuti kisi-kisi di pusat tutorial.' });
    tutorials.push(
      { id: id('tu'), courseId: cid, title: `Pembahasan soal UTS ${name}`, tutor: `${ang(22)[i + 3].name}, angkatan 22`, start: d(-12 + i, '19:00'), zoom: '', youtube: link('rekaman-tutor'), drive: link('bahan-ajar') },
      { id: id('tu'), courseId: cid, title: `Persiapan UAS ${name}`, tutor: `${ang(22)[i + 8].name}, angkatan 22`, start: d(3 + i, '19:00'), zoom: link('zoom-tutor'), youtube: '', drive: link('bahan-ajar') });
  });
  // Contoh pengecualian jadwal berulang
  const moved = events.find((e) => e.source === 'kuliah' && e.target.angkatan[0] === 24 && e.target.kelas === 'K1')!;
  { const next = [0, 1, 2, 3, 4, 5, 6].map((n) => addDays(t, n + 1)).find((k) => weekday(k) === weekday(dateKey(moved.start)))!;
    moved.weekly!.exceptions.push({ date: next, action: 'pindah', start: '10:00', end: '11:40', location: 'Labtek IX-B', note: 'Ruang dipakai ujian' }); }
  if (wd >= 5) for (const a of [23, 24, 25]) { const co = courses.find((x) => x.angkatan === a)!;
    ev({ source: 'kuliah', divisionId: 'kesra', title: co.name, kind: undefined, start: d(0, '09:00'), end: d(0, '10:40'), location: 'GKU Timur 7602', courseId: co.id, target: { angkatan: [a] }, description: 'Kelas pengganti' }); }
  const task = (title: string, n: number, a: number, description: string) =>
    ev({ source: 'tugas', divisionId: 'kesra', title, kind: undefined, start: d(n, '23:55'), end: d(n, '23:59'), location: 'Edunex', target: { angkatan: [a] }, description });
  task('Laporan praktikum Mekanika Batuan modul 4', 1, 24, 'Kumpulkan dalam PDF, satu file per kelompok.');
  task('Tugas 5 Statistika Tambang', 3, 24, 'Soal nomor 1 sampai 4.');
  task('Desain pit sederhana', 4, 23, 'Pakai data blok model yang dibagikan dosen.');
  task('Ringkasan materi Pengantar Teknologi Mineral', 2, 25, 'Maksimal dua halaman.');

  const personal: State['personal'] = [], todos: State['todos'] = [];
  for (const m of [...demo]) {
    personal.push({ id: id('pe'), memberId: m, title: 'Kerja kelompok laprak', start: d(0, '13:30'), end: d(0, '15:00'), location: 'Perpustakaan' });
    todos.push({ id: id('td'), memberId: m, title: 'Cicil ringkasan kisi-kisi UAS', due: d(5, '20:00') }, { id: id('td'), memberId: m, title: 'Kembalikan buku perpustakaan', due: d(-1, '16:00'), doneAt: d(-1, '15:00') });
  }

  // Konfirmasi dan izin
  const confirmations: State['confirmations'] = [], leaves: State['leaves'] = [];
  members.forEach((m, i) => {
    if (i % 12 !== 5) confirmations.push({ id: id('cf'), eventId: tonight.id, memberId: m.id, answer: i % 14 === 9 ? 'izin' : 'hadir', at: d(-3, '19:00') });
    if (!demo.has(m.id) && r() < 0.62) confirmations.push({ id: id('cf'), eventId: forum.id, memberId: m.id, answer: r() < 0.1 ? 'izin' : 'hadir', at: iso(-DAY * r()) });
  });
  const reasons = ['Jadwal praktikum bentrok', 'Pulang ke rumah karena urusan keluarga', 'Sakit dan sedang beristirahat', 'Mengikuti lomba di luar kota'];
  confirmations.filter((x) => x.answer === 'izin').forEach((x, i) => leaves.push({ id: id('lv'), eventId: x.eventId, memberId: x.memberId, reason: reasons[i % 4], proof: i % 2 ? link('bukti-izin') : '', status: x.eventId === tonight.id && i % 3 ? 'diterima' : 'menunggu', reviewedBy: x.eventId === tonight.id && i % 3 ? staf('sekjen') : undefined, at: x.at }));

  // Dokumen dan koprik
  const n = members.length, th = quorum(n);
  const ver = (no: number, pages: string[][], day: number, changeNote: string, by: Id, fileName: string) => ({ id: id('v'), no, pages, publishedAt: d(day, '10:00'), changeNote, n, threshold: th, by, fileName });
  const gdk1 = ver(1, GDK_V1, -21, '', kadiv('pab'), 'GDK-2027-v1.pdf');
  const gdk2 = ver(2, GDK_V2, -2, 'Pembekalan menjadi empat minggu, proyek angkatan menjadi enam minggu, kegiatan malam selesai pukul 21.00, dan bab anggaran ditambahkan.', kadiv('pab'), 'GDK-2027-v2.pdf');
  const val1 = ver(1, VALUES_DOC, -1, '', kadiv('psda'), 'Penanaman-Nilai-v1.pdf');
  const sop1 = ver(1, SOP_DOC, -12, '', kadiv('pab'), 'Pedoman-Kegiatan-v1.pdf');
  const for1 = ver(1, FORUM_DOC, -12, '', kadiv('psda'), 'Tata-Tertib-Forum-v1.pdf');
  const docs: State['docs'] = [
    { id: 'doc-gdk', divisionId: 'pab', title: 'Grand Design Kaderisasi 2027', summary: 'Tujuan, tahapan, peran panitia, dan penilaian kaderisasi periode depan.', mandatory: true, versions: [gdk1, gdk2] },
    { id: 'doc-nilai', divisionId: 'psda', title: 'Penanaman Nilai Profil Alumni Ideal', summary: 'Nilai yang ditumbuhkan pada tiap angkatan dan cara menilainya.', mandatory: true, versions: [val1] },
    { id: 'doc-pedoman', divisionId: 'pab', title: 'Pedoman Pelaksanaan Kegiatan', summary: 'Aturan proposal, keselamatan, dan laporan kegiatan.', mandatory: true, versions: [sop1] },
    { id: 'doc-forum', divisionId: 'psda', title: 'Tata Tertib Forum', summary: 'Cara berpendapat dan mengambil keputusan di forum.', mandatory: true, versions: [for1] },
  ];
  const receipts: Receipt[] = [];
  const read = (v: typeof gdk1, list: Member[], day: number, rev = false) => list.forEach((m) => receipts.push({ versionId: v.id, memberId: m.id, seen: v.pages.map((_, i) => i), startedAt: d(day, '18:00'), doneAt: d(day, '20:00'), ...(rev ? { revisionOk: true } : {}) }));
  read(gdk1, members.slice(0, 96), -18);
  // Satu pembaca lagi mencapai ambang, supaya demo bisa memperlihatkan koprik terbuka.
  const officers = members.filter((m) => demo.has(m.id) && !['m0', 'm1', 'm2', 'm3', m25[0].id, m25[1].id, kadiv('pab'), staf('pab')].includes(m.id));
  read(gdk2, [...crowd, ...officers].slice(0, th - 1), -1, true);
  read(val1, crowd.slice(0, 34), 0); receipts.filter((x) => x.versionId === val1.id).forEach((x) => { x.startedAt = iso(-5 * 3600_000); x.doneAt = iso(-4 * 3600_000); });
  read(sop1, members.slice(0, 101), -9); read(for1, members.slice(20, 112), -8);
  const cm = (v: typeof gdk1, page: number, line: number, m: Member, body: string, ms: number, parentId?: Id) => { const x = { id: id('k'), versionId: v.id, page, line, quote: v.pages[page][line], memberId: m.id, body, at: iso(ms), parentId }; return x; };
  const c1 = cm(gdk1, 1, 4, crowd[4], 'Pukul 22.00 terlalu malam untuk yang tinggal jauh. Usul 21.00.', -16 * DAY);
  const c2 = cm(gdk2, 1, 6, crowd[12], 'Setuju. Apakah minggu libur ini juga berlaku sebelum UAS?', -20 * 3600_000);
  const c3 = cm(gdk2, 3, 2, crowd[21], 'Bagaimana dengan biaya transportasi untuk kegiatan di luar kampus?', -9 * 3600_000);
  const comments = [c1, cm(gdk1, 1, 2, crowd[8], 'Lima minggu berdekatan dengan UTS.', -15 * DAY), c2, c3,
    cm(gdk2, 1, 6, members.find((m) => m.id === kadiv('pab'))!, 'Ya, akan ditulis jelas setelah koprik.', -18 * 3600_000, c2.id),
    cm(val1, 1, 5, crowd[30], 'Kegiatan Sosmas bisa dihitung sebagai bagian dari nilai kepedulian.', -3 * 3600_000)];
  comments[0] = { ...c1, resolvedBy: kadiv('pab') } as typeof c1;
  const kopriks: State['kopriks'] = [
    { id: id('kp'), documentId: 'doc-gdk', versionId: gdk1.id, iteration: 1, start: d(-17, '19:00'), link: link('zoom-koprik'), status: 'selesai', result: 'revisi', notes: 'Durasi pembekalan, jam malam, dan anggaran perlu direvisi.' },
    { id: id('kp'), documentId: 'doc-gdk', versionId: gdk2.id, iteration: 2, start: d(1, '19:00'), link: link('zoom-koprik'), status: 'dijadwalkan' },
    { id: id('kp'), documentId: 'doc-pedoman', versionId: sop1.id, iteration: 1, start: d(-4, '19:00'), link: link('zoom-koprik'), status: 'selesai', result: 'lanjut', notes: 'Tidak ada perdebatan tersisa.' },
    { id: id('kp'), documentId: 'doc-forum', versionId: for1.id, iteration: 1, start: d(-3, '19:00'), link: link('zoom-koprik'), status: 'selesai', result: 'lanjut', notes: 'Dua usulan redaksi sudah dimasukkan.' },
  ];
  const ratifications: State['ratifications'] = [{ id: id('rt'), eventId: tonight.id, items: [{ documentId: 'doc-pedoman', versionId: sop1.id }, { documentId: 'doc-forum', versionId: for1.id }] }];

  // Nilai diri
  const values: State['values'] = [];
  for (const m of members) for (const k of [-2, -1]) { const s: Record<string, number> = {}; valuesFor(m.angkatan, 25).forEach((v) => (s[v] = 2 + Math.floor(r() * 3) + (k === -1 && r() > 0.6 ? 1 : 0)));
    values.push({ id: id('nd'), memberId: m.id, month: addMonths(month, k), scores: s, note: k === -1 ? 'Sudah lebih sering menyampaikan pendapat di kelompok. Bulan depan coba memimpin satu diskusi kecil.' : '', by: staf('psda') }); }

  // Kanban
  const cards: Card[] = [];
  const card = (v: Id, title: string, status: CardStatus, who: Id | undefined, due: number, x: Partial<Card> = {}) => {
    const flow: CardStatus[] = ['unassigned', 'assigned', 'ongoing', 'review', 'done']; const upto = flow.indexOf(status);
    const y: Card = { id: id('kb'), divisionId: v, title, description: '', status, assigneeId: who, due: d(due, '20:00'), links: [], revisions: 0, createdAt: d(due - 9, '09:00'), doneAt: status === 'done' ? d(due - (due % 2 ? 0 : 1), '18:00') : undefined,
      history: flow.slice(0, upto + 1).map((to, i) => ({ at: d(due - 9 + i, '09:00'), by: i < 2 ? kadiv(v) : who ?? kadiv(v), from: i ? flow[i - 1] : undefined, to })), ...x };
    cards.push(y); return y;
  };
  card('yb', 'Poster temu wicara alumni', 'done', staf('yb'), -4, { revisions: 1 }); card('yb', 'Sampul Mineria edisi tahunan', 'ongoing', staf('yb'), 6, { description: 'Tema sementara: lapisan bumi dan orang-orang di baliknya.' });
  card('yb', 'Template kartu ulang tahun', 'review', magang('yb'), 1, { revisions: 1, links: [link('kartu-ultah')] });
  const reqCard = card('yb', 'Poster donasi kurban', 'assigned', staf('yb'), 5), reqCard2 = card('yb', 'Konten jadwal Olim KM', 'unassigned', undefined, 4);
  card('yb', 'Dokumentasi forum massa', 'done', magang('yb'), -20); card('yb', 'Video profil OSD', 'ongoing', magang('yb'), -1);
  card('pab', 'Revisi bab anggaran GDK', 'review', staf('pab'), 1); card('pab', 'Daftar calon mentor', 'ongoing', magang('pab'), 5); card('pab', 'Rekap komentar GDK versi 1', 'done', staf('pab'), -6); card('pab', 'Pembekalan pertolongan pertama', 'unassigned', undefined, 12);
  card('kaprop', 'Kajian harga batubara acuan', 'ongoing', staf('kaprop'), 2); card('kaprop', 'Naskah video reklamasi', 'assigned', magang('kaprop'), 6); card('kaprop', 'Ringkasan berita mingguan', 'done', staf('kaprop'), -3);
  card('sosmas', 'Survei lokasi kunjungan', 'done', staf('sosmas'), -5); card('sosmas', 'Rekap donatur kurban', 'ongoing', staf('sosmas'), 3);
  card('kesra', 'Kumpulkan kisi-kisi UAS', 'ongoing', staf('kesra'), 2); card('pmb', 'Cek kondisi bola dan rompi', 'assigned', staf('pmb'), 2);
  card('sekjen', 'Rekap konfirmasi forum massa', 'ongoing', staf('sekjen'), 2); card('sekjen', 'Pesan Aula Barat untuk Januari', 'assigned', magang('sekjen'), 7); card('sekjen', 'Arsip notulen November', 'done', staf('sekjen'), -4);
  card('msda', 'Susun nominasi malam jamer', 'review', staf('msda'), 2); card('msda', 'Rapikan catatan pendapat', 'ongoing', magang('msda'), 3);
  card('psda', 'Nilai diri angkatan 25', 'assigned', staf('psda'), 9); card('psda', 'Materi tata tertib forum', 'done', staf('psda'), -8);
  card('kesra', 'Cari tutor Mekanika Batuan', 'done', staf('kesra'), -3); card('kesra', 'Daftar penerima bantuan', 'unassigned', undefined, 10);
  card('internal', 'Pesan tempat makan bersama dosen', 'ongoing', staf('internal'), 3); card('dpkk', 'Periksa tugas modul 3', 'assigned', staf('dpkk'), 6); card('bu', 'Hitung pre-order jaket', 'ongoing', staf('bu'), 5);
  const requests: State['requests'] = [
    { id: id('dr'), memberId: staf('sosmas'), divisionId: 'sosmas', format: 'Poster', title: 'Poster donasi kurban', size: 'A3 dan feed Instagram', copy: 'Ajak alumni dan anggota berpartisipasi sampai target tercapai.', references: link('referensi'), deadline: d(5, '20:00'), cardId: reqCard.id, at: d(-2, '09:00') },
    { id: id('dr'), memberId: staf('pmb'), divisionId: 'pmb', format: 'Konten Instagram', title: 'Konten jadwal Olim KM', size: 'Story 9:16', copy: 'Jadwal tanding minggu ini dan ajakan menonton.', references: '', deadline: d(4, '20:00'), cardId: reqCard2.id, at: d(-1, '14:00') },
  ];
  reqCard.requestId = requests[0].id; reqCard2.requestId = requests[1].id;

  // Kabar
  const posts: Post[] = [];
  const post = (divisionId: Id, category: Post['category'], title: string, body: string, ms: number, x: Partial<Post> = {}) => { const p: Post = { id: id('p'), divisionId, category, title, body, links: [], public: false, publishAt: iso(ms), by: staf(divisionId), angkatan: [], ...x }; posts.push(p); return p; };
  const H = 3600_000;
  const pA = post('yb', 'kabar', 'Congrats Boss! Tim angkatan 24 juara dua lomba studi kasus', 'Empat anggota angkatan 24 pulang membawa juara dua dari lomba studi kasus pertambangan tingkat nasional.\n\nMereka menyiapkan presentasi selama tiga minggu dan dibimbing dua kakak tingkat dari direktori ahli DKK. Materi presentasinya akan dibagikan setelah dirapikan.', -5 * H);
  const pOl = post('pmb', 'olahraga', 'Daftar latihan futsal untuk Olim KM', 'Latihan terbuka untuk semua angkatan, tidak harus ikut seleksi. Bawa sepatu futsal sendiri; rompi dan bola disediakan PMB.', -8 * H, { when: d(3, '16:00'), where: 'Lapangan Saraga', image: '/media/futsal.webp', rsvp: { quota: 24, deadline: d(2, '20:00') } });
  post('kaprop', 'kajian', 'Membaca harga batubara acuan tanpa pusing', 'Harga acuan dipakai untuk menghitung royalti dan menjadi patokan kontrak. Saat angkanya turun, dampaknya tidak berhenti di perusahaan: rencana produksi, nisbah kupas, dan pilihan alat ikut berubah.\n\nTiga hal yang perlu dilihat bersamaan adalah kualitas batubara, kurs, dan biaya angkut. Satu angka harga saja belum cukup untuk menyimpulkan apakah sebuah tambang masih untung.\n\nKajian lengkap berisi contoh perhitungan sederhana yang bisa dicoba dengan spreadsheet.', -26 * H, { public: true, image: '/media/batubara.webp', links: [{ label: 'Baca kajian lengkap', url: link('kajian-hba') }] });
  post('kaprop', 'kajian', 'Reklamasi dimulai sebelum penambangan', 'Rencana reklamasi yang baik ditulis bersama rencana tambangnya. Tanah pucuk dipisahkan sejak awal, disimpan dengan benar, lalu dipakai kembali untuk menutup lahan.\n\nKajian ini merangkum urutan kerjanya dan kesalahan yang sering terjadi ketika reklamasi dianggap urusan belakangan.', -6 * DAY, { public: true, image: '/media/reklamasi.webp' });
  post('kaprop', 'video', 'Video baru: apa isi satu truk tambang', 'Video pendek tentang kapasitas angkut dan jarak buang sudah tayang di TikTok HMT.', -2 * DAY, { links: [{ label: 'Tonton di TikTok', url: link('tiktok') }] });
  const pSos = post('sosmas', 'sosial', 'Kunjungan belajar ke sekolah dasar binaan', 'Kami membutuhkan 20 orang untuk mendampingi kelas sains sederhana tentang batuan dan mineral. Berangkat bersama dari kampus.', -30 * H, { public: true, image: '/media/kelas.webp', when: d(7, '08:00'), where: 'Titik kumpul gerbang depan', rsvp: { quota: 20, deadline: d(5, '20:00') } });
  post('ekstrakampus', 'kegiatan', 'Camping bersama himpunan tambang se-Bandung', 'Dua hari satu malam bersama mahasiswa tambang dari kampus lain. Biaya dan perlengkapan dijelaskan saat pertemuan pertama.', -3 * DAY, { when: d(13, '07:00'), where: 'Lembang', image: '/media/kemah.webp', rsvp: { quota: 30, deadline: d(9, '20:00') } });
  post('dkk', 'lomba', 'Lomba paper tambang berkelanjutan dibuka', 'Pendaftaran tim berisi tiga orang. Kalau butuh pembimbing, cari kategori Paper di direktori ahli.', -4 * DAY, { links: [{ label: 'Buku panduan', url: link('panduan-lomba') }] });
  post('osd', 'konser', 'OSD manggung di acara penutupan Olim KM', 'Datang lebih awal, setlist dibuka dengan lagu yang dipilih lewat komentar di bawah.', -5 * DAY, { public: true, image: '/media/konser.webp', when: d(15, '19:30'), where: 'Lapangan Campus Center', links: [{ label: 'Dengarkan di Spotify', url: link('spotify') }] });
  post('internal', 'internalisasi', 'Makan bersama dosen minggu depan', 'Isi konfirmasi di agenda supaya jumlah pesanan pas.', -12 * H);
  post('intrakampus', 'kegiatan', 'Kunjungan ke himpunan tetangga', 'Kita bertukar cerita soal cara menjalankan forum dan kaderisasi. Terbuka untuk 25 orang.', -28 * H, { when: d(8, '18:30'), where: 'Campus Center Timur', rsvp: { quota: 25, deadline: d(7, '12:00') } });
  // Berita asli, diringkas dengan kalimat sendiri dari itb.ac.id. Foto milik ITB atau panitia, dengan kredit dan link sumber.
  const berita = (divisionId: Id, hari: string, no: number, image: string, title: string, body: string, credit = 'itb.ac.id') => posts.push({ id: id('p'), divisionId, category: 'kabar', title, body, links: [{ label: 'Baca berita lengkap di itb.ac.id', url: `https://itb.ac.id/news/read/${no}/home/campus-life` }], public: true, publishAt: at(hari, '09:00'), by: staf(divisionId), angkatan: [], image: `/media/berita/${image}.webp`, credit });
  berita('kaprop', '2026-02-26', 63299, 'mining-talks', 'Mining Talks: AI dan masa depan tambang Indonesia', 'HMT-ITB mengadakan Indonesia\'s Mining Conference: Mining Talks di ITB Innovation Park pada 14 Februari 2026. Temanya otomasi dan kecerdasan buatan di industri tambang.\n\nEnam pembicara dari kalangan praktisi, akademisi, dan konsultan teknologi hadir. Acara ini bagian dari kompetisi mahasiswa tambang ISMC ke-15.', 'Panitia ISMC XV, itb.ac.id');
  berita('intrakampus', '2025-11-18', 63071, 'minerba-convex', 'Runner-up poster ilmiah di Minerba Convex 2025', 'Dua mahasiswa Teknik Pertambangan ITB meraih juara kedua lomba poster ilmiah di Minerba Convex 2025, Jakarta.\n\nPoster mereka membahas pemanfaatan logam tanah jarang dari sisa material untuk mendukung transisi energi.', 'Panitia Minerba Convex, itb.ac.id');
  berita('psda', '2025-10-16', 62943, 'karangsambung', 'Empat hari membaca batuan di Karangsambung', 'Mahasiswa Teknik Pertambangan angkatan 2023 mengikuti field camp di Karangsambung, Kebumen, pada 26 sampai 29 Agustus 2025.\n\nDi sana mereka mengamati singkapan, mengukur kedudukan batuan, dan berlatih memetakan lapangan dengan Total Station.');
  berita('dkk', '2025-10-03', 62897, 'net-zero', 'Gagasan net zero bawa tim ITB jadi runner-up paper nasional', 'Tim mahasiswa tingkat akhir Teknik Pertambangan ITB menjadi juara kedua lomba paper di Kalimantan Student Mining Competition ke-8.\n\nMereka mengusulkan ekosistem kebijakan dan pembiayaan supaya tambang bisa mencapai target net zero emission 2060.');
  berita('dkk', '2025-09-23', 62857, 'bio-shotcrete', 'Bio-shotcrete antar mahasiswa tambang juara satu', 'Mahasiswa Teknik Pertambangan ITB angkatan 2021 menjadi juara satu Student Paper Contest di Kalimantan Student Mining Competition ke-8.\n\nPaper-nya menguji lapisan penguat dinding terowongan yang dibentuk dengan bantuan mikroba.');
  berita('pmb', '2025-05-20', 62347, 'siginjai', 'Dore Bullion menang lima dari enam kategori di Siginjai', 'Tim Dore Bullion dari Teknik Pertambangan ITB pulang sebagai juara umum kedua Siginjai Mining Competition di Universitas Jambi.\n\nMereka unggul di smart competition, bench blasting, tie-in, mine planning, dan mine surveying setelah berlatih sejak Februari 2025.', 'Tim Dore Bullion, itb.ac.id');
  const rsvps: State['rsvps'] = []; crowd.slice(0, 21).forEach((m, i) => rsvps.push({ postId: pOl.id, memberId: m.id, at: iso(-7 * H + i * MIN) })); crowd.slice(10, 21).forEach((m, i) => rsvps.push({ postId: pSos.id, memberId: m.id, at: iso(-20 * H + i * MIN) }));
  const postComments: State['postComments'] = [{ id: id('pc'), postId: pA.id, memberId: crowd[3].id, body: 'Gokil. Ditunggu materinya.', at: iso(-4 * H) }, { id: id('pc'), postId: pA.id, memberId: crowd[17].id, body: 'Selamat buat timnya!', at: iso(-3 * H) }];

  const series = (base: number, vol: number, digits: number) => { let v = base; return Array.from({ length: 12 }, (_, i) => { v *= 1 + (r() - 0.5) * vol; return { at: d(i - 11, '08:00'), value: Number(v.toFixed(digits)) }; }); };
  const work = (m: Id, trackId: Id, moduleId: Id, status: 'dikumpulkan' | 'diterima' | 'revisi', note?: string) => ({ id: id('mw'), memberId: m, trackId, moduleId, link: link('tugas-modul'), status, note, at: d(-8, '20:00') });
  const tracks: State['tracks'] = ([[24, 'Perencanaan tambang terbuka', 'Desain pit, jalan angkut, dan penjadwalan'], [24, 'Pemodelan geologi', 'Basis data bor, domain, dan blok model'], [24, 'Geoteknik lereng', 'Analisis kestabilan dan pelaporan'], [25, 'Gambar teknik tambang', 'Peta, penampang, dan anotasi'], [25, 'Pengolahan data dengan Python', 'Membersihkan data dan membuat grafik'], [25, 'Sistem informasi geografis', 'Lapisan peta dan analisis spasial']] as [number, string, string][])
    .map(([a, software, about]) => ({ id: id('tr'), angkatan: a, software, about, modules: ['Antarmuka dan data masukan', 'Latihan dasar', 'Studi kasus kecil', 'Pelaporan hasil', 'Proyek akhir'].slice(0, a === 24 ? 5 : 4).map((title, i) => ({ id: id('mo'), title, month: addMonths(month, i - 2), drive: link('modul') })) }));
  const trackChoices: State['trackChoices'] = [{ memberId: 'm0', trackId: tracks[0].id, at: d(-60, '10:00') }, { memberId: m25[0].id, trackId: tracks[3].id, at: d(-60, '10:00') }];
  const moduleWorks: State['moduleWorks'] = [work('m0', tracks[0].id, tracks[0].modules[0].id, 'diterima'), work('m0', tracks[0].id, tracks[0].modules[1].id, 'revisi', 'Skala penampang belum dicantumkan.')];
  crowd.filter((m) => m.angkatan >= 24).forEach((m, i) => { const tr = tracks.filter((x) => x.angkatan === m.angkatan)[i % 3]; trackChoices.push({ memberId: m.id, trackId: tr.id, at: d(-60, '10:00') }); tr.modules.slice(0, 1 + (i % 3)).forEach((mo, j) => moduleWorks.push(work(m.id, tr.id, mo.id, j === i % 3 ? 'dikumpulkan' : 'diterima'))); });

  const N = (to: 'all' | Id[], title: string, body: string, href: string, ms: number) => ({ id: id('n'), to, title, body, href, at: iso(ms), readBy: [] as Id[] });
  return {
    version: VERSION, seededOn: t, members, divisions, assignments,
    periods: [{ id: 'p26', name: 'Periode 2026', active: false }, { id: 'p27', name: 'Periode 2027', active: true }],
    events, personal, todos, taskDone: [], confirmations, leaves, sessions, records,
    consents: [{ id: id('cs'), memberId: 'm1', purpose: 'wajah', version: '1.0', givenAt: d(-9, '10:00') }], faces: [{ memberId: 'm1', enrolledAt: d(-9, '10:02') }], gcal: {},
    docs, receipts, comments, kopriks, ratifications, opinions, adjustments: [],
    objections: [{ id: id('ob'), memberId: crowd[6].id, eventId: events.find((e) => e.title === 'Temu angkatan')!.id, metric: 'hadir', message: 'Saya hadir dan duduk dekat pintu, tetapi tercatat tidak hadir.', at: d(-1, '13:00'), status: 'menunggu' }],
    values, cards, requests, posts, postComments, rsvps, courses, tutorials,
    scholarships: [
      { id: id('bs'), title: 'Beasiswa prestasi semester genap', provider: 'Yayasan Contoh Mineral', deadline: d(12, '23:59'), description: 'Untuk mahasiswa semester 3 sampai 7 yang aktif berorganisasi. Siapkan transkrip dan esai satu halaman.', url: link('beasiswa-prestasi') },
      { id: id('bs'), title: 'Bantuan biaya hidup', provider: 'Ikatan alumni (contoh)', deadline: d(20, '23:59'), description: 'Bantuan satu semester. Pendaftaran dibantu Kesra dan datanya dirahasiakan.', url: link('bantuan-hidup') }],
    pinned: [
      { id: id('pl'), divisionId: 'kesra', label: 'EduLink', description: 'Kumpulan bank soal dan catatan kuliah per angkatan', url: link('edulink') },
      { id: id('pl'), divisionId: 'kesra', label: 'Form bantuan akademik', description: 'Minta tutor tambahan atau pendampingan', url: link('bantuan-akademik') },
      { id: id('pl'), divisionId: 'osd', label: 'OSD di Spotify', description: 'Rilisan dan daftar putar latihan', url: link('spotify') }],
    inventory: [['Bola futsal', 6, 4, 'Dua sedang dipakai latihan'], ['Rompi tim', 24, 24, ''], ['Net voli', 2, 1, 'Satu perlu diperbaiki'], ['Raket bulu tangkis', 8, 5, ''], ['Papan catur', 4, 4, '']].map(([name, total, available, note]) => ({ id: id('iv'), name: name as string, total: total as number, available: available as number, note: note as string })),
    news: [['Produksi batubara nasional dan target tahun depan', 'Portal berita (contoh)', -5 * H], ['Perkembangan hilirisasi nikel', 'Majalah industri (contoh)', -22 * H], ['Aturan baru keselamatan kerja di tambang bawah tanah', 'Siaran pers (contoh)', -2 * DAY]].map(([title, source, ms]) => ({ id: id('nw'), title: title as string, source: source as string, url: link('berita'), at: iso(ms as number) })),
    indicators: [
      { id: 'hba', name: 'HBA', unit: 'US$/ton', values: series(112, 0.03, 2), note: 'Harga batubara acuan' }, { id: 'ici', name: 'ICI 4', unit: 'US$/ton', values: series(52, 0.03, 2), note: 'Indonesian Coal Index' },
      { id: 'emas', name: 'Emas', unit: 'Rp/gram', values: series(1950000, 0.015, 0), note: 'Logam mulia' }, { id: 'usd', name: 'Dolar', unit: 'Rp', values: series(16300, 0.008, 0), note: 'Kurs tengah' },
      { id: 'idx', name: 'Indeks batubara', unit: 'poin', values: series(2400, 0.025, 0), note: 'Saham sektor batubara' }],
    tracks, trackChoices, moduleWorks,
    experts: [['Studi kasus', 'Analisis bisnis dan penyusunan slide deck'], ['Paper', 'Metodologi dan penulisan ilmiah'], ['Paper', 'Pengolahan data geostatistik'], ['Desain tambang', 'Desain pit dan penjadwalan']].map(([categories, skills], i) => ({ id: id('ex'), name: ang(22)[i + 10].name, angkatan: 22, categories, skills, portfolio: link('portofolio'), contact: ang(22)[i + 10].phone, consent: true })),
    lombaRefs: [{ id: id('lr'), title: 'Contoh slide deck juara studi kasus', category: 'Studi kasus', description: 'Susunan 12 halaman dari masalah sampai angka.', url: link('contoh-salindia') }, { id: id('lr'), title: 'Kerangka paper tiga bagian', category: 'Paper', description: 'Dipakai tim HMT tahun lalu.', url: link('kerangka-paper') }],
    sops: [
      { id: id('so'), divisionId: 'intrakampus', title: 'Cara menghubungi dosen', body: 'Perkenalkan nama, NIM, dan angkatan di kalimat pertama.\nTulis keperluan dalam satu kalimat.\nTawarkan dua pilihan waktu.\nKirim pada jam kerja dan ucapkan terima kasih setelah dibalas.', updatedAt: d(-30, '10:00') },
      { id: id('so'), divisionId: 'intrakampus', title: 'Meminjam ruang kampus', body: 'Cek ketersediaan ruang paling lambat tujuh hari sebelum acara.\nSiapkan surat dari Sekjen.\nSerahkan salinan surat ke pengelola gedung.', updatedAt: d(-40, '10:00') },
      { id: id('so'), divisionId: 'yb', title: 'Meminta desain', body: 'Isi form permintaan desain paling lambat lima hari kerja sebelum deadline.\nSertakan teks final, ukuran, dan contoh gaya.\nRevisi maksimal dua kali untuk setiap permintaan.', updatedAt: d(-35, '10:00') }],
    alumni: [
      { id: id('al'), name: 'Prasetyo Adiwangsa', angkatan: 2, institution: 'Perusahaan batubara (contoh)', role: 'Kepala teknik tambang', story: 'Tahun pertama bekerja saya habiskan di lapangan, bukan di depan komputer. Dari situ saya belajar bahwa desain yang bagus harus bisa dijelaskan kepada operator alat.', message: 'Rajin bertanya ke orang lapangan. Mereka tahu hal yang tidak tertulis di buku.', consent: true, public: true },
      { id: id('al'), name: 'Ratih Kusumawardani', angkatan: 8, institution: 'Konsultan geoteknik (contoh)', role: 'Insinyur geoteknik senior', story: 'Saya sempat ragu memilih geoteknik karena merasa tidak kuat di matematika. Ternyata yang paling menentukan adalah ketelitian mencatat kondisi lereng setiap hari.', message: 'Kemampuan menulis laporan akan dipakai seumur karier.', consent: true, public: true },
      { id: id('al'), name: 'Hendra Wicaksana', angkatan: 12, institution: 'Perusahaan rintisan data tambang (contoh)', role: 'Pendiri', story: 'Ide usaha saya muncul dari tugas himpunan: mengumpulkan data presensi yang tersebar di banyak file. Masalah yang sama ternyata ada di tambang.', message: 'Kerjakan masalah kecil di sekitarmu sampai tuntas.', consent: true, public: true }],
    catalog: [
      { id: id('ct'), name: 'Jaket himpunan', price: 285000, variants: 'S, M, L, XL, XXL', description: 'Kanvas tebal dengan bordir lambang di dada kiri.', color: '#99000D', image: '/media/jaket.webp', public: true, preorder: 'Pre-order dibuka sampai akhir bulan' },
      { id: id('ct'), name: 'Kaus Yudha Bumi', price: 95000, variants: 'S, M, L, XL', description: 'Katun 24s, sablon depan dan belakang.', color: '#0E367C', image: '/media/kaus.webp', public: true, preorder: 'Tersedia' },
      { id: id('ct'), name: 'Topi lapangan', price: 65000, variants: 'Satu ukuran', description: 'Bahan ringan dengan tali yang bisa diatur.', color: '#E9E1B9', image: '/media/topi.webp', public: true, preorder: 'Tersedia' },
      { id: id('ct'), name: 'Tumbler', price: 80000, variants: '500 ml', description: 'Baja tahan karat, menjaga suhu sekitar enam jam.', color: '#F0781C', image: '/media/tumbler.webp', public: true, preorder: 'Sisa sedikit' }],
    campaigns: [{ id: id('dn'), title: 'Kurban bersama HMT', description: 'Dana dikumpulkan dari anggota dan alumni, lalu disalurkan ke desa binaan.', target: 24000000, unit: 'Rp', deadline: d(40, '20:00'), public: true, contact: members.find((m) => m.id === kadiv('sosmas'))!.phone, entries: [{ id: id('de'), at: d(-9, '10:00'), amount: 6500000, note: 'Angkatan 22 dan 23' }, { id: id('de'), at: d(-4, '10:00'), amount: 4800000, note: 'Alumni' }, { id: id('de'), at: d(-1, '10:00'), amount: 2350000, note: 'Angkatan 24 dan 25' }] }],
    practices: [{ id: id('pr'), title: 'Latihan rutin', start: d(2, '20:00'), location: 'Sekretariat HMT', note: 'Bawa instrumen sendiri' }, { id: id('pr'), title: 'Gladi bersih penutupan Olim KM', start: d(14, '19:00'), location: 'Campus Center', note: '' }],
    magazines: [{ id: id('mg'), title: 'Mineria', year: t.slice(0, 4), about: 'Laporan kegiatan setahun, wawancara alumni, dan kajian pilihan.', url: link('mineria'), public: true }, { id: id('mg'), title: 'Mineria', year: String(Number(t.slice(0, 4)) - 1), about: 'Edisi tentang perubahan cara kerja di tambang terbuka.', url: link('mineria-lalu'), public: true }],
    aspirations: [
      { id: id('as'), period: month, type: 'bulanan', body: 'Mohon jadwal kegiatan malam tidak menumpuk di minggu yang sama dengan praktikum.', status: 'dibahas', response: 'Sudah disampaikan ke Sekjen. Jadwal bulan depan dibagi per minggu.', date: addDays(t, -6) },
      { id: id('as'), period: month, type: 'isu', issue: 'Jam buka gedung kuliah', memberId: crowd[9].id, body: 'Gedung ditutup terlalu cepat untuk kerja kelompok.', status: 'masuk', date: addDays(t, -2) }],
    aspirationDone: { [month]: crowd.slice(0, 48).map((m) => m.id) },
    senatorAgendas: [{ id: id('sa'), title: 'Sidang umum kongres', date: addDays(t, -11), representative: members.find((m) => m.id === staf('senator'))!.name, result: 'Pembahasan anggaran kegiatan kampus. HMT meminta rincian dana untuk Olim KM.' }, { id: id('sa'), title: 'Dengar pendapat fasilitas kampus', date: addDays(t, 5), representative: members.find((m) => m.id === kadiv('senator'))!.name, result: '' }],
    finances: [-2, -1].map((k, i) => ({ id: id('fn'), month: addMonths(month, k), opening: 18250000 + i * 1330000, income: [{ label: 'Iuran anggota', amount: 4200000 }, { label: 'Penjualan merchandise', amount: 1850000 + i * 400000 }], expense: [{ label: 'Forum massa', amount: 1650000 }, { label: 'Kegiatan Sosmas', amount: 2100000 - i * 300000 }, { label: 'Perlengkapan sekretariat', amount: 970000 }], note: `Laporan ${fmtMonth(addMonths(month, k))}. Bukti transaksi bisa dilihat di Bendahara.` })),
    awards: [{ id: id('aw'), kind: 'best-staff', month: addMonths(month, -1), memberId: staf('kesra'), note: 'Merapikan pusat tutorial untuk semua mata kuliah dalam dua minggu.' }, { id: id('aw'), kind: 'paling-hmt', month: addMonths(month, -1), memberId: crowd[14].id, note: 'Hadir di semua forum dan selalu pulang paling akhir untuk membereskan slot.' }, { id: id('aw'), kind: 'keseimbangan', month: addMonths(month, -1), memberId: crowd[2].id, note: 'Nilai akademik naik sambil memimpin satu kepanitiaan.' }, { id: id('aw'), kind: 'lomba', month, memberId: crowd[0].id, note: 'Juara dua lomba studi kasus pertambangan.' }],
    wishes: [{ id: id('ws'), memberId: 'm47', from: crowd[5].id, body: 'Habede boss, sehat selalu!', at: iso(-2 * H) }],
    notifs: [
      N('all', 'Presensi dibuka', 'Pengesahan pedoman dan tata tertib. Agenda ini memakai foto.', `/presensi/${sPhoto.id}`, -25 * MIN),
      N('all', 'Konfirmasi kehadiran dibuka', 'Forum massa bulanan. Isi sebelum ditutup.', `/agenda/${forum.id}`, -2 * DAY),
      N('all', 'Revisi dokumen terbit', 'Grand Design Kaderisasi 2027 versi 2. Baca bagian yang berubah.', '/hmt/dokumen/doc-gdk', -2 * DAY + H),
      N('all', 'Dokumen baru wajib dibaca', 'Penanaman Nilai Profil Alumni Ideal', '/hmt/dokumen/doc-nilai', -DAY)],
    audits: [{ id: id('au'), at: d(-60, '10:00'), by: supers[0].id, action: 'Membuka periode', object: 'Periode 2027', after: 'aktif' }, { id: id('au'), at: d(-2, '10:00'), by: kadiv('pab'), action: 'Menerbitkan versi dokumen', object: 'Grand Design Kaderisasi 2027', before: 'versi 1', after: 'versi 2' }, { id: id('au'), at: iso(-25 * MIN), by: staf('sekjen'), action: 'Membuka presensi', object: tonight.title }],
    settings: { score: { weights: { hadir: { kuorum: 10, nonkuorum: 6, rapat: 5 }, pendapat: { kuorum: 4, nonkuorum: 3, rapat: 2 } }, minimum: 60, showMinimum: false }, minReadSeconds: 0, photoDays: 30, places: [AULA, { label: 'Kampus Jatinangor', lat: -6.9297, lng: 107.7689, radius: 200 }],
      contacts: [{ key: 'kesra', label: 'Bantuan kesejahteraan', phone: members.find((m) => m.id === kadiv('kesra'))!.phone }, { key: 'pmb', label: 'Inventaris PMB', phone: members.find((m) => m.id === kadiv('pmb'))!.phone }, { key: 'bu', label: 'Pesan merchandise', phone: members.find((m) => m.id === kadiv('bu'))!.phone }] },
    popup: { on: false, title: 'Judul pengumuman', body: 'Isi singkat yang perlu dilihat semua anggota.', at: d(-1, '08:00') },
  };
}

/** Akun pada halaman "Mode demo: pilih akun". */
export function demoAccounts(s: State) {
  const by = (role: RoleKey, divisionId?: Id) => s.assignments.filter((a) => a.role === role && (!divisionId || a.divisionId === divisionId) && !a.revokedAt).map((a) => a.memberId);
  const pair = (v: Id) => [...by('kadiv', v).slice(0, 1), ...by('staf', v).slice(0, 1)];
  return [
    { key: 'anggota', title: 'Non-pengurus', menus: 'Agenda, dokumen, presensi, rapor sendiri', ids: ['m0', 'm1', 'm45', 'm115'] },
    { key: 'sekjen', title: 'Sekjen', menus: 'Jadwal himpunan, konfirmasi, sesi presensi', ids: pair('sekjen') },
    { key: 'pab', title: 'PAB', menus: 'Dokumen wajib baca, koprik, pengesahan', ids: pair('pab') },
    { key: 'msda', title: 'MSDA', menus: 'Nilai kinerja, keberatan, malam jamer', ids: pair('msda') },
    { key: 'psda', title: 'PSDA', menus: 'Nilai diri bulanan, dokumen nilai', ids: pair('psda') },
    { key: 'kesra', title: 'Kesra', menus: 'Jadwal kuliah, tugas, tutor, beasiswa', ids: pair('kesra') },
    { key: 'yb', title: 'Biro Yudha Bumi', menus: 'Papan desain, kabar, majalah', ids: pair('yb') },
    { key: 'divisi', title: 'Divisi lain', menus: 'Konten, papan tugas, dan data divisinya', ids: ['kaprop', 'dpkk', 'dkk', 'pmb', 'sosmas', 'bu', 'senator', 'bendahara', 'internal', 'intrakampus', 'ekstrakampus', 'osd'].flatMap((v) => by('kadiv', v).slice(0, 1)) },
    { key: 'kabid', title: 'Kepala bidang', menus: 'Kinerja staf di bidangnya, notifikasi izin', ids: by('kabid').slice(0, 4) },
    { key: 'pimpinan', title: 'Kahim dan Ring 0', menus: 'Rekap semua divisi', ids: [...by('kahim'), ...by('ring0').slice(0, 1)] },
    { key: 'admin', title: 'Super Admin', menus: 'Akun, peran, pengaturan, log', ids: by('superadmin') },
  ];
}
