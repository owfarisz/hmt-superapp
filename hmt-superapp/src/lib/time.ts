// Semua waktu disimpan sebagai ISO UTC dan ditampilkan dalam WIB (UTC+7, tanpa DST).
const WIB = 7 * 3600_000;
export const DAY = 86_400_000;
export const MIN = 60_000;

export const nowIso = () => new Date().toISOString();
/** Tanggal WIB (YYYY-MM-DD) dari sebuah waktu. */
export const dateKey = (d: Date | string | number = new Date()) =>
  new Date(new Date(d).getTime() + WIB).toISOString().slice(0, 10);
/** Waktu ISO dari tanggal WIB + jam "HH:MM". */
export const at = (key: string, hm = '00:00') => new Date(`${key}T${hm}:00+07:00`).toISOString();
export const addDays = (key: string, n: number) => dateKey(new Date(at(key, '12:00')).getTime() + n * DAY);
/** 0 = Senin ... 6 = Minggu */
export const weekday = (key: string) => (new Date(`${key}T00:00:00Z`).getUTCDay() + 6) % 7;
export const monday = (key: string) => addDays(key, -weekday(key));
export const monthKey = (d: Date | string = new Date()) => dateKey(d).slice(0, 7);
export const addMonths = (month: string, n: number) => {
  const [y, m] = month.split('-').map(Number);
  return new Date(Date.UTC(y, m - 1 + n, 1)).toISOString().slice(0, 7);
};
export const hm = (iso: string) => new Date(new Date(iso).getTime() + WIB).toISOString().slice(11, 16);
export const clock = (iso: string) => hm(iso).replace(':', '.');
export const diffDays = (a: string, b: string) => Math.round((Date.parse(a) - Date.parse(b)) / DAY);

export const DAYS = ['Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu', 'Minggu'];
const MONTHS = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'];
const split = (key: string) => key.split('-').map(Number);

export const fmtDate = (d: string) => {
  const k = d.length === 10 ? d : dateKey(d); const [y, m, dd] = split(k);
  return `${dd} ${MONTHS[m - 1]} ${y}`;
};
export const fmtDay = (d: string) => {
  const k = d.length === 10 ? d : dateKey(d); const [, m, dd] = split(k);
  return `${DAYS[weekday(k)]}, ${dd} ${MONTHS[m - 1]}`;
};
export const fmtShort = (d: string) => {
  const k = d.length === 10 ? d : dateKey(d); const [, m, dd] = split(k);
  return `${dd} ${MONTHS[m - 1].slice(0, 3)}`;
};
export const fmtMonth = (m: string) => `${MONTHS[Number(m.slice(5, 7)) - 1]} ${m.slice(0, 4)}`;
export const fmtDateTime = (iso: string) => `${fmtShort(iso)}, ${clock(iso)}`;

/** "Hari ini", "Besok", atau nama hari dan tanggal. */
export const relDay = (d: string) => {
  const k = d.length === 10 ? d : dateKey(d); const n = diffDays(k, dateKey());
  if (n === 0) return 'Hari ini'; if (n === 1) return 'Besok'; if (n === -1) return 'Kemarin';
  return fmtDay(k);
};
export const ago = (iso: string) => {
  const m = Math.round((Date.now() - Date.parse(iso)) / MIN);
  if (m < 1) return 'baru saja'; if (m < 60) return `${m} menit lalu`;
  if (m < 1440) return `${Math.round(m / 60)} jam lalu`; if (m < 10080) return `${Math.round(m / 1440)} hari lalu`;
  return fmtShort(iso);
};
export const until = (iso: string) => {
  const m = Math.round((Date.parse(iso) - Date.now()) / MIN);
  if (m <= 0) return 'sudah lewat'; if (m < 60) return `${m} menit lagi`;
  if (m < 2880) return `${Math.round(m / 60)} jam lagi`; return `${Math.round(m / 1440)} hari lagi`;
};
