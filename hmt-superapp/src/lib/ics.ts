/** Membaca ekspor Google Calendar (.zip berisi .ics, atau .ics langsung). Semuanya di browser, tidak ada yang dikirim keluar. */
import { DAY, addDays, at, dateKey } from './time';

export interface IcsItem { uid: string; title: string; start: string; end: string; location: string; allDay?: boolean }
interface Prop { name: string; params: Record<string, string>; value: string }
interface Waktu { t: number; hari: boolean; tz?: string }
interface Raw { uid: string; title: string; location: string; start: Waktu; end: Waktu; rrule?: Record<string, string>; ex: number[]; rid?: number; batal: boolean }

const prop = (line: string): Prop | null => {
  let q = false, i = 0; for (; i < line.length; i++) { if (line[i] === '"') q = !q; else if (line[i] === ':' && !q) break; } if (i >= line.length) return null;
  const [name, ...ps] = line.slice(0, i).split(';'); return { name: name.toUpperCase(), value: line.slice(i + 1), params: Object.fromEntries(ps.map((p) => { const k = p.indexOf('='); return [p.slice(0, k).toUpperCase(), p.slice(k + 1).replace(/^"|"$/g, '')]; })) };
};
const teks = (v: string) => v.replace(/\\n/gi, ' ').replace(/\\([,;\\])/g, '$1').trim();

/** Jam dinding di sebuah zona waktu menjadi waktu UTC. Zona yang tidak dikenal dianggap WIB. */
function utcDari(y: number, m: number, d: number, h: number, mi: number, s: number, tz = 'Asia/Jakarta'): number {
  const dinding = Date.UTC(y, m - 1, d, h, mi, s);
  const selisih = (t: number) => { let f: Intl.DateTimeFormat; try { f = new Intl.DateTimeFormat('en-US', { timeZone: tz, hourCycle: 'h23', year: 'numeric', month: 'numeric', day: 'numeric', hour: 'numeric', minute: 'numeric', second: 'numeric' }); } catch { return 7 * 3600_000; } const p = Object.fromEntries(f.formatToParts(t).map((x) => [x.type, Number(x.value)])); return Date.UTC(p.year, p.month - 1, p.day, p.hour, p.minute, p.second) - t; };
  const a = dinding - selisih(dinding); return dinding - selisih(a);
}
function waktu(p: Prop): Waktu | null {
  const m = p.value.trim().match(/^(\d{4})(\d\d)(\d\d)(?:T(\d\d)(\d\d)(\d\d)(Z)?)?$/); if (!m) return null; const [y, mo, d, h, mi, s] = m.slice(1, 7).map((x) => Number(x ?? 0));
  if (!m[4]) return { t: Date.parse(at(`${m[1]}-${m[2]}-${m[3]}`)), hari: true };
  return m[7] ? { t: Date.UTC(y, mo - 1, d, h, mi, s), hari: false, tz: 'UTC' } : { t: utcDari(y, mo, d, h, mi, s, p.params.TZID), hari: false, tz: p.params.TZID };
}
const durasi = (v: string) => { const m = v.match(/^P(?:(\d+)W)?(?:(\d+)D)?(?:T(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?)?$/); return m ? ((+(m[1] ?? 0) * 7 + +(m[2] ?? 0)) * 86400 + +(m[3] ?? 0) * 3600 + +(m[4] ?? 0) * 60 + +(m[5] ?? 0)) * 1000 : 3600_000; };

const HARI = ['MO', 'TU', 'WE', 'TH', 'FR', 'SA', 'SU'];
/** Jabarkan pengulangan. Mencakup pola yang dibuat Google Calendar: harian, mingguan per hari, bulanan, dan tahunan. */
function ulang(r: Raw, dari: number, sampai: number): number[] {
  const R = r.rrule!, n = Math.max(1, Number(R.INTERVAL ?? 1)), batas = R.COUNT ? Number(R.COUNT) : Infinity, u = R.UNTIL ? waktu({ name: '', params: {}, value: R.UNTIL }) : null, akhir = Math.min(sampai, u ? u.t + (u.hari ? DAY - 1 : 0) : Infinity);
  const k0 = dateKey(r.start.t), jam = r.start.t - Date.parse(at(k0)), tgl = (k: string) => Date.parse(at(k)) + jam, out: number[] = []; let hit = 0;
  const masuk = (t: number) => { if (t < r.start.t) return true; if (t > akhir || hit >= batas) return false; hit++; if (t >= dari - 31 * DAY) out.push(t); return true; };
  const by = (R.BYDAY ?? '').split(',').filter(Boolean).map((x) => ({ ke: Number(x.slice(0, -2)) || 0, d: HARI.indexOf(x.slice(-2)) })), wd = (k: string) => (new Date(`${k}T00:00:00Z`).getUTCDay() + 6) % 7;
  if (R.FREQ === 'DAILY') { for (let i = 0; i < 6000; i++) { const k = addDays(k0, i * n); if (by.length && !by.some((b) => b.d === wd(k))) { if (tgl(k) > akhir) break; continue; } if (!masuk(tgl(k))) break; } }
  else if (R.FREQ === 'WEEKLY') { const awal = addDays(k0, -wd(k0)), hari = (by.length ? by.map((b) => b.d) : [wd(k0)]).sort((a, b) => a - b); for (let w = 0, jalan = true; jalan && w < 1500; w++) for (const h of hari) if (!masuk(tgl(addDays(awal, w * 7 * n + h)))) { jalan = false; break; } }
  else if (R.FREQ === 'MONTHLY' || R.FREQ === 'YEARLY') {
    const [y, m, d] = k0.split('-').map(Number), langkah = R.FREQ === 'YEARLY' ? 12 * n : n;
    for (let i = 0; i < 600; i++) { const b0 = new Date(Date.UTC(y, m - 1 + i * langkah, 1)), Y = b0.getUTCFullYear(), M = b0.getUTCMonth(), total = new Date(Date.UTC(Y, M + 1, 0)).getUTCDate(), kunci = (x: number) => new Date(Date.UTC(Y, M, x)).toISOString().slice(0, 10); let x = Number(R.BYMONTHDAY ?? d);
      if (by.length && by[0].ke) { const sama = Array.from({ length: total }, (_, j) => j + 1).filter((j) => wd(kunci(j)) === by[0].d); x = by[0].ke > 0 ? sama[by[0].ke - 1] : sama[sama.length + by[0].ke]; } else if (x < 0) x = total + x + 1;
      if (!x || x > total) { if (b0.getTime() > akhir) break; continue; } if (!masuk(tgl(kunci(x)))) break; }
  } else masuk(r.start.t);
  return out;
}

/** Ambil kejadian dari `dari` sampai `sampai` (kunci tanggal WIB). */
export function bacaIcs(src: string, dari: string, sampai: string): IcsItem[] {
  const lines = src.replace(/\r\n?/g, '\n').replace(/\n[ \t]/g, '').split('\n'), raws: Raw[] = []; let p: Prop[] | null = null, dalam = 0;
  for (const l of lines) {
    if (/^BEGIN:VEVENT/i.test(l)) { p = []; dalam = 0; continue; } if (!p) continue;
    if (/^END:VEVENT/i.test(l)) { const g = (n: string) => p!.find((x) => x.name === n), s0 = g('DTSTART') && waktu(g('DTSTART')!); if (s0) { const e0 = g('DTEND') && waktu(g('DTEND')!), rid = g('RECURRENCE-ID') && waktu(g('RECURRENCE-ID')!);
      raws.push({ uid: g('UID')?.value ?? `${s0.t}`, title: teks(g('SUMMARY')?.value ?? '') || 'Tanpa judul', location: teks(g('LOCATION')?.value ?? ''), start: s0, end: e0 || { ...s0, t: s0.t + (g('DURATION') ? durasi(g('DURATION')!.value) : s0.hari ? DAY : 3600_000) }, rrule: g('RRULE') && Object.fromEntries(g('RRULE')!.value.split(';').map((x) => x.split('=') as [string, string])), ex: p.filter((x) => x.name === 'EXDATE').flatMap((x) => x.value.split(',').map((v) => waktu({ ...x, value: v })?.t ?? 0)), rid: rid ? rid.t : undefined, batal: /CANCELLED/i.test(g('STATUS')?.value ?? '') }); } p = null; continue; }
    if (/^BEGIN:/i.test(l)) { dalam++; continue; } if (/^END:/i.test(l)) { dalam--; continue; } if (dalam === 0) { const x = prop(l); if (x) p.push(x); } // lewati VALARM
  }
  const a = Date.parse(at(dari)), b = Date.parse(at(addDays(sampai, 1))) - 1, ganti = new Set(raws.filter((r) => r.rid !== undefined).map((r) => r.uid + r.rid)), out = new Map<string, IcsItem>();
  for (const r of raws) { if (r.batal) continue; const lama = Math.max(0, r.end.t - r.start.t), mulai = r.rrule && r.rid === undefined ? ulang(r, a, b).filter((t) => !r.ex.includes(t) && !ganti.has(r.uid + t)) : [r.start.t];
    for (const t of mulai) { if (t > b || t + lama < a) continue; const uid = `${r.uid}|${r.rid ?? t}`;
      if (r.start.hari) for (let k = dateKey(t), i = 0; Date.parse(at(k)) < t + Math.max(lama, DAY) && i < 60; k = addDays(k, 1), i++) { if (k >= dari && k <= sampai) out.set(uid + k, { uid: uid + (i ? `+${i}` : ''), title: r.title, start: at(k), end: at(k, '23:59'), location: r.location, allDay: true }); }
      else out.set(uid, { uid, title: r.title, start: new Date(t).toISOString(), end: new Date(t + (lama || 30 * 60_000)).toISOString(), location: r.location }); } }
  return [...out.values()].sort((x, y) => x.start.localeCompare(y.start));
}

/** Keluarkan semua .ics dari zip ekspor Google. */
async function dariZip(buf: ArrayBuffer): Promise<{ nama: string; isi: string }[]> {
  const v = new DataView(buf), u = new Uint8Array(buf); let e = buf.byteLength - 22; while (e >= 0 && v.getUint32(e, true) !== 0x06054b50) e--; if (e < 0) throw new Error('zip');
  const out: { nama: string; isi: string }[] = []; let o = v.getUint32(e + 16, true);
  for (let i = v.getUint16(e + 10, true); i > 0; i--) { const cara = v.getUint16(o + 10, true), besar = v.getUint32(o + 20, true), asli = v.getUint32(o + 24, true), n = v.getUint16(o + 28, true), x = v.getUint16(o + 30, true), c = v.getUint16(o + 32, true), lokal = v.getUint32(o + 42, true), nama = new TextDecoder().decode(u.subarray(o + 46, o + 46 + n));
    if (/\.ics$/i.test(nama) && asli < 50_000_000) { const m = lokal + 30 + v.getUint16(lokal + 26, true) + v.getUint16(lokal + 28, true), data = u.slice(m, m + besar); out.push({ nama, isi: cara === 0 ? new TextDecoder().decode(data) : await new Response(new Blob([data]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).text() }); } o += 46 + n + x + c; }
  return out;
}
export async function bacaBerkas(f: Blob & { name?: string }, dari: string, sampai: string): Promise<IcsItem[]> {
  const buf = await f.arrayBuffer(), zip = new DataView(buf).byteLength > 4 && new DataView(buf).getUint32(0, true) === 0x04034b50;
  const isi = zip ? (await dariZip(buf)).map((x) => x.isi) : [new TextDecoder().decode(buf)]; if (!isi.length || !isi.some((x) => /BEGIN:VCALENDAR/i.test(x))) throw new Error('bukan kalender');
  return isi.flatMap((x) => bacaIcs(x, dari, sampai)).sort((x, y) => x.start.localeCompare(y.start));
}
