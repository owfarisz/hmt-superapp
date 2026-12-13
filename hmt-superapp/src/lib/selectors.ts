import type { ContactKey, Doc, DocVersion, EventKind, HEvent, Id, Member, Metric, State } from './types';
import { can, canSeeConfirmations, divisionsOf, rolesOf } from './permissions';
import { occurrences, points, quorum, targets, windowState, type Occurrence } from './rules';
import { addDays, dateKey, monday } from './time';

export const memberOf = (s: State, id?: Id) => s.members.find((m) => m.id === id);
export const nameOf = (s: State, id?: Id) => memberOf(s, id)?.name ?? (id === 'sistem' ? 'Sistem' : 'Anggota');
export const divisionOf = (s: State, id?: Id) => s.divisions.find((d) => d.id === id);
export const divName = (s: State, id?: Id) => divisionOf(s, id)?.name ?? '';
export const active = (s: State) => s.members.filter((m) => m.status === 'aktif');
export const angkatans = (s: State) => [...new Set(s.members.map((m) => m.angkatan))].sort((a, b) => b - a);
export const contact = (s: State, key: ContactKey) => s.settings.contacts.find((c) => c.key === key);
/** Awal rentang "delapan minggu terakhir" yang dipakai rapor dan rekap. */
export const eightWeeks = () => addDays(dateKey(), -56);
export const youngest = (s: State) => Math.max(...s.members.map((m) => m.angkatan));

export const required = (s: State, e: HEvent): Member[] => active(s).filter((m) => targets(e.target, m, divisionsOf(s, m.id)));
export const isFor = (s: State, e: HEvent, id: Id) => { const m = memberOf(s, id); return !!m && targets(e.target, m, divisionsOf(s, id)); };

export interface AgendaItem { key: string; source: 'himpunan' | 'kuliah' | 'pribadi' | 'ujian'; title: string; start: string; end: string; location: string; note?: string; cancelled?: boolean; eventId?: Id; personalId?: Id; allDay?: boolean; gcal?: boolean }
/** Gabungan jadwal himpunan, kuliah, dan pribadi, urut jam. Tugas tampil di to-do. */
export function agenda(s: State, memberId: Id, from: string, to: string): AgendaItem[] {
  const occ: Occurrence[] = s.events.filter((e) => e.source !== 'tugas' && isFor(s, e, memberId)).flatMap((e) => occurrences(e, from, to));
  const shared = occ.map((o): AgendaItem => ({
    key: o.event.id + o.date, source: o.event.source as AgendaItem['source'], title: o.event.title, start: o.start, end: o.end, location: o.location, cancelled: o.cancelled,
    note: o.cancelled ? `Libur${o.note ? `: ${o.note}` : ''}` : o.moved ? `Pindah jam${o.note ? `: ${o.note}` : ''}` : o.event.source === 'kuliah' && o.event.description ? o.event.description : undefined, eventId: o.event.id,
  }));
  const own = s.personal.filter((p) => p.memberId === memberId && dateKey(p.start) >= from && dateKey(p.start) <= to)
    .map((p): AgendaItem => ({ key: p.id, source: 'pribadi', title: p.title, start: p.start, end: p.end, location: p.location, personalId: p.id, allDay: p.allDay, gcal: !!p.gcal }));
  return [...shared, ...own].sort((a, b) => Number(!!b.allDay) - Number(!!a.allDay) || a.start.localeCompare(b.start));
}

export interface TodoItem { id: Id; title: string; due?: string; done: boolean; from: 'pribadi' | 'kesra'; note?: string }
export function todos(s: State, memberId: Id): TodoItem[] {
  const done = new Set(s.taskDone.filter((t) => t.memberId === memberId).map((t) => t.eventId));
  const today = dateKey();
  return [
    ...s.events.filter((e) => e.source === 'tugas' && isFor(s, e, memberId) && dateKey(e.start) >= addDays(today, -7)).map((e): TodoItem => ({ id: e.id, title: e.title, due: e.start, done: done.has(e.id), from: 'kesra', note: e.description })),
    ...s.todos.filter((t) => t.memberId === memberId).map((t): TodoItem => ({ id: t.id, title: t.title, due: t.due, done: !!t.doneAt, from: 'pribadi' })),
  ].sort((a, b) => Number(a.done) - Number(b.done) || (a.due ?? '9').localeCompare(b.due ?? '9'));
}

// Dokumen
export const currentVersion = (d: Doc): DocVersion => d.versions[d.versions.length - 1];
export const versionById = (s: State, id: Id) => { for (const d of s.docs) { const v = d.versions.find((x) => x.id === id); if (v) return { doc: d, version: v }; } return undefined; };
export const readers = (s: State, versionId: Id) => s.receipts.filter((r) => r.versionId === versionId && r.doneAt).length;
export const receiptOf = (s: State, versionId: Id, memberId: Id) => s.receipts.find((r) => r.versionId === versionId && r.memberId === memberId);
export const reached = (s: State, v: DocVersion) => readers(s, v.id) >= v.threshold;
export type DocStage = 'dibaca' | 'siap' | 'koprik' | 'revisi' | 'menunggu' | 'sah';
export function docStage(s: State, d: Doc): DocStage {
  const v = currentVersion(d);
  if (s.ratifications.some((r) => r.items.some((i) => i.versionId === v.id && i.result === 'sah'))) return 'sah';
  const k = s.kopriks.filter((x) => x.versionId === v.id).at(-1);
  if (k?.status === 'berlangsung') return 'koprik';
  if (k?.status === 'selesai') return k.result === 'lanjut' ? 'menunggu' : 'revisi';
  return reached(s, v) ? 'siap' : 'dibaca';
}
export const STAGE_LABEL: Record<DocStage, string> = { dibaca: 'Tahap membaca', siap: 'Siap dikoprik', koprik: 'Koprik berlangsung', revisi: 'Menunggu revisi', menunggu: 'Menunggu pengesahan', sah: 'Sudah disahkan' };
export const unread = (s: State, memberId: Id) => s.docs.filter((d) => d.mandatory && !d.archivedAt && ['dibaca', 'siap', 'koprik'].includes(docStage(s, d)) && !receiptOf(s, currentVersion(d).id, memberId)?.doneAt);

// Presensi
export const openSessions = (s: State, memberId: Id) => s.sessions.filter((x) => !x.closedAt).map((x) => ({ session: x, event: s.events.find((e) => e.id === x.eventId)! })).filter((x) => x.event && isFor(s, x.event, memberId));
export const recordOf = (s: State, sessionId: Id, memberId: Id) => s.records.find((r) => r.sessionId === sessionId && r.memberId === memberId);
export function sessionStats(s: State, sessionId: Id) {
  const x = s.sessions.find((q) => q.id === sessionId)!, e = s.events.find((q) => q.id === x.eventId)!;
  const wajib = required(s, e), recs = s.records.filter((r) => r.sessionId === sessionId);
  const hadir = recs.filter((r) => r.status === 'hadir').length;
  return { event: e, session: x, wajib, recs, hadir, review: recs.filter((r) => r.status === 'ditinjau'), quorum: quorum(wajib.length), met: hadir >= quorum(wajib.length) };
}

// Hal yang perlu dikerjakan anggota
export const pendingConfirmations = (s: State, memberId: Id) =>
  s.events.filter((e) => e.confirm && windowState(e.confirm) === 'buka' && isFor(s, e, memberId) && !s.confirmations.some((c) => c.eventId === e.id && c.memberId === memberId));

// Rapor
export interface ScoreRow { event: HEvent; kind: EventKind; hadir: number; pendapat: number; points: number; adjusted: Metric[]; excused: boolean }
export function scoreRows(s: State, memberId: Id, from?: string, to?: string): ScoreRow[] {
  const divs = divisionsOf(s, memberId), m = memberOf(s, memberId)!;
  const sess = new Map<string, Id[]>(); s.sessions.forEach((x) => x.closedAt && sess.set(x.eventId, [...(sess.get(x.eventId) ?? []), x.id]));
  const mine = new Set(s.records.filter((r) => r.memberId === memberId && r.status === 'hadir').map((r) => r.sessionId));
  return s.events.filter((e) => e.source === 'himpunan' && e.kind && sess.has(e.id) && targets(e.target, m, divs) && (!from || dateKey(e.start) >= from) && (!to || dateKey(e.start) <= to)).map((e) => {
    const adj = s.adjustments.filter((a) => a.eventId === e.id && a.memberId === memberId);
    const last = (k: Metric) => adj.filter((a) => a.metric === k).at(-1)?.value;
    const hadir = last('hadir') ?? (sess.get(e.id)!.some((id) => mine.has(id)) ? 1 : 0);
    const pendapat = last('pendapat') ?? s.opinions.filter((o) => o.eventId === e.id && o.memberId === memberId).reduce((a, o) => a + o.count, 0);
    const w = s.settings.score.weights;
    return { event: e, kind: e.kind!, hadir, pendapat, points: points(w, 'hadir', e.kind!, hadir) + points(w, 'pendapat', e.kind!, pendapat), adjusted: [...new Set(adj.map((a) => a.metric))], excused: s.leaves.some((l) => l.eventId === e.id && l.memberId === memberId && l.status === 'diterima') };
  }).sort((a, b) => b.event.start.localeCompare(a.event.start));
}
export interface Summary { hadir: number; total: number; pendapat: number; percent: number; points: number; byKind: Record<EventKind, { hadir: number; total: number; pendapat: number }> }
export function summary(rows: ScoreRow[]): Summary {
  const z = () => ({ hadir: 0, total: 0, pendapat: 0 });
  const o: Summary = { hadir: 0, total: rows.length, pendapat: 0, percent: 0, points: 0, byKind: { kuorum: z(), nonkuorum: z(), rapat: z() } };
  for (const r of rows) { o.hadir += r.hadir; o.pendapat += r.pendapat; o.points += r.points; const k = o.byKind[r.kind]; k.total++; k.hadir += r.hadir; k.pendapat += r.pendapat; }
  o.percent = o.total ? Math.round((o.hadir / o.total) * 100) : 0; return o;
}
/** Dihitung sekaligus untuk semua anggota agar halaman rekap tetap ringan. */
export function allSummaries(s: State, from?: string, to?: string) {
  const w = s.settings.score.weights, closed = s.sessions.filter((x) => x.closedAt);
  const evById = new Map(s.events.map((e) => [e.id, e]));
  const sessEvent = new Map(closed.map((x) => [x.id, x.eventId]));
  const present = new Map<string, Set<Id>>(); s.records.forEach((r) => { const e = sessEvent.get(r.sessionId); if (e && r.status === 'hadir') (present.get(e) ?? present.set(e, new Set()).get(e)!).add(r.memberId); });
  const op = new Map<string, number>(); s.opinions.forEach((o) => op.set(o.eventId + o.memberId, (op.get(o.eventId + o.memberId) ?? 0) + o.count));
  const adj = new Map<string, number>(); s.adjustments.forEach((a) => adj.set(a.metric + a.eventId + a.memberId, a.value));
  const divs = new Map(s.members.map((m) => [m.id, divisionsOf(s, m.id)]));
  const events = [...new Set(closed.map((x) => x.eventId))].map((id) => evById.get(id)!).filter((e) => e?.kind && (!from || dateKey(e.start) >= from) && (!to || dateKey(e.start) <= to));
  return active(s).map((m) => {
    const o = { member: m, hadir: 0, total: 0, pendapat: 0, points: 0, percent: 0 };
    for (const e of events) { if (!targets(e.target, m, divs.get(m.id))) continue; o.total++;
      const h = adj.get('hadir' + e.id + m.id) ?? (present.get(e.id)?.has(m.id) ? 1 : 0), p = adj.get('pendapat' + e.id + m.id) ?? op.get(e.id + m.id) ?? 0;
      o.hadir += h; o.pendapat += p; o.points += points(w, 'hadir', e.kind!, h) + points(w, 'pendapat', e.kind!, p); }
    o.percent = o.total ? Math.round((o.hadir / o.total) * 100) : 0; return o;
  });
}
export const leaderboard = (s: State, weekOf = dateKey()) => { const from = monday(weekOf); return allSummaries(s, from, addDays(from, 6)).filter((x) => x.points > 0).sort((a, b) => b.points - a.points || b.percent - a.percent || a.member.name.localeCompare(b.member.name)); };

export function kpi(s: State, divisionId: Id) {
  const cards = s.cards.filter((c) => c.divisionId === divisionId), done = cards.filter((c) => c.status === 'done');
  const onTime = done.filter((c) => !c.due || (c.doneAt ?? '') <= c.due).length, now = new Date().toISOString();
  return { total: cards.length, done: done.length, onTime: done.length ? Math.round((onTime / done.length) * 100) : null, revisions: cards.reduce((a, c) => a + c.revisions, 0), late: cards.filter((c) => c.status !== 'done' && c.due && c.due < now).length };
}

// Konten
export const isLive = (p: { publishAt: string }) => Date.parse(p.publishAt) <= Date.now();
export const postsFor = (s: State, memberId: Id | null) => { const m = memberOf(s, memberId ?? undefined); return s.posts.filter((p) => isLive(p) && (m ? p.public || p.angkatan.length === 0 || p.angkatan.includes(m.angkatan) : p.public)).sort((a, b) => Number(!!b.pinned) - Number(!!a.pinned) || b.publishAt.localeCompare(a.publishAt)); };
export const raised = (c: { entries: { amount: number }[] }) => c.entries.reduce((a, e) => a + e.amount, 0);
/** Kegiatan yang belum lewat, yang paling dekat lebih dulu. */
export const upcoming = (s: State, memberId: Id) => { const now = new Date().toISOString(); return postsFor(s, memberId).filter((p) => p.when && p.when > now).sort((a, b) => a.when!.localeCompare(b.when!)); };
export const birthdays = (s: State, key = dateKey()) => active(s).filter((m) => m.visibility.birth && m.birth && m.birth.slice(5) === key.slice(5));

export const notifsOf = (s: State, id: Id) => s.notifs.filter((n) => n.to === 'all' || n.to.includes(id)).sort((a, b) => b.at.localeCompare(a.at));

// Pencarian menghormati hak akses pencari
export interface Hit { type: string; title: string; detail: string; href: string }
export function search(s: State, memberId: Id, q: string): Hit[] {
  const words = q.toLowerCase().split(/\s+/).filter(Boolean); if (!words.length) return [];
  const ok = (...t: (string | undefined | null)[]) => { const h = t.join(' ').toLowerCase(); return words.every((w) => h.includes(w)); };
  const me = memberOf(s, memberId)!; const hits: Hit[] = [];
  s.docs.filter((d) => ok(d.title, d.summary)).forEach((d) => hits.push({ type: 'Dokumen', title: d.title, detail: `${divName(s, d.divisionId)} · versi ${currentVersion(d).no}`, href: `/hmt/dokumen/${d.id}` }));
  for (const d of s.docs) currentVersion(d).pages.forEach((p, pi) => p.forEach((l, li) => { if (!ok(d.title) && ok(l)) hits.push({ type: 'Isi dokumen', title: l, detail: `${d.title}, halaman ${pi + 1}`, href: `/hmt/dokumen/${d.id}?hal=${pi + 1}&baris=${li + 1}` }); }));
  postsFor(s, memberId).filter((p) => ok(p.title, p.body)).forEach((p) => hits.push({ type: p.category === 'kajian' ? 'Kajian' : 'Kabar', title: p.title, detail: divName(s, p.divisionId), href: `/hmt/kabar/${p.id}` }));
  s.tutorials.forEach((t) => { const c = s.courses.find((x) => x.id === t.courseId); if (c && ok(t.title, c.name, t.tutor)) hits.push({ type: 'Tutor', title: t.title, detail: `${c.name} · angkatan ${c.angkatan}`, href: `/akademik/tutor/${c.id}` }); });
  s.events.filter((e) => e.source !== 'kuliah' && isFor(s, e, memberId) && ok(e.title, e.location)).forEach((e) => hits.push({ type: e.source === 'himpunan' ? 'Agenda' : 'Akademik', title: e.title, detail: e.location, href: `/agenda/${e.id}` }));
  s.sops.filter((x) => ok(x.title, x.body)).forEach((x) => hits.push({ type: 'SOP', title: x.title, detail: divName(s, x.divisionId), href: `/hmt/divisi/${x.divisionId}` }));
  s.experts.filter((x) => x.consent && ok(x.name, x.categories, x.skills)).forEach((x) => hits.push({ type: 'Direktori ahli', title: x.name, detail: `${x.categories} · ${x.skills}`, href: '/hmt/divisi/dkk' }));
  active(s).filter((m) => ok(m.name, `angkatan ${m.angkatan}`, m.visibility.nim || m.id === me.id ? m.nim : '')).forEach((m) => hits.push({ type: 'Anggota', title: m.name, detail: `Angkatan ${m.angkatan}`, href: `/anggota?id=${m.id}` }));
  return hits;
}

export const adminMenus = (s: State, id: Id) => {
  const has = (p: Parameters<typeof can>[2]) => can(s, id, p), lead = rolesOf(s, id).some((a) => ['kabid', 'ring0', 'kahim'].includes(a.role));
  return {
    agenda: has('event.manage') || has('academic.manage'), kehadiran: canSeeConfirmations(s, id), presensi: has('attendance.open') || has('attendance.review'),
    dokumen: has('document.publish'), kinerja: has('score.manage') || lead, nilai: has('values.manage'), konten: has('post.publish'), data: has('module.manage'),
    staf: has('staff.manage'), akun: has('member.manage'), pengaturan: has('settings.manage'), log: has('audit.view'),
  };
};
