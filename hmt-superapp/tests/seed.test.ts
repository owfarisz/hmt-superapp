import { expect, test } from 'vitest';
import { seed, demoAccounts } from '@/lib/seed';
test('data contoh konsisten', () => {
  const s = seed();
  expect(s.members).toHaveLength(140);
  expect(new Set(s.members.map((m) => m.nim)).size).toBe(140);
  const ids = new Set(s.members.map((m) => m.id));
  for (const g of demoAccounts(s)) { expect(g.ids.length).toBeGreaterThan(0); for (const i of g.ids) expect(ids.has(i)).toBe(true); }
  const v = s.docs[0].versions.at(-1)!;
  expect(s.receipts.filter((r) => r.versionId === v.id && r.doneAt)).toHaveLength(v.threshold - 1);
  const size = JSON.stringify(s).length; console.log('ukuran state', Math.round(size / 1024), 'KB', new Set(s.members.map((m) => m.name)).size, 'nama unik');
  expect(size).toBeLessThan(1_500_000);
});
