import { Cake, Medal } from 'lucide-react';
import { useState } from 'react';
import { sendWish } from '@/lib/actions';
import { birthdays, memberOf, nameOf } from '@/lib/selectors';
import { dispatch } from '@/lib/store';
import { addDays, dateKey, fmtMonth, relDay } from '@/lib/time';
import { useMe } from '../me';
import { Avatar, BareInput, Button, Empty, Page, Panel, run } from '../ui/kit';
export const AWARD = { 'best-staff': 'Best staff', 'paling-hmt': 'Orang paling HMT', keseimbangan: 'Keseimbangan akademik dan HMT', lomba: 'Juara lomba' };
export default function Apresiasi() {
  const { s, id } = useMe(); const [t, setT] = useState(''); const today = birthdays(s), soon = Array.from({ length: 14 }, (_, i) => addDays(dateKey(), i + 1)).flatMap((k) => birthdays(s, k).map((m) => ({ m, k }))).slice(0, 8), months = [...new Set(s.awards.map((a) => a.month))].sort().reverse();
  return <Page title="Apresiasi" sub="Orang-orang yang membuat himpunan jalan." back={{ to: '/hmt/layanan', label: 'Layanan' }}><div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_340px]">
    <div className="space-y-7">{months.map((mo) => <section key={mo}><h2 className="head mb-3 text-[17px]">{fmtMonth(mo)}</h2><ul className="space-y-3">{s.awards.filter((a) => a.month === mo).map((a) => { const m = memberOf(s, a.memberId); return <li key={a.id} className="flex gap-4 rounded-panel border border-line bg-white p-4 sm:p-5"><span className="grid size-12 shrink-0 place-items-center rounded-full bg-yellow"><Medal className="size-6" aria-hidden /></span><div><p className="text-sm font-semibold text-r600">{AWARD[a.kind]}</p><p className="head text-lg">{m?.name} <span className="text-base font-normal text-mute">angkatan {m?.angkatan}</span></p><p className="mt-1">{a.note}</p></div></li>; })}</ul></section>)}{!months.length && <Empty>Belum ada penghargaan.</Empty>}</div>
    <aside className="space-y-5 max-lg:order-first">{today.map((m) => <section key={m.id} className="rounded-panel bg-yellow p-5 text-center"><Avatar name={m.name} className="mx-auto size-16 bg-white text-xl" /><h2 className="display mt-3 text-2xl">Habede Boss!</h2><p>{m.name}, angkatan {m.angkatan}</p><ul className="mt-4 space-y-1.5 text-left text-sm">{s.wishes.filter((w) => w.memberId === m.id).slice(-5).map((w) => <li key={w.id} className="rounded-lg bg-white/75 px-3 py-2"><span className="font-semibold">{nameOf(s, w.from)}: </span>{w.body}</li>)}</ul>{m.id !== id && <form className="mt-3 flex gap-2" onSubmit={(e) => { e.preventDefault(); if (run(() => dispatch(sendWish, m.id, t), 'Ucapan terkirim.')) setT(''); }}><BareInput label={`Ucapan untuk ${m.name}`} placeholder="Tulis ucapan" value={t} maxLength={200} onChange={(e) => setT(e.target.value)} /><Button type="submit" variant="primary">Kirim</Button></form>}</section>)}
      <Panel title="Ulang tahun berikutnya" sub="Hanya yang memilih ditampilkan.">{soon.length ? <ul className="divide-y divide-line">{soon.map(({ m, k }) => <li key={m.id} className="flex items-center gap-3 py-2.5"><Cake className="size-[18px] text-mute" aria-hidden /><span className="flex-1 font-medium">{m.name}</span><span className="text-sm text-mute">{relDay(k)}</span></li>)}</ul> : <Empty>Tidak ada dalam dua minggu ke depan.</Empty>}</Panel></aside>
  </div></Page>;
}
