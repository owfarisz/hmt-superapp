import { describe, expect, test } from 'vitest';
import { defaultWindow, distance, kelasFromNim, occurrences, photoVerdict, quorum, safeUrl, valuesFor, waLink, windowState } from '@/lib/rules';
import { at, dateKey, monday, weekday } from '@/lib/time';
import type { HEvent } from '@/lib/types';

describe('ambang kuorum', () => {
  test.each([[300, 151], [395, 198], [140, 71], [1, 1], [2, 2]])('n=%i → %i', (n, x) => expect(quorum(n)).toBe(x));
});
test('kelas dari NIM', () => { expect(kelasFromNim('12124001')).toBe('K1'); expect(kelasFromNim('12124002')).toBe('K2'); });
test('tanggal mengikuti WIB', () => {
  expect(dateKey('2026-12-13T17:30:00Z')).toBe('2026-12-14');
  expect(at('2026-12-14', '00:00')).toBe('2026-12-13T17:00:00.000Z');
  expect(weekday('2026-12-13')).toBe(6); expect(monday('2026-12-13')).toBe('2026-12-07');
});
test('jendela konfirmasi: dibuka Minggu, ditutup H-1', () => {
  const w = defaultWindow(at('2026-12-18', '19:00')); // Jumat
  expect(dateKey(w.opensAt)).toBe('2026-12-13'); expect(dateKey(w.closesAt)).toBe('2026-12-17');
  expect(windowState(w, Date.parse(w.opensAt) - 1)).toBe('belum'); expect(windowState(w, Date.parse(w.opensAt))).toBe('buka'); expect(windowState(w, Date.parse(w.closesAt))).toBe('tutup');
});
test('agenda berulang, libur, dan pindah jam', () => {
  const e = { id: 'x', source: 'kuliah', title: 'A', divisionId: 'kesra', start: at('2026-12-07', '07:00'), end: at('2026-12-07', '08:40'), location: 'R1', description: '', target: { angkatan: [] },
    weekly: { until: '2026-12-28', exceptions: [{ date: '2026-12-14', action: 'libur' }, { date: '2026-12-21', action: 'pindah', start: '10:00', end: '11:40', location: 'R2' }] } } as HEvent;
  const o = occurrences(e, '2026-12-01', '2027-01-31');
  expect(o.map((x) => x.date)).toEqual(['2026-12-07', '2026-12-14', '2026-12-21', '2026-12-28']);
  expect(o[1].cancelled).toBe(true); expect(o[2].location).toBe('R2'); expect(o[2].start).toBe(at('2026-12-21', '10:00'));
});
test('jarak dan hasil presensi foto', () => {
  const geo = { label: '', lat: -6.8915, lng: 107.6107, radius: 150 };
  expect(distance(geo, geo)).toBe(0); expect(distance(geo, { lat: -6.8925, lng: 107.6107 })).toBeGreaterThan(105); expect(distance(geo, { lat: -6.8925, lng: 107.6107 })).toBeLessThan(115);
  expect(photoVerdict('cocok', 40, 20, geo).status).toBe('hadir'); expect(photoVerdict('cocok', 151, 20, geo).status).toBe('ditinjau');
  expect(photoVerdict('cocok', 40, 500, geo).status).toBe('ditinjau'); expect(photoVerdict('cocok', undefined, undefined, geo).status).toBe('ditinjau');
  expect(photoVerdict('ragu', 1, 1, geo).status).toBe('ditinjau'); expect(photoVerdict('tidak', 1, 1, geo).status).toBe('ditinjau');
});
test('jumlah nilai diri per angkatan', () => expect([25, 24, 23, 22].map((a) => valuesFor(a, 25).length)).toEqual([6, 8, 10, 11]));
test('tautan aman', () => {
  expect(safeUrl('javascript:alert(1)')).toBeNull(); expect(safeUrl('data:text/html,x')).toBeNull(); expect(safeUrl('drive.google.com/a')).toBe('https://drive.google.com/a');
  expect(waLink('0812-3456', 'hai & halo')).toBe('https://wa.me/628123456?text=hai%20%26%20halo');
});
