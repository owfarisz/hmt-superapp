import { describe, expect, test } from 'vitest';
import { LANGKAH_DAFTAR, gabung, konsisten, kosinus, langkahPresensi, luruskan, maju, putusan, selesai, sesiBaru, type Bingkai } from '@/lib/wajah';
const b = (x: Partial<Bingkai> = {}): Bingkai => ({ wajah: 1, toleh: 0, tunduk: 0.55, kedip: 0.1, lebar: 0.4, geser: 0.05, terang: 120, ...x });
const main = (langkah: Parameters<typeof sesiBaru>[0], frames: Bingkai[]) => { let s = sesiBaru(langkah, 0), ambil = 0; frames.forEach((f, i) => { const r = maju(s, f, i * 80); s = r.sesi; if (r.ambil) ambil++; }); return { s, ambil }; };
const n = (k: number, x?: Partial<Bingkai>) => Array.from({ length: k }, () => b(x));
describe('bukti hidup', () => {
  test('urutan lengkap lolos dan mengambil beberapa pola', () => { const r = main(LANGKAH_DAFTAR, [...n(6), ...n(2, { toleh: 0.5 }), ...n(2, { toleh: -0.5 }), ...n(2), ...n(1, { kedip: 0.8 }), ...n(1), ...n(6)]); expect(selesai(r.s)).toBe(true); expect(r.ambil).toBe(6); });
  test('foto diam tidak pernah lolos', () => { for (const a of [0, 0.5, 0.9]) { const r = main(langkahPresensi(a), n(400)); expect(selesai(r.s)).toBe(false); expect(r.s.gagal).toBeTruthy(); } });
  test('kedip terbaca untuk mata yang dasarnya sudah sipit', () => { expect(main(['kedip'], [...n(3, { kedip: 0.27 }), ...n(1, { kedip: 0.55 }), ...n(1, { kedip: 0.28 })]).s.ke).toBe(1); expect(main(['kedip'], [...n(20, { kedip: 0.27 }), ...n(20, { kedip: 0.33 })]).s.ke).toBe(0); });
  test('arah yang salah tidak dihitung', () => expect(main(['kiri'], n(10, { toleh: -0.6 })).s.ke).toBe(0));
  test('wajah hilang di tengah jalan mengulang dari awal', () => { const r = main(LANGKAH_DAFTAR, [...n(6), ...n(14, { wajah: 0 })]); expect(r.s.ke).toBe(0); });
  test('gelap dan dua wajah ditahan', () => { expect(maju(sesiBaru(['lurus'], 0), b({ terang: 20 }), 0).pesan).toMatch(/gelap/); expect(maju(sesiBaru(['lurus'], 0), b({ wajah: 2 }), 0).pesan).toMatch(/hanya kamu/); });
});
describe('pencocokan', () => {
  test('ambang keputusan', () => { expect([0.9, 0.45, 0.44, 0.3, 0.29].map(putusan)).toEqual(['cocok', 'cocok', 'ragu', 'ragu', 'tidak']); });
  test('video berisi dua orang ditolak', () => { const p = Array.from({ length: 128 }, (_, i) => Math.sin(i)), q = Array.from({ length: 128 }, (_, i) => Math.cos(i * 3)); expect(konsisten([p, p.map((x) => x * 1.1)])).toBe(true); expect(konsisten([p, p, p, q])).toBe(false); expect(kosinus(gabung([p, p]), p)).toBeCloseTo(1, 3); });
  test('lima titik mendarat di posisi baku', () => { const baku: [number, number][] = [[38.2946, 51.6963], [73.5318, 51.5014], [56.0252, 71.7366], [41.5493, 92.3655], [70.7299, 92.2041]], k = 3, t = 0.4; const p = baku.map(([x, y]): [number, number] => [k * (x * Math.cos(t) - y * Math.sin(t)) + 50, k * (x * Math.sin(t) + y * Math.cos(t)) - 20]); const [a, b1, c, d, e, f] = luruskan(p); p.forEach(([x, y], i) => { expect(a * x + c * y + e).toBeCloseTo(baku[i][0], 4); expect(b1 * x + d * y + f).toBeCloseTo(baku[i][1], 4); }); });
});
