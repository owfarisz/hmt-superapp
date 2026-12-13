import { beforeEach, describe, expect, test } from 'vitest';
import * as A from '@/lib/actions';
import { seed, demoAccounts } from '@/lib/seed';
import { can, canSeePhoto, canSeeScore, canSeeValues, leaveAudience } from '@/lib/permissions';
import { agenda, allSummaries, currentVersion, docStage, readers, recordOf, scoreRows, search, sessionStats, summary, postsFor } from '@/lib/selectors';
import { addDays, dateKey, nowIso, monthKey } from '@/lib/time';
import type { Id, State } from '@/lib/types';

let s: State; const acc = (k: string, i = 0) => demoAccounts(s).find((g) => g.key === k)!.ids[i];
const role = (r: string, d?: string) => s.assignments.find((a) => a.role === r && (!d || a.divisionId === d))!.memberId;
beforeEach(() => { s = seed(); });
const photoSession = () => s.sessions.find((x) => !x.closedAt && x.photoRequired)!;

describe('hak akses', () => {
  test('anggota biasa ditolak di semua aksi pengurus', () => {
    const m = 'm0'; const e = s.events.find((x) => x.title === 'Forum massa bulanan' && x.confirm)!;
    const calls: (() => unknown)[] = [
      () => A.openSession(s, m, e.id, { photoRequired: false }), () => A.publishDoc(s, m, { divisionId: 'pab', title: 'x', summary: 'x', mandatory: true, pages: [['a']], fileName: 'a' }), () => A.savePost(s, m, { divisionId: 'pab', category: 'kabar', title: 'x', body: 'x', links: [], public: true, publishAt: nowIso(), angkatan: [] }),
      () => A.grantRole(s, m, { memberId: m, role: 'superadmin' }), () => A.adjustScore(s, m, { eventId: s.events[0].id, memberId: m, metric: 'hadir', value: 1, reason: 'x' }), () => A.saveValues(s, m, m, monthKey(), {}, ''), () => A.importMembers(s, m, [{ name: 'a', nim: '1', angkatan: 25, email: 'a' }]),
      () => A.saveSettings(s, m, { minReadSeconds: 1 }), () => A.saveItem(s, m, 'catalog', { name: 'x' }), () => A.setIndicator(s, m, 'hba', 1), () => A.ratify(s, m, s.ratifications[0].id, {}), () => A.setAttendance(s, m, photoSession().id, m, 'hadir', 'x'), () => A.closeSession(s, m, photoSession().id), () => A.setCapability(s, m, 'pab', 'score.manage', true), () => A.moveCard(s, m, s.cards[0].id, 'done'),
    ];
    for (const c of calls) expect(c).toThrow(/izin|Kadiv/);
  });
  test('Super Admin tidak melihat nilai, nilai diri, dan foto wajah orang lain', () => {
    const a = acc('admin'); expect(canSeeScore(s, a, 'm0')).toBe(false); expect(canSeeValues(s, a, 'm0')).toBe(false); expect(canSeePhoto(s, a, 'm0')).toBe(false); expect(can(s, a, 'role.manage')).toBe(true);
  });
  test('nilai hanya untuk pemilik, MSDA, dan Kabid atas stafnya', () => {
    expect(canSeeScore(s, 'm0', 'm0')).toBe(true); expect(canSeeScore(s, 'm1', 'm0')).toBe(false); expect(canSeeScore(s, role('staf', 'msda'), 'm0')).toBe(true);
    const kabid = s.assignments.find((a) => a.role === 'kabid' && a.bidang === 'pengembangan')!.memberId;
    expect(canSeeScore(s, kabid, role('staf', 'pab'))).toBe(true); expect(canSeeScore(s, kabid, role('staf', 'pmb'))).toBe(false); expect(canSeeScore(s, role('kahim'), 'm0')).toBe(false);
  });
  test('Kadiv hanya mengubah divisinya', () => {
    const k = role('kadiv', 'pmb'); expect(can(s, k, 'module.manage', 'pmb')).toBe(true); expect(can(s, k, 'module.manage', 'sosmas')).toBe(false); expect(can(s, k, 'event.manage')).toBe(false); expect(can(s, role('kadiv', 'psda'), 'document.publish', 'pab')).toBe(false);
  });
  test('peran yang dicabut langsung kehilangan akses', () => { const st = role('staf', 'sekjen'); expect(can(s, st, 'event.manage')).toBe(true); A.revokeRole(s, acc('admin'), s.assignments.find((a) => a.memberId === st)!.id); expect(can(s, st, 'event.manage')).toBe(false); });
  test('Kadiv menambah magang lewat NIM', () => { const nim = s.members.find((m) => m.id === 'm0')!.nim; const r = A.addInterns(s, role('kadiv', 'dkk'), 'dkk', [nim, '999']); expect(r).toEqual({ added: 1, missing: ['999'] }); expect(can(s, 'm0', 'module.manage', 'dkk')).toBe(true); expect(() => A.addInterns(s, role('kadiv', 'dkk'), 'pab', [nim])).toThrow(); });
  test('Super Admin terakhir tidak bisa dicabut', () => { const a = s.assignments.filter((x) => x.role === 'superadmin'); A.revokeRole(s, a[0].memberId, a[1].id); expect(() => A.revokeRole(s, a[0].memberId, a[0].id)).toThrow(/minimal satu/); });
});

describe('jadwal', () => {
  test('K1 tidak melihat jadwal K2', () => { const t = dateKey(); const of = (id: Id) => agenda(s, id, t, addDays(t, 6)).filter((x) => x.source === 'kuliah').map((x) => s.events.find((e) => e.id === x.eventId)!.target.kelas); expect(of('m0')).not.toContain('K2'); expect(of('m1')).not.toContain('K1'); });
  test('jadwal pribadi hanya bisa diubah pemiliknya', () => { const p = s.personal.find((x) => x.memberId === 'm0')!; expect(() => A.deletePersonal(s, 'm1', p.id)).toThrow(); });
});

describe('konfirmasi dan izin', () => {
  const forum = () => s.events.find((x) => x.title === 'Forum massa bulanan' && x.confirm)!;
  test('izin wajib beralasan dan memberi tahu Kadiv, Kabid, ring 0, dan Kahim', () => {
    const st = role('staf', 'pab'); expect(() => A.confirm(s, st, forum().id, 'izin', ' ')).toThrow(/Alasan/); A.confirm(s, st, forum().id, 'izin', 'Sakit');
    const to = leaveAudience(s, s.members.find((m) => m.id === st)!); expect(to).toContain(role('kadiv', 'pab')); expect(to).toContain(role('kahim')); expect(to).toContain(role('ring0')); expect(to).toContain(s.assignments.find((a) => a.role === 'kabid' && a.bidang === 'pengembangan')!.memberId); expect(to).not.toContain(role('kadiv', 'pmb')); expect(s.notifs.at(-1)!.to).toEqual(to);
  });
  test('ditolak setelah ditutup', () => { forum().confirm!.closesAt = new Date(Date.now() - 1).toISOString(); expect(() => A.confirm(s, 'm0', forum().id, 'hadir')).toThrow(/ditutup/); });
});

describe('presensi', () => {
  test('satu presensi per sesi, dan ditolak setelah ditutup', () => { const x = s.sessions.find((q) => !q.closedAt && !q.photoRequired)!; expect(A.checkIn(s, 'm0', x.id)).toBe('hadir'); expect(() => A.checkIn(s, 'm0', x.id)).toThrow(/sudah/); A.closeSession(s, role('staf', 'sekjen'), x.id); expect(() => A.checkIn(s, 'm2', x.id)).toThrow(/ditutup/); });
  test('foto butuh persetujuan; penarikan menghapus data wajah', () => {
    const x = photoSession(); const p = { photo: 'data:,', face: 'cocok' as const, distance: 10, accuracy: 10 }; expect(() => A.checkIn(s, 'm0', x.id, p)).toThrow(/Daftarkan/); expect(() => A.enrollFace(s, 'm0')).toThrow(/Setujui/);
    A.giveConsent(s, 'm0', 'wajah'); A.enrollFace(s, 'm0'); expect(A.checkIn(s, 'm0', x.id, p)).toBe('hadir'); expect(recordOf(s, x.id, 'm0')!.photo).toBeTruthy(); A.withdrawFace(s, 'm0'); expect(s.faces.some((f) => f.memberId === 'm0')).toBe(false); expect(recordOf(s, x.id, 'm0')!.photo).toBeUndefined(); expect(recordOf(s, x.id, 'm0')!.status).toBe('hadir');
  });
  test('di luar radius masuk antrean tinjauan dan koreksi tercatat', () => { const x = photoSession(); expect(A.checkIn(s, 'm1', x.id, { photo: 'd', face: 'cocok', distance: 900, accuracy: 10 })).toBe('ditinjau'); expect(() => A.setAttendance(s, role('staf', 'sekjen'), x.id, 'm1', 'hadir', '')).toThrow(/Alasan/); A.setAttendance(s, role('staf', 'sekjen'), x.id, 'm1', 'hadir', 'Terlihat di lokasi'); const r = recordOf(s, x.id, 'm1')!; expect(r.corrections).toHaveLength(1); expect(s.audits.at(-1)).toMatchObject({ before: 'ditinjau', after: 'hadir', reason: 'Terlihat di lokasi' }); });
  test('pembukaan foto oleh petugas dicatat', () => { const r = s.records.find((q) => q.status === 'ditinjau')!; const n = s.audits.length; A.viewPhoto(s, role('staf', 'sekjen'), r.id); expect(s.audits).toHaveLength(n + 1); expect(() => A.viewPhoto(s, acc('admin'), r.id)).toThrow(); });
  test('kode di lokasi', () => { const x = s.sessions.find((q) => !q.closedAt && !q.photoRequired)!; x.code = 'TAMBANG'; expect(() => A.checkIn(s, 'm0', x.id, { code: 'salah' })).toThrow(/Kode/); expect(A.checkIn(s, 'm0', x.id, { code: ' tambang ' })).toBe('hadir'); });
});

describe('dokumen sampai pengesahan', () => {
  const gdk = () => s.docs[0]; const readAll = (id: Id) => { const v = currentVersion(gdk()); v.pages.forEach((_, i) => A.markSeen(s, id, v.id, i)); A.markRead(s, id, v.id, true); };
  test('tidak bisa ditandai sebelum semua halaman tampil, dan revisi harus dipahami', () => { const v = currentVersion(gdk()); A.markSeen(s, 'm0', v.id, 0); expect(() => A.markRead(s, 'm0', v.id, true)).toThrow(/Gulir/); v.pages.forEach((_, i) => A.markSeen(s, 'm0', v.id, i)); expect(() => A.markRead(s, 'm0', v.id, false)).toThrow(/paham revisi/); });
  test('koprik terkunci sampai ambang, atau dibuka manual dengan alasan', () => { const k = s.kopriks.find((x) => x.status === 'dijadwalkan')!, pab = role('kadiv', 'pab'); expect(() => A.startKoprik(s, pab, k.id)).toThrow(/ambang/); readAll('m0'); expect(readers(s, k.versionId)).toBe(71); expect(s.notifs.at(-1)!.title).toBe('Koprik siap dimulai'); A.startKoprik(s, pab, k.id); expect(docStage(s, gdk())).toBe('koprik'); expect(k.override).toBeUndefined(); });
  test('versi baru mereset pembaca, versi lama tetap ada', () => { const n = s.comments.length; A.publishRevision(s, role('kadiv', 'pab'), gdk().id, { pages: [['a']], fileName: 'v3.pdf', changeNote: 'Ringkas' }); expect(currentVersion(gdk()).no).toBe(3); expect(readers(s, currentVersion(gdk()).id)).toBe(0); expect(gdk().versions).toHaveLength(3); expect(s.comments).toHaveLength(n); });
  test('n dikunci saat terbit', () => { const before = currentVersion(gdk()).threshold; A.importMembers(s, acc('admin'), [{ name: 'Baru', nim: '12125999', angkatan: 25, email: 'b@c.id' }, { name: 'Baru2', nim: '12125998', angkatan: 25, email: 'b2@c.id' }]); expect(currentVersion(gdk()).threshold).toBe(before); });
  test('pengesahan butuh kuorum dan menyimpan jumlah hadir', () => {
    const r = s.ratifications[0], a = role('kadiv', 'pab'), ses = photoSession(); const res = Object.fromEntries(r.items.map((i) => [i.documentId, 'sah' as const])); expect(() => A.ratify(s, a, r.id, res)).toThrow(/Kuorum/);
    const st = sessionStats(s, ses.id); for (const m of st.wajib.filter((x) => !recordOf(s, ses.id, x.id)).slice(0, st.quorum - st.hadir)) A.setAttendance(s, role('staf', 'sekjen'), ses.id, m.id, 'hadir', 'Dicatat petugas'); A.ratify(s, a, r.id, res); expect(r.present).toBe(71); expect(docStage(s, s.docs.find((d) => d.id === 'doc-forum')!)).toBe('sah');
  });
  test('koprik minimal satu hari setelah upload', () => { const id = A.publishDoc(s, role('kadiv', 'psda'), { divisionId: 'psda', title: 'Baru', summary: 'x', mandatory: true, pages: [['a']], fileName: 'a.pdf' }); expect(() => A.scheduleKoprik(s, role('kadiv', 'psda'), id, nowIso(), 'zoom.us/j/1')).toThrow(/satu hari/); });
});

describe('rapor', () => {
  test('perhitungan massal sama dengan perhitungan satu orang', () => { const all = allSummaries(s); for (const id of ['m0', 'm20', role('staf', 'pab')]) { const one = summary(scoreRows(s, id)), b = all.find((x) => x.member.id === id)!; expect([b.hadir, b.total, b.pendapat, b.points]).toEqual([one.hadir, one.total, one.pendapat, one.points]); } });
  test('koreksi menyimpan nilai lama, pelaku, dan alasan', () => { const row = scoreRows(s, 'm0')[0], msda = role('staf', 'msda'), v = row.hadir ? 0 : 1; A.adjustScore(s, msda, { eventId: row.event.id, memberId: 'm0', metric: 'hadir', value: v, reason: 'Salah catat' }); expect(s.adjustments.at(-1)).toMatchObject({ old: row.hadir, value: v, by: msda, reason: 'Salah catat' }); expect(scoreRows(s, 'm0')[0].hadir).toBe(v); });
  test('keberatan yang diterima mengoreksi data', () => { const o = s.objections[0]; A.answerObjection(s, role('staf', 'msda'), o.id, true, 'Ada di foto dokumentasi'); expect(scoreRows(s, o.memberId).find((r) => r.event.id === o.eventId)!.hadir).toBe(1); });
});

test('Kanban: revisi kembali dengan catatan, hanya Kadiv yang menyelesaikan', () => { const c = s.cards.find((x) => x.divisionId === 'pab' && x.status === 'review')!, k = role('kadiv', 'pab'); expect(() => A.moveCard(s, role('staf', 'pab'), c.id, 'done')).toThrow(); expect(() => A.moveCard(s, k, c.id, 'ongoing')).toThrow(/Catatan/); A.moveCard(s, k, c.id, 'ongoing', 'Angka belum cocok'); expect(c.revisions).toBe(1); A.moveCard(s, role('staf', 'pab'), c.id, 'review'); A.moveCard(s, k, c.id, 'done'); expect(c.doneAt).toBeTruthy(); });
test('permintaan desain menjadi kartu dan pemesan diberi tahu', () => { A.requestDesign(s, 'm0', { divisionId: 'pmb', format: 'Poster', title: 'Poster futsal', size: 'A3', copy: 'Ayo main', references: '', deadline: new Date(Date.now() + 9e8).toISOString() }); const c = s.cards.at(-1)!; expect(c).toMatchObject({ divisionId: 'yb', status: 'unassigned' }); A.moveCard(s, role('staf', 'yb'), c.id, 'ongoing'); expect(s.notifs.at(-1)!.to).toEqual(['m0']); });
test('RSVP menghormati kuota', () => { const p = s.posts.find((x) => x.rsvp && x.divisionId === 'pmb')!; p.rsvp!.quota = s.rsvps.filter((r) => r.postId === p.id).length + 1; A.toggleRsvp(s, 'm0', p.id); expect(() => A.toggleRsvp(s, 'm1', p.id)).toThrow(/penuh/); A.toggleRsvp(s, 'm0', p.id); A.toggleRsvp(s, 'm1', p.id); });
test('aspirasi anonim tidak menyimpan identitas', () => { const n = [s.audits.length, s.notifs.length]; A.sendAspiration(s, 'm0', { type: 'isu', issue: 'Parkir', body: 'Parkir penuh', anonymous: true }); expect(JSON.stringify(s.aspirations.at(-1))).not.toContain('m0'); expect([s.audits.length, s.notifs.length]).toEqual(n); A.sendAspiration(s, 'm0', { type: 'bulanan', body: 'a', anonymous: true }); expect(() => A.sendAspiration(s, 'm0', { type: 'bulanan', body: 'b', anonymous: true })).toThrow(/sudah/); });
test('tamu hanya melihat kabar publik, dan pencarian tidak membocorkan NIM tertutup', () => { expect(postsFor(s, null).every((p) => p.public)).toBe(true); const m = s.members.find((x) => !x.visibility.nim && x.id !== 'm0')!; expect(search(s, 'm0', m.nim)).toEqual([]); expect(search(s, 'm0', m.name).some((h) => h.type === 'Anggota')).toBe(true); });
test('link berbahaya ditolak', () => { expect(() => A.saveItem(s, role('kadiv', 'kaprop'), 'news', { title: 'x', url: 'javascript:alert(1)' })).toThrow(/alamat web/); });

describe('perbaikan', () => {
  const sek = () => role('staf', 'sekjen');
  const isi = (x: Partial<State['posts'][0]> = {}) => ({ divisionId: 'yb', category: 'kabar' as const, title: 'Uji', body: 'Isi', links: [], public: true, publishAt: nowIso(), angkatan: [], ...x });
  test('agenda yang dipakai pengesahan tidak bisa dihapus sebelum pengesahannya dibatalkan', () => {
    const r = s.ratifications.find((x) => !x.at)!; s.sessions = s.sessions.filter((x) => x.eventId !== r.eventId);
    expect(() => A.deleteEvent(s, sek(), r.eventId)).toThrow(/pengesahan/); A.cancelRatification(s, sek(), r.id); A.deleteEvent(s, sek(), r.eventId);
    expect(s.confirmations.some((x) => x.eventId === r.eventId)).toBe(false); expect(s.notifs.some((n) => n.href.endsWith(`/${r.eventId}`))).toBe(false);
  });
  test('kabar terjadwal baru memberi tahu anggota saat waktunya tiba', () => {
    const a = role('kadiv', 'yb'), n = s.notifs.length; const id = A.savePost(s, a, isi({ publishAt: new Date(Date.now() + 60_000).toISOString() })); expect(s.notifs).toHaveLength(n); A.releasePosts(s); expect(s.notifs).toHaveLength(n);
    s.posts.find((p) => p.id === id)!.publishAt = new Date(Date.now() - 1).toISOString(); A.releasePosts(s); A.releasePosts(s); expect(s.notifs).toHaveLength(n + 1);
  });
  test('gambar kabar hanya dari sumber yang aman', () => { const a = role('kadiv', 'yb'); expect(() => A.savePost(s, a, isi({ image: 'javascript:alert(1)' }))).toThrow(); expect(() => A.savePost(s, a, isi({ image: 'data:text/html;base64,AAAA' }))).toThrow(); A.savePost(s, a, isi({ image: 'data:image/jpeg;base64,AAAA' })); });
  test('pop-up hanya diubah Biro Yudha Bumi dan Super Admin', () => { const p = { on: true, title: 'Halo', body: 'Isi' }; expect(s.popup.on).toBe(false); expect(() => A.savePopup(s, role('kadiv', 'sosmas'), p)).toThrow(/izin|Kadiv/); A.savePopup(s, role('kadiv', 'yb'), p); expect(s.popup.on).toBe(true); });
  test('import anggota tidak mengarang tanggal lahir', () => { A.importMembers(s, acc('admin'), [{ name: 'Uji Coba', nim: '12126999', angkatan: 26, email: 'uji@example.com' }]); expect(s.members.at(-1)!.birth).toBe(''); });
});
