import type { Aspiration, AttStatus, Popup, Card, CardStatus, DesignRequest, EventSource, FaceOutcome, HEvent, Id, Metric, Perm, Post, RecurException, RoleKey, Settings, State, VisibleField, BidangId, Member, Session } from './types';
import { can, canSeePhoto, isLeader, leaveAudience, rolesOf, ROLE_LABEL, PERM_LABEL, divisionsOf } from './permissions';
import { kelasFromNim, photoVerdict, quorum, safeUrl, valuesFor, windowState } from './rules';
import { currentVersion, divName, docStage, isFor, memberOf, nameOf, readers, receiptOf, recordOf, required, sessionStats, versionById, youngest, scoreRows } from './selectors';
import { DAY, dateKey, fmtDateTime, monthKey, nowIso } from './time';
import { UserError } from './store';
import { kosinus, putusan } from './wajah';
import type { IcsItem } from './ics';

const uid = () => crypto.randomUUID().slice(0, 12);
const need = (ok: unknown, msg = 'Akunmu tidak punya izin untuk melakukan ini.') => { if (!ok) throw new UserError(msg); };
const perm = (s: State, a: Id, p: Perm, div?: Id) => need(can(s, a, p, div), `Akunmu tidak punya izin: ${PERM_LABEL[p].toLowerCase()}.`);
const text = (v: string, label: string, max = 4000) => { const t = v.trim(); need(t, `${label} belum diisi.`); need(t.length <= max, `${label} terlalu panjang.`); return t; };
const url = (v: string, label = 'Link') => { if (!v.trim()) return ''; const u = safeUrl(v); need(u, `${label} harus berupa alamat web, misalnya drive.google.com/...`); return u!; };
const find = <T extends { id: Id }>(list: T[], id: Id, label: string): T => { const x = list.find((q) => q.id === id); need(x, `${label} tidak ditemukan.`); return x!; };
const log = (s: State, by: Id | 'sistem', action: string, object: string, x: { before?: string; after?: string; reason?: string } = {}) => { s.audits.push({ id: uid(), at: nowIso(), by, action, object, ...x }); };
const notify = (s: State, to: 'all' | Id[], title: string, body: string, href: string) => { if (to === 'all' || to.length) s.notifs.push({ id: uid(), to, title, body, href, at: nowIso(), readBy: [] }); };
const audience = (s: State, e: HEvent): 'all' | Id[] => (!e.target.angkatan.length && !e.target.kelas && !e.target.divisionId ? 'all' : required(s, e).map((m) => m.id));

// ── Jadwal dan to-do ──────────────────────────────────────────────
export function savePersonal(s: State, a: Id, x: { id?: Id; title: string; start: string; end: string; location: string }) {
  const title = text(x.title, 'Nama kegiatan', 120); need(x.end > x.start, 'Jam selesai harus setelah jam mulai.');
  const old = s.personal.find((p) => p.id === x.id);
  if (old) { need(old.memberId === a); Object.assign(old, { title, start: x.start, end: x.end, location: x.location.trim() }); } else s.personal.push({ id: uid(), memberId: a, title, start: x.start, end: x.end, location: x.location.trim() });
}
export function deletePersonal(s: State, a: Id, id: Id) { const p = find(s.personal, id, 'Jadwal'); need(p.memberId === a); s.personal = s.personal.filter((q) => q.id !== id); }
/** Salinan Google Calendar diganti seluruhnya setiap kali file baru di-upload, jadi tidak ada jadwal ganda. */
export function importGcal(s: State, a: Id, items: IcsItem[]) {
  need(items.length, 'Tidak ada jadwal di rentang ini.'); need(items.length <= 1500, 'Jadwalnya terlalu banyak. Pilih kalender yang lebih kecil.');
  s.personal = [...s.personal.filter((p) => !(p.memberId === a && p.gcal)), ...items.map((x) => ({ id: uid(), memberId: a, title: x.title.slice(0, 120), start: x.start, end: x.end, location: x.location.slice(0, 120), gcal: x.uid, ...(x.allDay ? { allDay: true } : {}) }))];
  s.gcal[a] = { at: nowIso(), jumlah: items.length };
}
export function clearGcal(s: State, a: Id) { s.personal = s.personal.filter((p) => !(p.memberId === a && p.gcal)); delete s.gcal[a]; }
export function saveTodo(s: State, a: Id, x: { id?: Id; title: string; due?: string }) {
  const title = text(x.title, 'Tugas', 160); const old = s.todos.find((t) => t.id === x.id);
  if (old) { need(old.memberId === a); old.title = title; old.due = x.due; } else s.todos.push({ id: uid(), memberId: a, title, due: x.due });
}
export function toggleTodo(s: State, a: Id, id: Id) {
  const t = s.todos.find((x) => x.id === id);
  if (t) { need(t.memberId === a); t.doneAt = t.doneAt ? undefined : nowIso(); return; }
  const e = find(s.events, id, 'Tugas'); need(isFor(s, e, a)); const i = s.taskDone.findIndex((x) => x.eventId === id && x.memberId === a);
  if (i >= 0) s.taskDone.splice(i, 1); else s.taskDone.push({ eventId: id, memberId: a, at: nowIso() });
}
export function deleteTodo(s: State, a: Id, id: Id) { const t = find(s.todos, id, 'Tugas'); need(t.memberId === a); s.todos = s.todos.filter((x) => x.id !== id); }

const eventPerm = (src: EventSource): Perm => (src === 'himpunan' ? 'event.manage' : 'academic.manage');
export function saveEvent(s: State, a: Id, x: Omit<HEvent, 'id'> & { id?: Id }) {
  perm(s, a, eventPerm(x.source)); x = { ...x, title: text(x.title, 'Nama agenda', 140), link: x.link ? url(x.link) : undefined };
  need(x.end > x.start, 'Jam selesai harus setelah jam mulai.');
  if (x.confirm) need(x.confirm.closesAt > x.confirm.opensAt && x.confirm.closesAt <= x.start, 'Konfirmasi harus ditutup setelah dibuka dan sebelum agenda mulai.');
  const old = s.events.find((e) => e.id === x.id);
  if (old) { perm(s, a, eventPerm(old.source)); need(x.kind === 'kuorum' || !s.ratifications.some((r) => r.eventId === old.id), 'Agenda ini dipakai untuk pengesahan, jadi harus tetap agenda kuorum.'); const before = `${old.title}, ${fmtDateTime(old.start)}`; Object.assign(old, x); log(s, a, 'Mengubah agenda', x.title, { before, after: `${x.title}, ${fmtDateTime(x.start)}` }); if (old.source === 'himpunan') notify(s, audience(s, old), 'Agenda berubah', `${old.title}: ${fmtDateTime(old.start)}, ${old.location}`, `/agenda/${old.id}`); return old.id; }
  const e = { ...x, id: uid() } as HEvent; s.events.push(e); log(s, a, 'Membuat agenda', e.title, { after: fmtDateTime(e.start) });
  if (e.source !== 'kuliah') notify(s, audience(s, e), e.source === 'tugas' ? 'Tugas baru' : e.source === 'ujian' ? 'Jadwal ujian baru' : 'Agenda baru', `${e.title}, ${fmtDateTime(e.start)}`, `/agenda/${e.id}`);
  return e.id;
}
export function deleteEvent(s: State, a: Id, id: Id) {
  const e = find(s.events, id, 'Agenda'); perm(s, a, eventPerm(e.source)); need(!s.sessions.some((x) => x.eventId === id), 'Agenda ini sudah punya presensi, jadi tidak bisa dihapus.');
  need(!s.ratifications.some((x) => x.eventId === id), 'Agenda ini sudah punya jadwal pengesahan. Batalkan pengesahannya di Dokumen dan koprik dulu.');
  s.events = s.events.filter((x) => x.id !== id); s.confirmations = s.confirmations.filter((x) => x.eventId !== id); s.leaves = s.leaves.filter((x) => x.eventId !== id); s.taskDone = s.taskDone.filter((x) => x.eventId !== id); s.notifs = s.notifs.filter((n) => !n.href.endsWith(`/${id}`)); log(s, a, 'Menghapus agenda', e.title);
}
export function setException(s: State, a: Id, id: Id, x: RecurException) {
  const e = find(s.events, id, 'Jadwal'); perm(s, a, eventPerm(e.source)); need(e.weekly, 'Jadwal ini tidak berulang.');
  if (x.action === 'pindah') need(x.start && x.end && x.end > x.start, 'Isi jam baru yang benar.');
  e.weekly!.exceptions = [...e.weekly!.exceptions.filter((q) => q.date !== x.date), x];
  log(s, a, x.action === 'libur' ? 'Meliburkan kelas' : 'Memindah jam kelas', e.title, { after: x.date });
  notify(s, audience(s, e), x.action === 'libur' ? 'Kelas libur' : 'Jam kelas pindah', `${e.title}, ${x.date}${x.start ? ` pukul ${x.start}` : ''}`, '/jadwal');
}
export function clearException(s: State, a: Id, id: Id, date: string) { const e = find(s.events, id, 'Jadwal'); perm(s, a, eventPerm(e.source)); if (e.weekly) e.weekly.exceptions = e.weekly.exceptions.filter((x) => x.date !== date); }

// ── Konfirmasi dan izin ───────────────────────────────────────────
export function confirm(s: State, a: Id, eventId: Id, answer: 'hadir' | 'izin', reason = '', proof = '') {
  const e = find(s.events, eventId, 'Agenda'); need(isFor(s, e, a), 'Agenda ini bukan untukmu.'); need(e.confirm, 'Agenda ini tidak memakai konfirmasi.');
  const w = windowState(e.confirm!); need(w === 'buka', w === 'belum' ? 'Konfirmasi belum dibuka.' : 'Konfirmasi sudah ditutup. Hubungi Sekjen bila ada perubahan.');
  const at = nowIso(), old = s.confirmations.find((c) => c.eventId === eventId && c.memberId === a);
  if (answer === 'izin') {
    const r = text(reason, 'Alasan izin', 500), p = url(proof, 'Bukti');
    s.leaves = s.leaves.filter((l) => !(l.eventId === eventId && l.memberId === a));
    s.leaves.push({ id: uid(), eventId, memberId: a, reason: r, proof: p, status: 'menunggu', at });
    notify(s, leaveAudience(s, memberOf(s, a)!), 'Pengajuan izin', `${nameOf(s, a)} izin dari ${e.title}`, `/kelola/kehadiran/${eventId}`);
  } else s.leaves = s.leaves.filter((l) => !(l.eventId === eventId && l.memberId === a));
  if (old) { old.answer = answer; old.at = at; } else s.confirmations.push({ id: uid(), eventId, memberId: a, answer, at });
}
export function reviewLeave(s: State, a: Id, id: Id, status: 'diterima' | 'ditolak', note = '') {
  const l = find(s.leaves, id, 'Izin'); need(can(s, a, 'event.manage') || leaveAudience(s, memberOf(s, l.memberId)!).includes(a));
  if (status === 'ditolak') text(note, 'Alasan penolakan', 300);
  l.status = status; l.reviewedBy = a; l.note = note.trim() || undefined; const e = find(s.events, l.eventId, 'Agenda');
  notify(s, [l.memberId], status === 'diterima' ? 'Izin diterima' : 'Izin ditolak', `${e.title}${l.note ? `: ${l.note}` : ''}`, `/agenda/${e.id}`);
}

// ── Presensi ──────────────────────────────────────────────────────
export function openSession(s: State, a: Id, eventId: Id, x: Pick<Session, 'photoRequired' | 'geo' | 'code'>) {
  perm(s, a, 'attendance.open'); const e = find(s.events, eventId, 'Agenda'); need(!s.sessions.some((q) => q.eventId === eventId && !q.closedAt), 'Presensi agenda ini sudah dibuka.');
  const id = uid(); s.sessions.push({ id, eventId, openedAt: nowIso(), openedBy: a, ...x, code: x.code?.trim().toUpperCase() || undefined });
  log(s, a, 'Membuka presensi', e.title); notify(s, audience(s, e), 'Presensi dibuka', `${e.title}${x.photoRequired ? '. Agenda ini memakai foto.' : ''}`, `/presensi/${id}`); return id;
}
export function closeSession(s: State, a: Id, id: Id) { perm(s, a, 'attendance.open'); const x = find(s.sessions, id, 'Sesi'); need(!x.closedAt, 'Sesi sudah ditutup.'); x.closedAt = nowIso(); const e = find(s.events, x.eventId, 'Agenda'); log(s, a, 'Menutup presensi', e.title, { after: `${sessionStats(s, id).hadir} hadir` }); }
const consentFor = (s: State, id: Id) => s.consents.find((c) => c.memberId === id && c.purpose === 'wajah' && !c.withdrawnAt);
export function checkIn(s: State, a: Id, sessionId: Id, x: { code?: string; photo?: string; /** Pola dari video presensi. */ pola?: number[]; /** Hanya untuk akun contoh tanpa pola. */ face?: FaceOutcome; distance?: number; accuracy?: number } = {}) {
  const ses = find(s.sessions, sessionId, 'Sesi presensi'), e = find(s.events, ses.eventId, 'Agenda');
  need(!ses.closedAt, 'Presensi sudah ditutup.'); need(isFor(s, e, a), 'Agenda ini bukan untukmu.'); need(!recordOf(s, sessionId, a), 'Kamu sudah mengisi presensi.');
  if (ses.code) need(x.code?.trim().toUpperCase() === ses.code, 'Kode di lokasi tidak cocok.');
  const base = { id: uid(), sessionId, memberId: a, at: nowIso(), corrections: [] };
  if (!ses.photoRequired) { s.records.push({ ...base, status: 'hadir', method: 'tombol' }); return 'hadir' as AttStatus; }
  const daftar = s.faces.find((f) => f.memberId === a); need(consentFor(s, a) && daftar, 'Daftarkan wajahmu di Profil dulu, atau presensi lewat petugas.');
  const skor = daftar!.pola && x.pola ? Math.round(kosinus(daftar!.pola, x.pola) * 1000) / 1000 : undefined, face = daftar!.pola ? skor !== undefined && putusan(skor) : x.face; need(x.photo && face, 'Rekam wajahmu dulu.');
  const v = photoVerdict(face as FaceOutcome, x.distance, x.accuracy, ses.geo);
  s.records.push({ ...base, status: v.status, method: 'foto', photo: x.photo, face: face as FaceOutcome, skor, distance: x.distance, accuracy: x.accuracy, note: v.reason, photoUntil: new Date(Date.now() + s.settings.photoDays * DAY).toISOString() });
  return v.status;
}
export function setAttendance(s: State, a: Id, sessionId: Id, memberId: Id, to: AttStatus, reason: string) {
  need(can(s, a, 'attendance.open') || can(s, a, 'attendance.review')); const r0 = text(reason, 'Alasan', 300); const ses = find(s.sessions, sessionId, 'Sesi'), r = recordOf(s, sessionId, memberId), at = nowIso();
  need(memberOf(s, memberId), 'Anggota tidak ditemukan.'); const from = r?.status ?? 'kosong';
  if (r) { r.corrections.push({ from: r.status, to, by: a, at, reason: r0 }); r.status = to; } else s.records.push({ id: uid(), sessionId, memberId, status: to, method: 'manual', at, note: r0, corrections: [{ from: 'kosong', to, by: a, at, reason: r0 }] });
  const e = find(s.events, ses.eventId, 'Agenda'); log(s, a, 'Mengoreksi presensi', `${nameOf(s, memberId)}, ${e.title}`, { before: from, after: to, reason: r0 });
  notify(s, [memberId], 'Presensi diperbarui', `${e.title}: ${to === 'hadir' ? 'tercatat hadir' : to}. ${r0}`, `/agenda/${e.id}`);
}
export function viewPhoto(s: State, a: Id, recordId: Id) { const r = find(s.records, recordId, 'Presensi'); need(canSeePhoto(s, a, r.memberId)); if (r.memberId !== a) log(s, a, 'Membuka foto presensi', nameOf(s, r.memberId)); }
export function giveConsent(s: State, a: Id, purpose: 'wajah' | 'privasi', version = '1.0') { if (!s.consents.some((c) => c.memberId === a && c.purpose === purpose && !c.withdrawnAt)) s.consents.push({ id: uid(), memberId: a, purpose, version, givenAt: nowIso() }); }
export function enrollFace(s: State, a: Id, pola?: number[]) { need(consentFor(s, a), 'Setujui penggunaan data wajah dulu.'); need(!pola || (pola.length === 128 && pola.every(Number.isFinite)), 'Pola wajah tidak terbaca. Ulangi videonya.'); s.faces = [...s.faces.filter((f) => f.memberId !== a), { memberId: a, enrolledAt: nowIso(), pola }]; log(s, a, 'Mendaftarkan wajah', nameOf(s, a)); }
export function withdrawFace(s: State, a: Id) { const c = consentFor(s, a); if (c) c.withdrawnAt = nowIso(); s.faces = s.faces.filter((f) => f.memberId !== a); s.records.forEach((r) => { if (r.memberId === a) { delete r.photo; delete r.photoUntil; } }); log(s, a, 'Menarik persetujuan dan menghapus data wajah', nameOf(s, a)); }
/** Meniru lifecycle R2: foto yang melewati masa simpan dihapus saat aplikasi dibuka. */
export function purgePhotos(s: State) { const now = nowIso(); s.records.forEach((r) => { if (r.photoUntil && r.photoUntil < now) { delete r.photo; delete r.photoUntil; } }); }

// ── Dokumen, koprik, pengesahan ───────────────────────────────────
const checkPages = (pages: string[][]) => need(pages.length && pages.some((p) => p.length), 'Dokumen tidak punya teks yang bisa dibaca. PDF hasil pindaian perlu diproses OCR dulu.');
const locked = (s: State) => { const n = s.members.filter((m) => m.status === 'aktif').length; return { n, threshold: quorum(n) }; };
export function publishDoc(s: State, a: Id, x: { divisionId: Id; title: string; summary: string; mandatory: boolean; pages: string[][]; fileName: string }) {
  perm(s, a, 'document.publish', x.divisionId); checkPages(x.pages); const id = uid();
  s.docs.push({ id, divisionId: x.divisionId, title: text(x.title, 'Judul', 160), summary: text(x.summary, 'Ringkasan', 400), mandatory: x.mandatory, versions: [{ id: uid(), no: 1, pages: x.pages, fileName: x.fileName, publishedAt: nowIso(), changeNote: '', by: a, ...locked(s) }] });
  log(s, a, 'Menerbitkan dokumen', x.title, { after: 'versi 1' }); notify(s, 'all', x.mandatory ? 'Dokumen baru wajib dibaca' : 'Dokumen baru', x.title, `/hmt/dokumen/${id}`); return id;
}
export function publishRevision(s: State, a: Id, docId: Id, x: { pages: string[][]; fileName: string; changeNote: string }) {
  const d = find(s.docs, docId, 'Dokumen'); perm(s, a, 'document.publish', d.divisionId); checkPages(x.pages); need(docStage(s, d) !== 'sah', 'Dokumen yang sudah disahkan tidak bisa direvisi. Terbitkan dokumen baru.');
  const prev = currentVersion(d).no; d.versions.push({ id: uid(), no: prev + 1, pages: x.pages, fileName: x.fileName, publishedAt: nowIso(), changeNote: text(x.changeNote, 'Ringkasan perubahan', 800), by: a, ...locked(s) });
  s.kopriks = s.kopriks.filter((k) => !(k.documentId === docId && k.status === 'dijadwalkan'));
  log(s, a, 'Menerbitkan versi dokumen', d.title, { before: `versi ${prev}`, after: `versi ${prev + 1}` }); notify(s, 'all', 'Revisi dokumen terbit', `${d.title} versi ${prev + 1}. Baca bagian yang berubah.`, `/hmt/dokumen/${docId}`);
}
export function markSeen(s: State, a: Id, versionId: Id, page: number) {
  const v = versionById(s, versionId); need(v); let r = receiptOf(s, versionId, a); if (!r) { r = { versionId, memberId: a, seen: [], startedAt: nowIso() }; s.receipts.push(r); r = s.receipts[s.receipts.length - 1]; }
  if (page >= 0 && page < v!.version.pages.length && !r.seen.includes(page)) r.seen.push(page);
}
export function markRead(s: State, a: Id, versionId: Id, revisionOk: boolean) {
  const v = versionById(s, versionId); need(v, 'Dokumen tidak ditemukan.'); const { doc, version } = v!, r = receiptOf(s, versionId, a);
  need(currentVersion(doc).id === versionId, 'Ada versi yang lebih baru. Baca versi terbaru.'); need(r && r.seen.length === version.pages.length, 'Gulir semua halaman sampai akhir dulu.'); need(!r!.doneAt, 'Kamu sudah menandai dokumen ini.');
  const min = s.settings.minReadSeconds; if (min) need(Date.now() - Date.parse(r!.startedAt) >= min * 1000, `Waktu baca minimum ${min} detik belum tercapai.`);
  if (version.no > 1) need(revisionOk, 'Centang "Sudah paham revisi" dulu.');
  const before = readers(s, versionId); r!.doneAt = nowIso(); if (version.no > 1) r!.revisionOk = true;
  if (before < version.threshold && before + 1 >= version.threshold) { notify(s, 'all', 'Koprik siap dimulai', `${doc.title} sudah dibaca ${before + 1} dari ${version.n} anggota.`, `/hmt/dokumen/${doc.id}`); log(s, 'sistem', 'Ambang baca tercapai', doc.title, { after: `${before + 1} dari ${version.n}` }); }
}
export function addComment(s: State, a: Id, x: { versionId: Id; page: number; line: number; body: string; parentId?: Id }) {
  const v = versionById(s, x.versionId); need(v); const quote = v!.version.pages[x.page]?.[x.line]; need(quote !== undefined, 'Baris tidak ditemukan.');
  s.comments.push({ id: uid(), versionId: x.versionId, page: x.page, line: x.line, quote: quote!, memberId: a, body: text(x.body, 'Komentar', 600), at: nowIso(), parentId: x.parentId });
  const p = s.comments.find((c) => c.id === x.parentId); if (p && p.memberId !== a) notify(s, [p.memberId], 'Balasan komentar', `${nameOf(s, a)} di ${v!.doc.title}`, `/hmt/dokumen/${v!.doc.id}?hal=${x.page + 1}&baris=${x.line + 1}`);
}
export function resolveComment(s: State, a: Id, id: Id) { const c = find(s.comments, id, 'Komentar'), v = versionById(s, c.versionId)!; need(c.memberId === a || can(s, a, 'document.publish', v.doc.divisionId)); c.resolvedBy = c.resolvedBy ? undefined : a; }
export function deleteComment(s: State, a: Id, id: Id) { const c = find(s.comments, id, 'Komentar'); need(c.memberId === a); need(!s.comments.some((x) => x.parentId === id), 'Komentar yang sudah dibalas tidak bisa dihapus.'); s.comments = s.comments.filter((x) => x.id !== id); }
export function scheduleKoprik(s: State, a: Id, docId: Id, start: string, link: string) {
  const d = find(s.docs, docId, 'Dokumen'); perm(s, a, 'document.publish', d.divisionId); const v = currentVersion(d); need(start, 'Pilih waktu koprik.'); need(Date.parse(start) >= Date.parse(v.publishedAt) + DAY, 'Koprik paling cepat satu hari setelah dokumen di-upload.');
  need(!s.kopriks.some((k) => k.versionId === v.id && k.status !== 'selesai'), 'Koprik untuk versi ini sudah dijadwalkan.');
  s.kopriks.push({ id: uid(), documentId: docId, versionId: v.id, iteration: s.kopriks.filter((k) => k.documentId === docId).length + 1, start, link: url(link, 'Link Zoom'), status: 'dijadwalkan' }); notify(s, 'all', 'Koprik dijadwalkan', `${d.title}, ${fmtDateTime(start)}`, `/hmt/dokumen/${docId}`);
}
export function startKoprik(s: State, a: Id, id: Id, reason = '') {
  const k = find(s.kopriks, id, 'Koprik'), { doc, version } = versionById(s, k.versionId)!; perm(s, a, 'document.publish', doc.divisionId); need(k.status === 'dijadwalkan', 'Koprik ini sudah berjalan.');
  if (readers(s, version.id) < version.threshold) { const r = reason.trim(); need(r, `Belum mencapai ambang ${version.threshold} pembaca. Isi alasan untuk membuka secara manual.`); k.override = { by: a, reason: r }; }
  k.status = 'berlangsung'; log(s, a, 'Memulai koprik', doc.title, { reason: k.override?.reason }); notify(s, 'all', 'Koprik dimulai', doc.title, `/hmt/dokumen/${doc.id}`);
}
export function finishKoprik(s: State, a: Id, id: Id, result: 'revisi' | 'lanjut', notes: string) { const k = find(s.kopriks, id, 'Koprik'), { doc } = versionById(s, k.versionId)!; perm(s, a, 'document.publish', doc.divisionId); need(k.status === 'berlangsung', 'Koprik belum dimulai.'); k.status = 'selesai'; k.result = result; k.notes = text(notes, 'Catatan hasil', 800); log(s, a, 'Menutup koprik', doc.title, { after: result === 'revisi' ? 'perlu revisi' : 'siap disahkan' }); notify(s, 'all', 'Hasil koprik', `${doc.title}: ${result === 'revisi' ? 'perlu revisi' : 'siap disahkan'}`, `/hmt/dokumen/${doc.id}`); }
export function planRatification(s: State, a: Id, eventId: Id, docIds: Id[]) {
  need(can(s, a, 'document.publish') || can(s, a, 'event.manage')); const e = find(s.events, eventId, 'Agenda'); need(e.kind === 'kuorum', 'Pengesahan hanya bisa di agenda kuorum.'); need(docIds.length >= 1 && docIds.length <= 3, 'Pilih satu sampai tiga dokumen.'); need(!s.ratifications.some((r) => r.eventId === eventId), 'Agenda ini sudah punya daftar pengesahan.');
  const items = docIds.map((i) => { const d = find(s.docs, i, 'Dokumen'); need(docStage(s, d) === 'menunggu', `${d.title} belum selesai dikoprik.`); return { documentId: i, versionId: currentVersion(d).id }; }); s.ratifications.push({ id: uid(), eventId, items }); notify(s, 'all', 'Pengesahan dijadwalkan', `${items.length} dokumen di ${e.title}`, `/agenda/${eventId}`);
}
/** Melepas daftar pengesahan yang belum dicatat hasilnya. Dokumennya kembali menunggu jadwal. */
export function cancelRatification(s: State, a: Id, id: Id) { const r = find(s.ratifications, id, 'Pengesahan'); need(can(s, a, 'document.publish') || can(s, a, 'event.manage')); need(!r.at, 'Pengesahan yang sudah dicatat tidak bisa dibatalkan.'); s.ratifications = s.ratifications.filter((x) => x.id !== id); log(s, a, 'Membatalkan jadwal pengesahan', r.items.map((i) => s.docs.find((d) => d.id === i.documentId)?.title).join(', ')); }
export function ratify(s: State, a: Id, id: Id, results: Record<Id, 'sah' | 'ditunda'>) {
  const r = find(s.ratifications, id, 'Pengesahan'); need(can(s, a, 'document.publish') || can(s, a, 'event.manage')); need(!r.at, 'Pengesahan sudah dicatat.'); const ses = s.sessions.filter((x) => x.eventId === r.eventId).at(-1); need(ses, 'Presensi agenda belum dibuka, jadi kuorum belum bisa dihitung.');
  const st = sessionStats(s, ses!.id); need(st.met || Object.values(results).every((x) => x === 'ditunda'), `Kuorum belum tercapai: ${st.hadir} hadir, perlu ${st.quorum}.`);
  r.items.forEach((i) => { need(results[i.documentId], 'Pilih hasil untuk setiap dokumen.'); i.result = results[i.documentId]; }); r.present = st.hadir; r.total = st.wajib.length; r.at = nowIso(); r.by = a;
  log(s, a, 'Mencatat pengesahan', r.items.map((i) => `${s.docs.find((d) => d.id === i.documentId)?.title}: ${i.result}`).join('; '), { after: `${st.hadir} dari ${st.wajib.length} hadir` }); notify(s, 'all', 'Hasil pengesahan', st.event.title, `/agenda/${r.eventId}`);
}

// ── Rapor ─────────────────────────────────────────────────────────
export function addOpinion(s: State, a: Id, eventId: Id, memberId: Id, delta: 1 | -1) { perm(s, a, 'score.manage'); const o = s.opinions.find((x) => x.eventId === eventId && x.memberId === memberId); if (o) { o.count = Math.max(0, o.count + delta); o.by = a; if (!o.count) s.opinions = s.opinions.filter((x) => x.id !== o.id); } else if (delta > 0) s.opinions.push({ id: uid(), eventId, memberId, count: 1, by: a, at: nowIso() }); }
export function adjustScore(s: State, a: Id, x: { eventId: Id; memberId: Id; metric: Metric; value: number; reason: string }) {
  perm(s, a, 'score.manage'); const reason = text(x.reason, 'Alasan', 300); const row = scoreRows(s, x.memberId).find((r) => r.event.id === x.eventId); need(row, 'Agenda ini tidak dinilai untuk anggota tersebut.'); const max = x.metric === 'hadir' ? 1 : 20; need(Number.isInteger(x.value) && x.value >= 0 && x.value <= max, 'Nilai tidak valid.');
  const old = row![x.metric]; need(old !== x.value, 'Nilainya masih sama.'); s.adjustments.push({ id: uid(), eventId: x.eventId, memberId: x.memberId, metric: x.metric, old, value: x.value, reason, by: a, at: nowIso() });
  log(s, a, `Mengoreksi ${x.metric}`, `${nameOf(s, x.memberId)}, ${row!.event.title}`, { before: String(old), after: String(x.value), reason }); notify(s, [x.memberId], 'Rapor dikoreksi', `${row!.event.title}: ${reason}`, '/rapor');
}
export function object(s: State, a: Id, eventId: Id, metric: Metric, message: string) { need(scoreRows(s, a).some((r) => r.event.id === eventId), 'Data tidak ditemukan.'); need(!s.objections.some((o) => o.memberId === a && o.eventId === eventId && o.metric === metric && o.status === 'menunggu'), 'Keberatanmu untuk data ini masih diproses.'); s.objections.push({ id: uid(), memberId: a, eventId, metric, message: text(message, 'Penjelasan', 500), at: nowIso(), status: 'menunggu' }); const msda = [...new Set(s.assignments.filter((r) => !r.revokedAt && can(s, r.memberId, 'score.manage')).map((r) => r.memberId))]; notify(s, msda, 'Keberatan rapor', `${nameOf(s, a)}: ${s.events.find((e) => e.id === eventId)?.title}`, '/kelola/kinerja?tab=keberatan'); }
export function answerObjection(s: State, a: Id, id: Id, accept: boolean, response: string) { perm(s, a, 'score.manage'); const o = find(s.objections, id, 'Keberatan'); need(o.status === 'menunggu', 'Keberatan ini sudah dijawab.'); const msg = text(response, 'Jawaban', 400); if (accept) { const row = scoreRows(s, o.memberId).find((r) => r.event.id === o.eventId); if (row) { const value = o.metric === 'hadir' ? 1 : row.pendapat + 1; if (row[o.metric] !== value) adjustScore(s, a, { eventId: o.eventId, memberId: o.memberId, metric: o.metric, value, reason: `Keberatan diterima: ${msg}` }); } } o.status = accept ? 'diterima' : 'ditolak'; o.response = msg; o.by = a; notify(s, [o.memberId], accept ? 'Keberatan diterima' : 'Keberatan ditolak', msg, '/rapor'); }
export function saveValues(s: State, a: Id, memberId: Id, month: string, scores: Record<string, number>, note: string) { perm(s, a, 'values.manage'); const m = memberOf(s, memberId)!; const names = valuesFor(m.angkatan, youngest(s)); need(names.every((n) => scores[n] >= 1 && scores[n] <= 5), `Isi ${names.length} nilai, masing-masing 1 sampai 5.`); need(month <= monthKey(), 'Bulan belum berjalan.'); const clean = Object.fromEntries(names.map((n) => [n, scores[n]])); const old = s.values.find((v) => v.memberId === memberId && v.month === month); if (old) Object.assign(old, { scores: clean, note: note.trim(), by: a }); else s.values.push({ id: uid(), memberId, month, scores: clean, note: note.trim(), by: a }); log(s, a, old ? 'Mengubah nilai diri' : 'Mengisi nilai diri', nameOf(s, memberId), { after: month }); notify(s, [memberId], 'Nilai diri diperbarui', `Penilaian ${month} sudah bisa dilihat.`, '/rapor?tab=nilai'); }

// ── Papan tugas ───────────────────────────────────────────────────
export function saveCard(s: State, a: Id, x: { id?: Id; divisionId: Id; title: string; description: string; assigneeId?: Id; due?: string; links: string[] }) {
  perm(s, a, 'kanban.manage', x.divisionId); const title = text(x.title, 'Judul kartu', 140), links = x.links.filter((l) => l.trim()).map((l) => url(l)); if (x.assigneeId) need(divisionsOf(s, x.assigneeId).includes(x.divisionId), 'Penanggung jawab harus anggota divisi ini.');
  const old = s.cards.find((c) => c.id === x.id), at = nowIso(); let c: Card;
  if (old) { need(old.divisionId === x.divisionId); const was = old.assigneeId; Object.assign(old, { title, description: x.description.trim(), assigneeId: x.assigneeId, due: x.due, links }); const to: CardStatus | null = old.status === 'unassigned' && x.assigneeId ? 'assigned' : old.status === 'assigned' && !x.assigneeId ? 'unassigned' : null; if (to) { old.history.push({ at, by: a, from: old.status, to }); old.status = to; } c = old; if (was === x.assigneeId) return c.id; }
  else { const status: CardStatus = x.assigneeId ? 'assigned' : 'unassigned'; c = { id: uid(), divisionId: x.divisionId, title, description: x.description.trim(), status, assigneeId: x.assigneeId, due: x.due, links, revisions: 0, createdAt: at, history: [{ at, by: a, to: status }] }; s.cards.push(c); }
  if (x.assigneeId && x.assigneeId !== a) notify(s, [x.assigneeId], 'Tugas untukmu', title, `/papan/${x.divisionId}?kartu=${c.id}`); return c.id;
}
export function moveCard(s: State, a: Id, id: Id, to: CardStatus, note = '') {
  const c = find(s.cards, id, 'Kartu'), boss = can(s, a, 'kanban.manage', c.divisionId); need(boss || (can(s, a, 'kanban.work', c.divisionId) && (c.assigneeId === a || c.status === 'unassigned')), 'Hanya Kadiv atau penanggung jawab yang bisa memindahkan kartu ini.'); if (c.status === to) return;
  const from = c.status; if (from === 'unassigned' && to !== 'unassigned' && !c.assigneeId) c.assigneeId = a; if (to === 'unassigned') { need(boss, 'Hanya Kadiv yang bisa melepas penanggung jawab.'); c.assigneeId = undefined; }
  if (to === 'done') need(boss, 'Hanya Kadiv yang bisa menyelesaikan kartu. Pindahkan ke Review.'); const back = (from === 'review' || from === 'done') && ['ongoing', 'assigned'].includes(to); if (back) { need(boss, 'Hanya Kadiv yang bisa mengembalikan kartu dari Review.'); text(note, 'Catatan revisi', 400); c.revisions++; }
  c.status = to; c.doneAt = to === 'done' ? nowIso() : undefined; c.history.push({ at: nowIso(), by: a, from, to, note: note.trim() || undefined }); const bosses = s.assignments.filter((r) => r.role === 'kadiv' && r.divisionId === c.divisionId && !r.revokedAt).map((r) => r.memberId); const href = `/papan/${c.divisionId}?kartu=${c.id}`;
  if (to === 'review') notify(s, bosses.filter((i) => i !== a), 'Kartu menunggu review', c.title, href); if (back && c.assigneeId && c.assigneeId !== a) notify(s, [c.assigneeId], 'Kartu perlu revisi', `${c.title}: ${note.trim()}`, href); const req = s.requests.find((r) => r.id === c.requestId); if (req) notify(s, [req.memberId], 'Progres permintaan desain', `${c.title}: ${STATUS_LABEL[to]}`, '/desain');
}
export const STATUS_LABEL: Record<CardStatus, string> = { unassigned: 'Unassigned', assigned: 'Assigned', ongoing: 'On progress', review: 'Review', done: 'Done' };
export function deleteCard(s: State, a: Id, id: Id) { const c = find(s.cards, id, 'Kartu'); perm(s, a, 'kanban.manage', c.divisionId); need(!c.requestId, 'Kartu dari permintaan desain tidak bisa dihapus.'); s.cards = s.cards.filter((x) => x.id !== id); log(s, a, 'Menghapus kartu', c.title); }
export function requestDesign(s: State, a: Id, x: Omit<DesignRequest, 'id' | 'cardId' | 'memberId' | 'at'>) { const title = text(x.title, 'Judul', 140); text(x.copy, 'Isi teks'); text(x.size, 'Ukuran', 100); need(x.deadline && Date.parse(x.deadline) > Date.now(), 'Deadline harus di masa depan.'); const at = nowIso(), cardId = uid(), id = uid(); s.cards.push({ id: cardId, divisionId: 'yb', title, description: `${x.format}, ${x.size}\n\n${x.copy}`, status: 'unassigned', due: x.deadline, links: x.references ? [url(x.references, 'Referensi')] : [], revisions: 0, createdAt: at, requestId: id, history: [{ at, by: a, to: 'unassigned' }] }); s.requests.push({ ...x, references: url(x.references), title, id, cardId, memberId: a, at }); const bosses = s.assignments.filter((r) => r.role === 'kadiv' && r.divisionId === 'yb' && !r.revokedAt).map((r) => r.memberId); notify(s, bosses, 'Permintaan desain baru', title, `/papan/yb?kartu=${cardId}`); }

// ── Kabar dan RSVP ────────────────────────────────────────────────
export function savePost(s: State, a: Id, x: Omit<Post, 'id' | 'by'> & { id?: Id }) {
  perm(s, a, 'post.publish', x.divisionId); const clean = { ...x, title: text(x.title, 'Judul', 160), body: text(x.body, 'Isi', 8000), links: x.links.filter((l) => l.url.trim()).map((l) => ({ label: l.label.trim() || 'Buka link', url: url(l.url) })) }; if (x.rsvp) need(x.rsvp.quota > 0 && x.rsvp.deadline, 'Isi kuota dan deadline RSVP.'); clean.image = gambar(x.image); clean.credit = x.credit?.trim().slice(0, 120) || undefined;
  const nanti = Date.parse(x.publishAt) > Date.now();
  const old = s.posts.find((p) => p.id === x.id); if (old) { perm(s, a, 'post.publish', old.divisionId); if (old.public !== x.public) log(s, a, x.public ? 'Menampilkan kabar ke publik' : 'Menarik kabar dari publik', clean.title); Object.assign(old, clean, { id: old.id, pending: nanti || undefined }); return old.id; }
  const id = uid(); s.posts.push({ ...clean, id, by: a, pending: nanti || undefined }); log(s, a, 'Menerbitkan kabar', clean.title, { after: x.public ? 'publik' : 'internal' }); if (!nanti) kabari(s, { ...clean, id, by: a }); return id;
}
const kabari = (s: State, p: Post) => notify(s, p.angkatan.length ? s.members.filter((m) => p.angkatan.includes(m.angkatan)).map((m) => m.id) : 'all', `Kabar ${divName(s, p.divisionId)}`, p.title, `/hmt/kabar/${p.id}`);
export const duePosts = (s: State) => s.posts.filter((p) => p.pending && Date.parse(p.publishAt) <= Date.now());
/** Meniru pekerjaan terjadwal di server: kabar yang waktunya tiba baru memberi tahu anggota. */
export function releasePosts(s: State) { duePosts(s).forEach((p) => { delete p.pending; kabari(s, p); }); }
/** Gambar dari file situs, upload yang sudah dikecilkan, atau alamat https. */
const gambar = (v?: string) => { const t = v?.trim(); if (!t) return undefined; if (/^\/media\/[\w/-]+\.webp$/.test(t)) return t; if (/^data:image\/(webp|jpeg|png);base64,/.test(t)) { need(t.length < 450_000, 'Gambarnya terlalu besar.'); return t; } return url(t, 'Gambar'); };
export function savePopup(s: State, a: Id, x: Omit<Popup, 'at'>) { perm(s, a, 'module.manage', 'yb'); const p = { on: x.on, title: text(x.title, 'Judul', 80), body: text(x.body, 'Isi', 600), image: gambar(x.image), url: x.url ? url(x.url) : undefined, label: x.label?.trim() || undefined, at: nowIso() }; log(s, a, p.on ? 'Menayangkan pop-up' : 'Mematikan pop-up', p.title); s.popup = p; }
export function deletePost(s: State, a: Id, id: Id) { const p = find(s.posts, id, 'Kabar'); perm(s, a, 'post.publish', p.divisionId); s.posts = s.posts.filter((x) => x.id !== id); log(s, a, 'Menghapus kabar', p.title); }
export function toggleRsvp(s: State, a: Id, postId: Id) { const p = find(s.posts, postId, 'Kabar'); need(p.rsvp, 'Kabar ini tidak membuka pendaftaran.'); need(Date.parse(p.rsvp!.deadline) > Date.now(), 'Pendaftaran sudah ditutup.'); const i = s.rsvps.findIndex((r) => r.postId === postId && r.memberId === a); if (i >= 0) { s.rsvps.splice(i, 1); return false; } need(s.rsvps.filter((r) => r.postId === postId).length < p.rsvp!.quota, 'Kuota sudah penuh.'); s.rsvps.push({ postId, memberId: a, at: nowIso() }); return true; }
export function addPostComment(s: State, a: Id, postId: Id, body: string) { find(s.posts, postId, 'Kabar'); s.postComments.push({ id: uid(), postId, memberId: a, body: text(body, 'Komentar', 500), at: nowIso() }); }
export function deletePostComment(s: State, a: Id, id: Id) { const c = find(s.postComments, id, 'Komentar'); const p = s.posts.find((x) => x.id === c.postId); need(c.memberId === a || (p && can(s, a, 'post.publish', p.divisionId))); s.postComments = s.postComments.filter((x) => x.id !== id); }

// ── Data divisi ───────────────────────────────────────────────────
export type ModuleKey = 'tutorials' | 'courses' | 'scholarships' | 'pinned' | 'inventory' | 'news' | 'experts' | 'lombaRefs' | 'sops' | 'alumni' | 'catalog' | 'practices' | 'magazines' | 'senatorAgendas' | 'awards' | 'campaigns' | 'tracks' | 'finances';
export const MODULE_DIVISION: Partial<Record<ModuleKey, Id>> = { tutorials: 'kesra', courses: 'kesra', scholarships: 'kesra', inventory: 'pmb', news: 'kaprop', experts: 'dkk', lombaRefs: 'dkk', alumni: 'ekstrakampus', catalog: 'bu', practices: 'osd', magazines: 'yb', senatorAgendas: 'senator', awards: 'internal', campaigns: 'sosmas', tracks: 'dpkk', finances: 'bendahara' };
export function saveItem(s: State, a: Id, key: ModuleKey, item: Record<string, unknown> & { id?: Id; divisionId?: Id }) {
  const list = s[key] as unknown as (Record<string, unknown> & { id: Id; divisionId?: Id })[]; const old = list.find((x) => x.id === item.id); const div = MODULE_DIVISION[key] ?? old?.divisionId ?? item.divisionId; need(div); perm(s, a, 'module.manage', div);
  for (const k of ['url', 'zoom', 'youtube', 'drive', 'portfolio']) if (typeof item[k] === 'string') item[k] = url(item[k] as string);
  if ((key === 'experts' || key === 'alumni') && !item.consent) need(false, 'Profil hanya bisa tampil setelah orangnya setuju.'); const label = String(item.title ?? item.name ?? item.label ?? item.month ?? 'Data'); if (old) Object.assign(old, item); else list.push({ ...item, id: uid() } as never); log(s, a, old ? 'Mengubah data divisi' : 'Menambah data divisi', label);
}
export function deleteItem(s: State, a: Id, key: ModuleKey, id: Id) { const list = s[key] as unknown as { id: Id; divisionId?: Id; title?: string; name?: string }[]; const x = find(list, id, 'Data'); const div = MODULE_DIVISION[key] ?? x.divisionId; perm(s, a, 'module.manage', div); if (key === 'courses') need(!s.tutorials.some((t) => t.courseId === id) && !s.events.some((e) => e.courseId === id), 'Mata kuliah ini masih dipakai jadwal atau tutor.'); list.splice(list.findIndex((q) => q.id === id), 1); log(s, a, 'Menghapus data divisi', x.title ?? x.name ?? id); }
export function setIndicator(s: State, a: Id, id: Id, value: number) { perm(s, a, 'module.manage', 'kaprop'); need(Number.isFinite(value) && value > 0, 'Isi angka yang benar.'); const x = find(s.indicators, id, 'Indikator'), last = x.values[x.values.length - 1]; if (dateKey(last.at) === dateKey()) last.value = value; else x.values.push({ at: nowIso(), value }); if (x.values.length > 30) x.values.shift(); log(s, a, 'Memperbarui indikator', x.name, { before: String(last.value), after: String(value) }); }
export function addDonation(s: State, a: Id, id: Id, amount: number, note: string) { perm(s, a, 'module.manage', 'sosmas'); need(Number.isFinite(amount) && amount > 0, 'Isi jumlah donasi.'); const c = find(s.campaigns, id, 'Donasi'); c.entries.push({ id: uid(), at: nowIso(), amount, note: note.trim() }); log(s, a, 'Mencatat donasi', c.title, { after: String(amount) }); }
export function chooseTrack(s: State, a: Id, trackId: Id) { const t = find(s.tracks, trackId, 'Kurikulum'); need(t.angkatan === memberOf(s, a)!.angkatan, 'Kurikulum ini untuk angkatan lain.'); need(!s.moduleWorks.some((w) => w.memberId === a), 'Pilihan tidak bisa diganti setelah mengumpulkan modul.'); s.trackChoices = [...s.trackChoices.filter((x) => x.memberId !== a), { memberId: a, trackId, at: nowIso() }]; }
export function submitModule(s: State, a: Id, trackId: Id, moduleId: Id, link: string) { need(s.trackChoices.some((x) => x.memberId === a && x.trackId === trackId), 'Pilih software dulu.'); const l = url(text(link, 'Link Drive')); const old = s.moduleWorks.find((w) => w.memberId === a && w.moduleId === moduleId); if (old) { need(old.status !== 'diterima', 'Modul ini sudah diterima.'); Object.assign(old, { link: l, status: 'dikumpulkan', note: undefined, at: nowIso() }); } else s.moduleWorks.push({ id: uid(), memberId: a, trackId, moduleId, link: l, status: 'dikumpulkan', at: nowIso() }); }
export function reviewModule(s: State, a: Id, id: Id, status: 'diterima' | 'revisi', note = '') { perm(s, a, 'module.manage', 'dpkk'); const w = find(s.moduleWorks, id, 'Tugas modul'); if (status === 'revisi') text(note, 'Catatan revisi'); w.status = status; w.note = note.trim() || undefined; const t = s.tracks.find((x) => x.id === w.trackId); notify(s, [w.memberId], status === 'diterima' ? 'Modul diterima' : 'Modul perlu revisi', `${t?.software}${w.note ? `: ${w.note}` : ''}`, '/hmt/divisi/dpkk'); }
export function sendAspiration(s: State, a: Id, x: { type: Aspiration['type']; issue?: string; body: string; anonymous: boolean }) {
  const month = monthKey(), body = text(x.body, 'Aspirasi', 1500); if (x.type === 'isu') text(x.issue ?? '', 'Isu', 140); const done = (s.aspirationDone[month] ??= []); if (x.type === 'bulanan') need(!done.includes(a), 'Aspirasi bulan ini sudah kamu kirim.');
  // Aspirasi anonim: identitas tidak disimpan pada isi, log, maupun notifikasi. Tanggal dibulatkan ke hari.
  s.aspirations.push({ id: uid(), period: month, type: x.type, issue: x.type === 'isu' ? x.issue!.trim() : undefined, body, status: 'masuk', date: dateKey(), ...(x.anonymous ? {} : { memberId: a }) });
  if (x.type === 'bulanan') { done.push(a); done.sort(); }
}
export function answerAspiration(s: State, a: Id, id: Id, status: Aspiration['status'], response: string) { perm(s, a, 'module.manage', 'senator'); const x = find(s.aspirations, id, 'Aspirasi'); x.status = status; x.response = response.trim() || undefined; if (x.memberId) notify(s, [x.memberId], 'Aspirasi ditanggapi', response.trim() || status, '/hmt/divisi/senator'); }
export function sendWish(s: State, a: Id, memberId: Id, body: string) { const m = memberOf(s, memberId); need(m?.visibility.birth, 'Ulang tahun ini tidak ditampilkan.'); s.wishes.push({ id: uid(), memberId, from: a, body: text(body, 'Ucapan', 200), at: nowIso() }); if (memberId !== a) notify(s, [memberId], 'Ucapan ulang tahun', `${nameOf(s, a)}: ${body.trim()}`, '/hmt/apresiasi'); }

// ── Profil dan akun ───────────────────────────────────────────────
export function saveProfile(s: State, a: Id, x: Pick<Member, 'phone' | 'address' | 'bio' | 'birth'>, visibility: Record<VisibleField, boolean>) { const m = memberOf(s, a)!; need(/^\+?[\d\s-]{9,18}$/.test(x.phone.trim()), 'Nomor HP tidak valid.'); need(!x.birth || /^\d{4}-\d{2}-\d{2}$/.test(x.birth), 'Tanggal lahir tidak valid.'); Object.assign(m, { phone: x.phone.replace(/\D/g, '').replace(/^0/, '62'), address: x.address.trim().slice(0, 200), bio: x.bio.trim().slice(0, 300), birth: x.birth, visibility }); }
export function setKelas(s: State, a: Id, memberId: Id, kelas: 'K1' | 'K2') { need(can(s, a, 'academic.manage') || can(s, a, 'member.manage')); const m = find(s.members, memberId, 'Anggota'); log(s, a, 'Mengubah kelas', m.name, { before: m.kelas, after: kelas }); m.kelas = kelas; }
export interface ImportRow { name: string; nim: string; angkatan: number; email: string }
export function importMembers(s: State, a: Id, rows: ImportRow[]) { perm(s, a, 'member.manage'); need(rows.length, 'Tidak ada baris yang bisa di-import.'); let added = 0; for (const r of rows) { if (s.members.some((m) => m.nim === r.nim || m.email.toLowerCase() === r.email.toLowerCase())) continue; s.members.push({ id: uid(), nim: r.nim, name: r.name, angkatan: r.angkatan, email: r.email, kelas: kelasFromNim(r.nim), status: 'aktif', birth: '', phone: '', address: '', bio: '', visibility: { nim: false, birth: false, phone: false, address: false, email: false } }); added++; } log(s, a, 'Meng-import anggota', `${added} akun baru`, { after: `${rows.length - added} sudah ada` }); return added; }
export function setMemberStatus(s: State, a: Id, id: Id, status: Member['status']) { perm(s, a, 'member.manage'); const m = find(s.members, id, 'Anggota'); need(!(status === 'nonaktif' && id === a), 'Kamu tidak bisa menonaktifkan akunmu sendiri.'); log(s, a, 'Mengubah status akun', m.name, { before: m.status, after: status }); m.status = status; }
export function grantRole(s: State, a: Id, x: { memberId: Id; role: RoleKey; divisionId?: Id; bidang?: BidangId }) {
  const m = find(s.members, x.memberId, 'Anggota'); if (!can(s, a, 'role.manage')) { need(x.divisionId && ['staf', 'magang'].includes(x.role)); perm(s, a, 'staff.manage', x.divisionId); } const divRole = ['magang', 'staf', 'kadiv'].includes(x.role); if (divRole) need(x.divisionId, 'Pilih divisi.'); if (x.role === 'kabid') need(x.bidang, 'Pilih bidang.'); const periodId = s.periods.find((p) => p.active)!.id;
  need(!s.assignments.some((r) => !r.revokedAt && r.periodId === periodId && r.memberId === x.memberId && r.role === x.role && r.divisionId === (divRole ? x.divisionId : undefined) && r.bidang === (x.role === 'kabid' ? x.bidang : undefined)), `${m.name} sudah memegang peran ini.`);
  s.assignments.push({ id: uid(), memberId: x.memberId, role: x.role, divisionId: divRole ? x.divisionId : undefined, bidang: x.role === 'kabid' ? x.bidang : undefined, periodId, grantedBy: a, grantedAt: nowIso(), denied: x.role === 'magang' ? ['post.publish', 'attendance.review'] : undefined }); const label = `${ROLE_LABEL[x.role]} ${divName(s, x.divisionId)}`.trim(); log(s, a, 'Memberi peran', m.name, { after: label }); notify(s, [x.memberId], 'Peran baru', label, '/profil');
}
export function addInterns(s: State, a: Id, divisionId: Id, nims: string[]) { perm(s, a, 'staff.manage', divisionId); const missing: string[] = []; let added = 0; for (const nim of nims) { const m = s.members.find((x) => x.nim === nim && x.status === 'aktif'); if (!m) { missing.push(nim); continue; } if (divisionsOf(s, m.id).includes(divisionId)) continue; grantRole(s, a, { memberId: m.id, role: 'magang', divisionId }); added++; } return { added, missing }; }
export function revokeRole(s: State, a: Id, id: Id) { const r = find(s.assignments, id, 'Peran'); if (!can(s, a, 'role.manage')) { need(r.divisionId && ['staf', 'magang'].includes(r.role)); perm(s, a, 'staff.manage', r.divisionId); } if (r.role === 'superadmin') need(s.assignments.filter((x) => x.role === 'superadmin' && !x.revokedAt && x.periodId === r.periodId).length > 1, 'Harus ada minimal satu Super Admin.'); r.revokedAt = nowIso(); log(s, a, 'Mencabut peran', nameOf(s, r.memberId), { before: `${ROLE_LABEL[r.role]} ${divName(s, r.divisionId)}`.trim() }); }
export function setDenied(s: State, a: Id, id: Id, p: Perm, denied: boolean) { const r = find(s.assignments, id, 'Peran'); need(r.role !== 'kadiv' || can(s, a, 'role.manage')); need(can(s, a, 'role.manage') || can(s, a, 'staff.manage', r.divisionId)); r.denied = denied ? [...new Set([...(r.denied ?? []), p])] : (r.denied ?? []).filter((x) => x !== p); log(s, a, denied ? 'Membatasi izin' : 'Membuka izin', nameOf(s, r.memberId), { after: PERM_LABEL[p] }); }
export function setCapability(s: State, a: Id, divisionId: Id, p: Perm, on: boolean) { perm(s, a, 'role.manage'); const d = find(s.divisions, divisionId, 'Divisi'); d.capabilities = on ? [...new Set([...d.capabilities, p])] : d.capabilities.filter((x) => x !== p); log(s, a, on ? 'Memberi kewenangan divisi' : 'Mencabut kewenangan divisi', d.name, { after: PERM_LABEL[p] }); }
export function startPeriod(s: State, a: Id, name: string, successorId: Id) { perm(s, a, 'role.manage'); const n = text(name, 'Nama periode', 60); const m = find(s.members, successorId, 'Penerus'); s.periods.forEach((p) => (p.active = false)); const id = uid(); s.periods.push({ id, name: n, active: true }); s.assignments.push({ id: uid(), memberId: m.id, role: 'superadmin', periodId: id, grantedBy: a, grantedAt: nowIso() }); log(s, a, 'Memulai periode baru', n, { after: `Super Admin: ${m.name}` }); }
export function saveSettings(s: State, a: Id, x: Partial<Settings>) { perm(s, a, 'settings.manage'); const before = JSON.stringify({ minReadSeconds: s.settings.minReadSeconds, photoDays: s.settings.photoDays }); Object.assign(s.settings, x); log(s, a, 'Mengubah pengaturan', Object.keys(x).join(', '), { before, after: JSON.stringify({ minReadSeconds: s.settings.minReadSeconds, photoDays: s.settings.photoDays }) }); }
export function saveScoreSettings(s: State, a: Id, x: Settings['score']) { need(can(s, a, 'score.manage') || isLeader(s, a)); const before = `minimum ${s.settings.score.minimum}, ${s.settings.score.showMinimum ? 'ditampilkan' : 'disembunyikan'}`; s.settings.score = x; log(s, a, 'Mengubah parameter penilaian', 'Rapor', { before, after: `minimum ${x.minimum}, ${x.showMinimum ? 'ditampilkan' : 'disembunyikan'}` }); }
export function readNotif(s: State, a: Id, id: Id | 'semua') { s.notifs.forEach((n) => { if ((id === 'semua' || n.id === id) && (n.to === 'all' || n.to.includes(a)) && !n.readBy.includes(a)) n.readBy.push(a); }); }
export const hasRole = (s: State, id: Id, role: RoleKey) => rolesOf(s, id).some((r) => r.role === role);
