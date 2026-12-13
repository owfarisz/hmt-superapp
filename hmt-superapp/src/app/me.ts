import { useMemo } from 'react';
import { useStore, useUser } from '@/lib/store';
import { can, divisionsOf } from '@/lib/permissions';
import { adminMenus, memberOf } from '@/lib/selectors';
import type { Perm } from '@/lib/types';
/** Data dan izin akun yang sedang masuk. Hanya dipakai di halaman setelah login. */
export function useMe() {
  const s = useStore(), id = useUser()!;
  return useMemo(() => { const menus = adminMenus(s, id); return { s, id, me: memberOf(s, id)!, can: (p: Perm, d?: string) => can(s, id, p, d), divisions: divisionsOf(s, id), menus, officer: Object.values(menus).some(Boolean) }; }, [s, id]);
}
export const rupiah = (n: number) => `Rp${n.toLocaleString('id-ID')}`;
export const angka = (n: number) => n.toLocaleString('id-ID');
