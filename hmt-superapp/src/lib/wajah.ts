/**
 * Aturan biometrik wajah, tanpa kamera dan tanpa model supaya bisa diuji.
 * Mesinnya (MediaPipe + SFace) ada di wajah-mesin.ts.
 */
import type { FaceOutcome } from './types';

/** OpenCV memakai ambang kosinus 0,363 untuk SFace. Di sekitar ambang itu keputusan diserahkan ke petugas. */
export const AMBANG = { cocok: 0.45, ragu: 0.3, konsisten: 0.5 };

export const kosinus = (a: ArrayLike<number>, b: ArrayLike<number>) => { let d = 0, p = 0, q = 0; for (let i = 0; i < a.length; i++) { d += a[i] * b[i]; p += a[i] ** 2; q += b[i] ** 2; } return p && q ? d / Math.sqrt(p * q) : 0; };
/** Rata-rata pola yang sudah dinormalkan, dibulatkan agar ringan disimpan. */
export function gabung(xs: ArrayLike<number>[]): number[] { const n = xs[0].length, o = new Array<number>(n).fill(0); for (const x of xs) { const l = Math.hypot(...Array.from(x)) || 1; for (let i = 0; i < n; i++) o[i] += x[i] / l; } const l = Math.hypot(...o) || 1; return o.map((v) => Math.round((v / l) * 1e5) / 1e5); }
/** Semua potongan video harus wajah yang sama. */
export const konsisten = (xs: ArrayLike<number>[]) => { const m = gabung(xs); return xs.every((x) => kosinus(x, m) >= AMBANG.konsisten); };
export const putusan = (skor: number): FaceOutcome => (skor >= AMBANG.cocok ? 'cocok' : skor >= AMBANG.ragu ? 'ragu' : 'tidak');

/** Pembacaan satu bingkai video. `toleh` positif berarti menoleh ke kiri pemilik wajah. */
export interface Bingkai { wajah: number; toleh: number; tunduk: number; kedip: number; lebar: number; geser: number; terang: number }
export type Langkah = 'lurus' | 'kiri' | 'kanan' | 'kedip';
export const PERINTAH: Record<Langkah, string> = { lurus: 'Lihat lurus ke kamera', kiri: 'Tolehkan kepala ke kiri', kanan: 'Tolehkan kepala ke kanan', kedip: 'Kedipkan mata' };
export const LANGKAH_DAFTAR: Langkah[] = ['lurus', 'kiri', 'kanan', 'kedip', 'lurus'];
/** Tantangan acak, jadi rekaman lama tidak bisa diputar ulang begitu saja. */
export const langkahPresensi = (acak = Math.random()): Langkah[] => ['lurus', (['kiri', 'kanan', 'kedip'] as const)[Math.min(2, Math.floor(acak * 3))], 'lurus'];

export const menghadap = (b: Bingkai) => Math.abs(b.toleh) < 0.2 && b.tunduk > 0.4 && b.tunduk < 0.72;
/** Hal yang harus diperbaiki sebelum bingkai bisa dipakai. */
export function kendala(b: Bingkai): string | null {
  if (b.wajah === 0) return 'Wajah belum terlihat'; if (b.wajah > 1) return 'Pastikan hanya kamu di layar';
  if (b.terang < 45) return 'Terlalu gelap, cari cahaya'; if (b.terang > 235) return 'Terlalu silau';
  if (b.lebar < 0.2) return 'Dekatkan wajahmu'; if (b.lebar > 0.72) return 'Mundur sedikit'; if (b.geser > 0.24) return 'Posisikan wajah di tengah';
  return null;
}

export interface Sesi { langkah: Langkah[]; ke: number; tahan: number; /** Nilai kedip saat mata terbuka, berbeda tiap orang. */ dasar: number; tertutup: boolean; kosong: number; mulai: number; gagal?: string }
export const sesiBaru = (langkah: Langkah[], kini: number): Sesi => ({ langkah, ke: 0, tahan: 0, dasar: 1, tertutup: false, kosong: 0, mulai: kini });
export const selesai = (s: Sesi) => s.ke >= s.langkah.length;
export const BATAS_LANGKAH = 15_000;
/** Majukan sesi satu bingkai. `ambil` berarti bingkai ini layak dijadikan pola wajah. */
export function maju(s: Sesi, b: Bingkai, kini: number): { sesi: Sesi; ambil: boolean; pesan: string | null } {
  if (selesai(s) || s.gagal) return { sesi: s, ambil: false, pesan: null };
  const lanjut = (): Sesi => ({ ...s, ke: s.ke + 1, tahan: 0, dasar: 1, tertutup: false, kosong: 0, mulai: kini });
  const masalah = kendala(b), l = s.langkah[s.ke];
  // Wajah hilang di tengah video berarti orangnya bisa berganti, jadi ulang dari awal.
  if (b.wajah !== 1) { const kosong = s.kosong + 1; return s.ke > 0 && kosong > 12 ? { sesi: { ...sesiBaru(s.langkah, kini) }, ambil: false, pesan: 'Wajah sempat hilang, mulai lagi' } : { sesi: { ...s, kosong, tahan: 0 }, ambil: false, pesan: masalah }; }
  if (kini - s.mulai > BATAS_LANGKAH && s.ke > 0) return { sesi: { ...s, gagal: 'Gerakannya belum terbaca. Coba lagi di tempat yang lebih terang.' }, ambil: false, pesan: null };
  const t: Sesi = { ...s, kosong: 0 }; if (masalah && !((l === 'kiri' || l === 'kanan') && masalah === 'Posisikan wajah di tengah')) return { sesi: { ...t, tahan: 0 }, ambil: false, pesan: masalah };
  if (l === 'lurus') { if (!menghadap(b) || b.kedip > 0.45) return { sesi: { ...t, tahan: 0 }, ambil: false, pesan: null }; const tahan = t.tahan + 1; return { sesi: tahan >= 6 ? lanjut() : { ...t, tahan }, ambil: tahan % 2 === 0, pesan: null }; }
  if (l === 'kedip') { if (!menghadap(b)) return { sesi: t, ambil: false, pesan: 'Lihat lurus, lalu berkedip' }; const dasar = Math.min(t.dasar, b.kedip); if (t.tertutup && b.kedip < dasar + 0.12) return { sesi: lanjut(), ambil: false, pesan: null }; return { sesi: { ...t, dasar, tertutup: t.tertutup || (b.kedip > dasar + 0.2 && b.kedip > 0.3) }, ambil: false, pesan: null }; }
  const arah = l === 'kiri' ? b.toleh : -b.toleh; if (arah > 0.42) { const tahan = t.tahan + 1; return { sesi: tahan >= 2 ? lanjut() : { ...t, tahan }, ambil: false, pesan: null }; }
  return { sesi: { ...t, tahan: 0 }, ambil: false, pesan: arah < -0.3 ? 'Arah sebaliknya' : null };
}

/** Transformasi kemiripan (putar, skala, geser) dari lima titik wajah ke posisi baku SFace 112 x 112. */
const BAKU = [[38.2946, 51.6963], [73.5318, 51.5014], [56.0252, 71.7366], [41.5493, 92.3655], [70.7299, 92.2041]];
export function luruskan(p: [number, number][]): [number, number, number, number, number, number] {
  const n = 5, c = (q: number[][]) => [q.reduce((a, x) => a + x[0], 0) / n, q.reduce((a, x) => a + x[1], 0) / n], [mx, my] = c(p), [ux, uy] = c(BAKU); let a = 0, b = 0, v = 0;
  for (let i = 0; i < n; i++) { const x = p[i][0] - mx, y = p[i][1] - my, X = BAKU[i][0] - ux, Y = BAKU[i][1] - uy; a += x * X + y * Y; b += x * Y - y * X; v += x * x + y * y; }
  a /= v; b /= v; return [a, b, -b, a, ux - a * mx + b * my, uy - b * mx - a * my]; // urutan setTransform kanvas
}
