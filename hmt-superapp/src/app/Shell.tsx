import { Bell, BookOpenText, CalendarDays, Files, HandHelping, Megaphone, Network, EllipsisVertical, GraduationCap, House, Kanban, LogOut, Palette, Search, SlidersHorizontal, UserRound, UsersRound, ChartNoAxesColumn, Globe } from 'lucide-react';
import * as DM from '@radix-ui/react-dropdown-menu';
import { useEffect, useState, type ReactNode } from 'react';
import { Link, NavLink, useLocation } from 'react-router';
import { dispatch, setUser } from '@/lib/store';
import { notifsOf, openSessions, pendingConfirmations, recordOf, unread } from '@/lib/selectors';
import { roleTitle } from '@/lib/permissions';
import { giveConsent } from '@/lib/actions';
import { useMe } from './me';
import { Mark } from './ui/Pit';
import { Avatar, Button, Modal, cx, run } from './ui/kit';

export const Strata = ({ className }: { className?: string }) => (
  <svg viewBox="0 0 240 92" preserveAspectRatio="none" aria-hidden="true" className={className}>
    {[['#CB181D', 10], ['#EF3B2C', 26], ['#FB6A4A', 40], ['#FC9272', 52], ['#FCBBA1', 63], ['#F7BC53', 72], ['#0E367C', 80]].map(([c, y], i) => <path key={i} fill={c as string} d={`M0 ${y as number + (i % 2 ? 4 : 0)}C50 ${y as number - 7} 90 ${y as number + 9} 138 ${y as number + 1}S210 ${y as number - 6} 240 ${y as number + 3}V92H0Z`} />)}
  </svg>
);

export default function Shell({ children }: { children: ReactNode }) {
  const { s, id, me, officer, divisions } = useMe(); const loc = useLocation();
  const fresh = notifsOf(s, id).filter((n) => !n.readBy.includes(id)).length;
  const todo = openSessions(s, id).filter((x) => !recordOf(s, x.session.id, id)).length + pendingConfirmations(s, id).length, docs = unread(s, id).length;
  const main = [
    { to: '/', label: 'Home', icon: House, n: todo }, { to: '/jadwal', label: 'Jadwal', icon: CalendarDays }, { to: '/akademik', label: 'Akademik', icon: GraduationCap },
  ];
  const hmt = [{ to: '/hmt/kabar', label: 'Kabar', icon: Megaphone }, { to: '/hmt/dokumen', label: 'Dokumen', icon: Files, n: docs }, { to: '/hmt/layanan', label: 'Layanan', icon: HandHelping }, { to: '/hmt/divisi', label: 'Divisi', icon: Network }];
  // Di layar lebar Profil ada di pojok kiri bawah. Di HP tetap di ujung kanan bilah bawah.
  const bawah = [...main, { to: '/hmt', label: 'HMT', icon: BookOpenText, n: docs }, { to: '/profil', label: 'Profil', icon: UserRound }];
  const more = [{ to: '/rapor', label: 'Rapor', icon: ChartNoAxesColumn }, { to: '/anggota', label: 'Direktori anggota', icon: UsersRound }, { to: '/desain', label: 'Permintaan desain', icon: Palette }, ...(divisions.length ? [{ to: '/papan', label: 'Papan tugas', icon: Kanban }] : []), ...(officer ? [{ to: '/kelola', label: 'Kelola', icon: SlidersHorizontal }] : [])];
  const side = (x: { to: string; label: string; icon: typeof House; n?: number }) => (
    <NavLink key={x.to} to={x.to} end={x.to === '/'} className={({ isActive }) => cx('flex min-h-10 items-center gap-3 rounded-control px-3 font-medium transition-colors', isActive ? 'bg-white text-r600' : 'text-white/90 hover:bg-white/12')}>
      {({ isActive }) => <><x.icon className="size-[19px] shrink-0" aria-hidden />{x.label}{!!x.n && <span className={cx('num ml-auto rounded-full px-2 text-[13px] font-bold', isActive ? 'bg-r50 text-r600' : 'bg-yellow text-ink')}>{x.n}<span className="sr-only"> belum dikerjakan</span></span>}</>}
    </NavLink>
  );
  const [privacy, setPrivacy] = useState(false); const agreed = s.consents.some((c) => c.memberId === id && c.purpose === 'privasi' && !c.withdrawnAt);
  useEffect(() => { if (!agreed) setPrivacy(true); }, [agreed]);
  return (
    <div className="min-h-dvh lg:grid lg:grid-cols-[248px_1fr]">
      <a href="#isi" className="sr-only z-[90] rounded bg-white px-4 py-2 font-semibold focus:not-sr-only focus:fixed focus:top-2 focus:left-2">Langsung ke isi</a>
      <aside className="sticky top-0 hidden h-dvh flex-col overflow-hidden bg-r600 text-white lg:flex">
        <div className="flex items-center justify-between gap-2 pt-5 pr-3 pb-4 pl-5"><Link to="/" className="flex min-h-11 items-center gap-2.5"><Mark className="size-9" light /><span className="display text-xl">HMT-ITB</span></Link><Inbox n={fresh} /></div>
        <Link to="/cari" className="mx-3 mb-3 flex min-h-11 items-center gap-3 rounded-control bg-white/12 px-3 text-white/85 hover:bg-white/20"><Search className="size-[18px]" aria-hidden />Cari</Link>
        <div className="scroll-y min-h-0 flex-1 overflow-y-auto pb-2">
          <nav aria-label="Menu utama" className="space-y-0.5 px-3">{main.map(side)}</nav>
          <div className="mx-6 my-2.5 h-px bg-white/20" />
          <nav aria-labelledby="menu-hmt" className="space-y-0.5 px-3"><h2 id="menu-hmt" className="px-3 pb-1 text-sm font-semibold text-r100">HMT</h2>{hmt.map(side)}</nav>
          <div className="mx-6 my-2.5 h-px bg-white/20" />
          <nav aria-label="Menu lain" className="space-y-0.5 px-3">{more.map(side)}</nav>
        </div>
        <div><div className="flex items-center gap-1 border-t border-white/20 px-3 pt-2 pb-2"><NavLink to="/profil" className={({ isActive }) => cx('flex min-h-14 min-w-0 flex-1 items-center gap-2.5 rounded-control px-2 transition-colors', isActive ? 'bg-white text-r600' : 'hover:bg-white/12')}>{({ isActive }) => <><Avatar name={me.name} /><span className="min-w-0 flex-1 leading-tight"><span className="block truncate font-semibold">{me.name}</span><span className={cx('block truncate text-sm', isActive ? 'text-mute' : 'text-white/80')}>Profil, {roleTitle(s, id)}</span></span></>}</NavLink><Account up /></div><Strata className="h-12 w-full [@media(max-height:820px)]:hidden" /></div>
      </aside>
      <div className="min-w-0">
        <header className="sticky top-0 z-30 flex h-14 items-center gap-1 bg-r600 px-3 text-white lg:hidden">
          <Link to="/" className="mr-auto flex min-h-11 items-center gap-2 px-1"><Mark className="size-7" light /><span className="display text-lg">HMT-ITB</span></Link>
          {officer && <Link to="/kelola" className="flex min-h-11 items-center gap-1.5 rounded-control px-2.5 text-sm font-semibold hover:bg-white/12"><SlidersHorizontal className="size-[18px]" aria-hidden />Kelola</Link>}
          <Link to="/cari" aria-label="Cari" className="grid size-11 place-items-center rounded-control hover:bg-white/12"><Search className="size-5" /></Link><Inbox n={fresh} /><Account />
        </header>
        <main id="isi" key={loc.pathname}>{children}</main>
      </div>
      <nav aria-label="Menu utama" className="fixed inset-x-0 bottom-0 z-30 grid grid-cols-5 border-t border-line bg-white pb-[env(safe-area-inset-bottom)] lg:hidden">
        {bawah.map((x) => <NavLink key={x.to} to={x.to} end={x.to === '/'} className={({ isActive }) => cx('relative flex min-h-[58px] flex-col items-center justify-center gap-1 text-xs font-semibold', isActive ? 'text-r500' : 'text-mute')}><span className="relative"><x.icon className="size-[22px]" aria-hidden />{!!x.n && <span className="num absolute -top-1.5 left-3.5 min-w-[18px] rounded-full bg-r500 px-1 text-center text-[11px] leading-[18px] font-bold text-white">{x.n}</span>}</span>{x.label}</NavLink>)}
      </nav>
      <Modal open={privacy} onClose={() => setPrivacy(false)} title="Sebelum mulai" footer={<Button variant="primary" onClick={() => { run(() => dispatch(giveConsent, 'privasi')); setPrivacy(false); }}>Saya mengerti</Button>}>
        <div className="space-y-3"><p>Web ini menyimpan nama, NIM, angkatan, jadwal, konfirmasi, presensi, dan rapormu untuk urusan himpunan. Nomor HP, tanggal lahir, dan alamat tertutup sampai kamu membukanya sendiri.</p><p>Data wajah diminta terpisah, boleh ditolak, dan bisa dihapus kapan saja. Presensi lewat petugas selalu tersedia.</p><p className="text-sm text-mute">Kamu sedang memakai akun demo. Semua data di sini karangan dan hanya tersimpan di browser ini. <a className="link" href="/privasi" target="_blank">Baca kebijakan privasi</a></p></div>
      </Modal>
      <span className="sr-only">{me.name}</span>
    </div>
  );
}
const Inbox = ({ n }: { n: number }) => <Link to="/notifikasi" aria-label={n ? `Notifikasi, ${n} belum dibaca` : 'Notifikasi'} className="relative grid size-11 place-items-center rounded-control hover:bg-white/12"><Bell className="size-5" />{n > 0 && <span className="num absolute top-1 right-0.5 min-w-[18px] rounded-full bg-yellow px-1 text-center text-[11px] leading-[18px] font-bold text-ink">{n > 9 ? '9+' : n}</span>}</Link>;
function Account({ up }: { up?: boolean }) {
  const { s, id, me } = useMe();
  return (
    <DM.Root>
      <DM.Trigger asChild>{up ? <button type="button" aria-label="Menu akun" className="grid size-11 shrink-0 place-items-center rounded-control hover:bg-white/12"><EllipsisVertical className="size-[18px]" aria-hidden /></button> : <button type="button" aria-label={`Akun ${me.name}`} className="ml-1 rounded-full"><Avatar name={me.name} className="size-9 text-[13px]" /></button>}</DM.Trigger>
      <DM.Portal><DM.Content side={up ? 'top' : 'bottom'} align="end" sideOffset={8} collisionPadding={12} className="z-50 w-64 rounded-xl border border-line bg-white p-1.5 shadow-pop">
        <div className="px-3 py-2"><p className="font-semibold">{me.name}</p><p className="text-sm text-mute">{roleTitle(s, id)}, angkatan {me.angkatan}</p></div>
        {[['/rapor', 'Rapor saya', ChartNoAxesColumn], ['/profil', 'Profil dan data saya', UserRound]].map(([to, t, I]) => { const Icon = I as typeof Bell; return <DM.Item key={to as string} asChild><Link to={to as string} className="flex min-h-10 items-center gap-2.5 rounded-lg px-3 outline-none data-[highlighted]:bg-r25"><Icon className="size-4 text-mute" aria-hidden />{t as string}</Link></DM.Item>; })}
        <DM.Item asChild><a href="/" className="flex min-h-10 items-center gap-2.5 rounded-lg px-3 outline-none data-[highlighted]:bg-r25"><Globe className="size-4 text-mute" aria-hidden />Halaman publik</a></DM.Item>
        <DM.Separator className="my-1 h-px bg-line" />
        <DM.Item onSelect={() => setUser(null)} className="flex min-h-10 cursor-pointer items-center gap-2.5 rounded-lg px-3 font-medium text-r600 outline-none data-[highlighted]:bg-r50"><LogOut className="size-4" aria-hidden />Ganti akun demo</DM.Item>
      </DM.Content></DM.Portal>
    </DM.Root>
  );
}
