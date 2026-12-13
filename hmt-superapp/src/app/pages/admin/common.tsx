import type { ReactNode } from 'react';
import { useMe } from '../../me';
import { Empty, Page } from '../../ui/kit';
/** Halaman pengurus. Menu yang tidak boleh dikelola juga tidak bisa dibuka lewat alamatnya. */
export function Admin({ menu, children, ...p }: { menu: keyof ReturnType<typeof useMe>['menus']; title: string; sub?: ReactNode; actions?: ReactNode; children: ReactNode; wide?: boolean; back?: { to: string; label: string } }) {
  const { menus } = useMe();
  return menus[menu] ? <Page back={{ to: '/kelola', label: 'Kelola' }} {...p}>{children}</Page> : <Page title={p.title} back={{ to: '/', label: 'Home' }}><Empty>Peranmu tidak punya akses ke halaman ini. Bila seharusnya punya, hubungi Super Admin.</Empty></Page>;
}
