import { BookOpenCheck, BriefcaseBusiness, CalendarCheck2, ChartNoAxesColumn, Crown, GraduationCap, HandHeart, Palette, ShieldCheck, Sprout, UserRound, type LucideIcon } from 'lucide-react';
import { useState } from 'react';
import { isStale, resetDemo, setUser, useStore } from '@/lib/store';
import { demoAccounts } from '@/lib/seed';
import { memberOf, divName } from '@/lib/selectors';
import { rolesOf, ROLE_LABEL, BIDANG } from '@/lib/permissions';
import type { Member, State } from '@/lib/types';
import { Ask, Note, cx, toast } from '../ui/kit';
import { Mark } from '../ui/Pit';

const ICON: Record<string, [LucideIcon, string]> = {
  anggota: [UserRound, 'bg-r100 text-r600'], sekjen: [CalendarCheck2, 'bg-yellow text-ink'], pab: [BookOpenCheck, 'bg-r500 text-white'], msda: [ChartNoAxesColumn, 'bg-navy text-white'], psda: [Sprout, 'bg-sand text-ink'], kesra: [GraduationCap, 'bg-orange text-ink'],
  yb: [Palette, 'bg-brick text-white'], divisi: [HandHeart, 'bg-r200 text-ink'], kabid: [BriefcaseBusiness, 'bg-navy50 text-navy'], pimpinan: [Crown, 'bg-r600 text-white'], admin: [ShieldCheck, 'bg-ink text-white'],
};
function label(s: State, m: Member, key: string): [string, string] {
  const first = m.name.split(' ')[0], r = rolesOf(s, m.id)[0];
  if (key === 'anggota') return [first, `angkatan ${m.angkatan}, ${m.kelas}`];
  if (!r) return [first, 'tanpa peran'];
  if (key === 'divisi') return [first, divName(s, r.divisionId)];
  if (r.role === 'kabid') return [first, BIDANG.find((b) => b.id === r.bidang)!.name];
  return [first, ROLE_LABEL[r.role]];
}
export default function Login() {
  const s = useStore(); const [ask, setAsk] = useState(false); const stale = isStale();
  return (
    <div className="lg:grid lg:min-h-dvh lg:grid-cols-[minmax(0,1fr)_minmax(0,620px)]">
      <div className="relative h-44 overflow-hidden bg-r600 lg:sticky lg:top-0 lg:h-dvh">
        <img src="/media/helm.webp" alt="" className="absolute inset-0 size-full object-cover object-[50%_42%] lg:object-center" />
        <a href="/" className="absolute top-4 left-4 flex items-center gap-2.5 rounded-xl bg-white px-3 py-2 lg:top-8 lg:left-8"><Mark className="size-8" /><span className="display text-lg">HMT-ITB</span></a>
      </div>
      <main className="px-4 pt-6 pb-12 sm:px-10 lg:py-12">
        <div className="mx-auto max-w-[520px]">
          <h1 className="display text-[28px]">Mode demo: pilih akun</h1>
          <p className="mt-2 text-mute">Buka dua jendela browser dengan dua akun berbeda. Perubahan dari satu orang langsung muncul di layar yang lain.</p>
          {stale && <div className="mt-4"><Note>Tanggal pada data contoh sudah lewat. <button type="button" className="link" onClick={() => { resetDemo(); toast('Data contoh dimulai dari hari ini.'); }}>Mulai ulang dari hari ini</button></Note></div>}
          <div className="mt-6 space-y-3">
            {demoAccounts(s).map((g) => { const [Icon, tone] = ICON[g.key]; return (
              <section key={g.key} className="rounded-panel border border-line bg-white p-3.5 sm:p-4">
                <div className="mb-3 flex items-center gap-3"><span className={cx('grid size-11 shrink-0 place-items-center rounded-xl', tone)}><Icon className="size-5" aria-hidden /></span><div className="min-w-0"><h2 className="head text-base">{g.title}</h2><p className="text-sm text-mute">{g.menus}</p></div></div>
                <div className="grid grid-cols-2 gap-2">{g.ids.map((id) => { const m = memberOf(s, id); if (!m) return null; const [a, b] = label(s, m, g.key); return <button key={id} type="button" disabled={m.status !== 'aktif'} onClick={() => setUser(id)} className="min-h-12 rounded-control border border-line px-2 py-1.5 leading-tight transition-colors hover:border-r300 hover:bg-r25 active:bg-r50 disabled:opacity-45"><span className="font-semibold">{a}</span> <span className="block text-sm text-mute">{b}</span></button>; })}</div>
              </section>); })}
          </div>
          <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-line pt-5"><button type="button" onClick={() => setAsk(true)} className="link min-h-11">Reset data demo</button><a href="/" className="link inline-flex min-h-11 items-center">Lihat sebagai tamu</a></div>
        </div>
      </main>
      <Ask open={ask} onClose={() => setAsk(false)} title="Reset data demo?" submit="Reset data" body="Semua perubahan yang kamu buat di browser ini dihapus, lalu data contoh dimulai lagi dari hari ini." onYes={() => { resetDemo(); toast('Data demo sudah diulang.'); return true; }} />
    </div>
  );
}
