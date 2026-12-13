import type { Confirmation, EventKind, FaceOutcome, Geo, HEvent, Kelas, Member, Metric, ScoreSettings, Target, AttStatus } from './types';
import { at, dateKey, hm, weekday, addDays } from './time';

/** ½n + 1. n = 300 → 151, n = 395 → 198. */
export const quorum = (n: number) => Math.floor(n / 2) + 1;

/** NIM ganjil → K1, genap → K2. Bisa dikoreksi manual. */
export const kelasFromNim = (nim: string): Kelas => (Number(nim.at(-1)) % 2 === 1 ? 'K1' : 'K2');

export type WindowState = 'belum' | 'buka' | 'tutup';
export const windowState = (w: { opensAt: string; closesAt: string }, now = Date.now()): WindowState =>
  now < Date.parse(w.opensAt) ? 'belum' : now >= Date.parse(w.closesAt) ? 'tutup' : 'buka';

/** Jendela konfirmasi bawaan: dibuka Minggu sebelum agenda, ditutup H-1 pukul 21.00. */
export const defaultWindow = (startIso: string) => {
  const day = dateKey(startIso);
  const sunday = addDays(day, -(weekday(day) + 1));
  return { opensAt: at(sunday, '08:00'), closesAt: at(addDays(day, -1), '21:00') };
};

export const targets = (t: Target, m: Pick<Member, 'angkatan' | 'kelas'>, divisionIds: string[] = []) =>
  (t.angkatan.length === 0 || t.angkatan.includes(m.angkatan)) &&
  (!t.kelas || t.kelas === m.kelas) &&
  (!t.divisionId || divisionIds.includes(t.divisionId));

export interface Occurrence { event: HEvent; date: string; start: string; end: string; location: string; cancelled?: boolean; moved?: boolean; note?: string }
/** Bentangkan agenda berulang menjadi kejadian per tanggal, termasuk pengecualian libur dan pindah jam. */
export function occurrences(e: HEvent, from: string, to: string): Occurrence[] {
  const first = dateKey(e.start);
  if (!e.weekly) return first >= from && first <= to ? [{ event: e, date: first, start: e.start, end: e.end, location: e.location }] : [];
  const out: Occurrence[] = [];
  const last = e.weekly.until < to ? e.weekly.until : to;
  let d = first;
  while (d < from) d = addDays(d, 7);
  for (; d <= last; d = addDays(d, 7)) {
    const x = e.weekly.exceptions.find((q) => q.date === d);
    out.push({
      event: e, date: d,
      start: at(d, x?.start ?? hm(e.start)), end: at(d, x?.end ?? hm(e.end)),
      location: x?.location || e.location, cancelled: x?.action === 'libur', moved: x?.action === 'pindah', note: x?.note,
    });
  }
  return out;
}

/** Jarak dua koordinat dalam meter (haversine). */
export function distance(a: { lat: number; lng: number }, b: { lat: number; lng: number }) {
  const r = (x: number) => (x * Math.PI) / 180;
  const h = Math.sin(r(b.lat - a.lat) / 2) ** 2 + Math.cos(r(a.lat)) * Math.cos(r(b.lat)) * Math.sin(r(b.lng - a.lng) / 2) ** 2;
  return Math.round(2 * 6_371_000 * Math.asin(Math.sqrt(h)));
}

/** Tabel hasil presensi foto di TRD: hanya wajah cocok di dalam radius yang langsung hadir. */
export function photoVerdict(face: FaceOutcome, dist: number | undefined, accuracy: number | undefined, geo?: Geo): { status: AttStatus; reason: string } {
  if (face === 'tidak') return { status: 'ditinjau', reason: 'Wajah tidak cocok dengan data terdaftar' };
  if (face === 'ragu') return { status: 'ditinjau', reason: 'Wajah kurang jelas' };
  if (geo && dist === undefined) return { status: 'ditinjau', reason: 'Lokasi tidak terbaca' };
  if (geo && (accuracy ?? 0) > 200) return { status: 'ditinjau', reason: 'Akurasi lokasi terlalu rendah' };
  if (geo && dist! > geo.radius) return { status: 'ditinjau', reason: `Di luar radius ${geo.radius} m` };
  return { status: 'hadir', reason: 'Wajah dan lokasi cocok' };
}

export const tally = (wajib: Member[], confirmations: Confirmation[]) => {
  const by = new Map(confirmations.map((c) => [c.memberId, c.answer]));
  const hadir = wajib.filter((m) => by.get(m.id) === 'hadir');
  const izin = wajib.filter((m) => by.get(m.id) === 'izin');
  return { hadir, izin, kosong: wajib.filter((m) => !by.has(m.id)) };
};

export const points = (w: ScoreSettings['weights'], metric: Metric, kind: EventKind, count: number) =>
  w[metric][kind] * (metric === 'pendapat' ? Math.min(count, 3) : Math.min(count, 1));

/** Nilai diri PSDA: 6 nilai untuk angkatan termuda, lalu 8, 10, dan 11. */
export const VALUE_NAMES = ['Integritas', 'Tanggung jawab', 'Kepedulian', 'Disiplin', 'Kerja sama', 'Rasa ingin tahu', 'Komunikasi', 'Inisiatif', 'Kepemimpinan', 'Berpikir kritis', 'Keteladanan'];
export const valuesFor = (angkatan: number, youngest: number) => {
  const count = [6, 8, 10, 11][Math.min(3, Math.max(0, youngest - angkatan))];
  return VALUE_NAMES.slice(0, count);
};

export const waLink = (phone: string, text: string) =>
  `https://wa.me/${phone.replace(/\D/g, '').replace(/^0/, '62')}?text=${encodeURIComponent(text)}`;

/** Hanya http(s); selain itu ditolak agar javascript: tidak pernah jadi tautan. */
export const safeUrl = (raw: string): string | null => {
  const s = raw.trim(); if (!s) return null;
  try { const u = new URL(/^[a-z][a-z0-9+.-]*:/i.test(s) ? s : `https://${s}`); return /^https?:$/.test(u.protocol) && u.hostname.includes('.') ? u.href : null; } catch { return null; }
};
