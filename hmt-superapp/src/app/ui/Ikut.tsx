import { MapPin } from 'lucide-react';
import { useState } from 'react';
import { toggleRsvp } from '@/lib/actions';
import { divName, memberOf, upcoming } from '@/lib/selectors';
import { dispatch } from '@/lib/store';
import { DAYS, clock, dateKey, fmtDateTime, fmtDay, fmtShort, weekday } from '@/lib/time';
import type { Post } from '@/lib/types';
import { useMe } from '../me';
import { Avatar, Bar, Button, LinkButton, Modal, Panel, cx, run, toast } from './kit';

/** Daftar nama yang ikut. Terlihat oleh semua anggota, tanpa NIM atau kontak. */
export function Peserta({ postId }: { postId: string }) {
  const { s, id } = useMe(); const [all, setAll] = useState(false); const list = s.rsvps.filter((r) => r.postId === postId).map((r) => memberOf(s, r.memberId)).filter((m) => !!m).sort((a, b) => Number(b.id === id) - Number(a.id === id) || a.name.localeCompare(b.name));
  if (!list.length) return <p className="py-2 text-sm text-mute">Belum ada. Jadi yang pertama.</p>;
  return <><ul aria-label="Peserta">{(all ? list : list.slice(0, 6)).map((m) => <li key={m.id} className="flex items-center gap-2.5 py-1.5"><Avatar name={m.name} className="size-8 text-xs" /><span className="min-w-0 flex-1 truncate font-medium">{m.name}{m.id === id && ' (kamu)'}</span><span className="text-sm text-mute">{m.angkatan}</span></li>)}</ul>{list.length > 6 && <button type="button" onClick={() => setAll(!all)} className="link min-h-10 text-sm">{all ? 'Ringkas' : `Lihat semua ${list.length} orang`}</button>}</>;
}
function Tumpuk({ p }: { p: Post }) {
  const { s } = useMe(); const ms = s.rsvps.filter((r) => r.postId === p.id).map((r) => memberOf(s, r.memberId)).filter((m) => !!m); if (!ms.length) return null;
  return <span className="mt-1.5 flex items-center"><span className="flex -space-x-1">{ms.slice(0, 4).map((m) => <Avatar key={m.id} name={m.name} className="size-6 text-[10px] ring-2 ring-white" />)}</span><span className="num ml-2 text-sm text-mute">{ms.length} ikut</span></span>;
}
/** Event yang bisa diikuti. Satu ketukan menampilkan detail, siapa yang ikut, dan tombol daftar. */
export function Upcoming({ className }: { className?: string }) {
  const { s, id } = useMe(); const [pid, setPid] = useState<string | null>(null), [all, setAll] = useState(false); const list = upcoming(s, id), p = list.find((x) => x.id === pid); if (!list.length) return null;
  const n = (x: Post) => s.rsvps.filter((r) => r.postId === x.id).length, ikut = (x: Post) => s.rsvps.some((r) => r.postId === x.id && r.memberId === id);
  const tutup = !!p?.rsvp && Date.parse(p.rsvp.deadline) < Date.now(), penuh = !!p?.rsvp && n(p) >= p.rsvp.quota;
  return <Panel title="Upcoming events" className={className} action={list.length > 3 && <Button small variant="ghost" onClick={() => setAll(!all)}>{all ? 'Ringkas' : `Semua (${list.length})`}</Button>}>
    <ul className="-mx-2 -mb-2">{(all ? list : list.slice(0, 3)).map((x) => { const k = dateKey(x.when!), sisa = x.rsvp && x.rsvp.quota - n(x); return <li key={x.id}><button type="button" onClick={() => setPid(x.id)} className="group flex w-full gap-3.5 rounded-xl p-2 text-left transition-colors hover:bg-r25">
      <span className="grid h-fit w-14 shrink-0 place-content-center rounded-xl bg-r50 py-2 text-center leading-none text-r600"><span className="text-xs font-semibold">{DAYS[weekday(k)].slice(0, 3)}</span><span className="num display my-1 text-2xl">{Number(k.slice(8))}</span><span className="text-xs font-semibold">{fmtShort(k).split(' ')[1]}</span></span>
      <span className="min-w-0 flex-1 self-center"><span className="block font-semibold leading-snug group-hover:text-r500">{x.title}</span><span className="num mt-0.5 block text-sm text-mute">{clock(x.when!)}{x.where && `, ${x.where}`}</span>{x.rsvp && <span className={cx('mt-0.5 block text-sm font-semibold', ikut(x) ? 'text-navy' : 'text-r600')}>{ikut(x) ? 'Kamu sudah terdaftar' : sisa! > 0 ? `${sisa} slot tersisa` : 'Sudah penuh'}</span>}<Tumpuk p={x} /></span></button></li>; })}</ul>
    <Modal open={!!p} onClose={() => setPid(null)} title={p?.title ?? ''} sub={p && `${fmtDay(p.when!)}, ${clock(p.when!)}`} footer={p && <><LinkButton to={`/hmt/kabar/${p.id}`}>Buka detail</LinkButton>{p.rsvp && <Button variant={ikut(p) ? 'secondary' : 'primary'} disabled={tutup || (penuh && !ikut(p))} onClick={() => { const r = run(() => dispatch(toggleRsvp, p.id)); if (r !== undefined) toast(r ? 'Kamu terdaftar.' : 'Pendaftaranmu dibatalkan.'); }}>{tutup ? 'Pendaftaran ditutup' : ikut(p) ? 'Batal ikut' : penuh ? 'Sudah penuh' : 'Daftar ikut'}</Button>}</>}>
      {p && <>{p.image && <img src={p.image} alt="" className="mb-4 h-44 w-full rounded-xl object-cover" />}{p.where && <p className="flex items-center gap-2 font-medium"><MapPin className="size-4 text-mute" aria-hidden />{p.where}</p>}<p className="mt-2 line-clamp-4 text-mute">{p.body}</p><p className="mt-2 text-sm text-mute">Oleh {divName(s, p.divisionId)}</p>
        {p.rsvp ? <div className="mt-4 border-t border-line pt-4"><div className="mb-2 flex justify-between gap-3"><h3 className="head">Siapa yang ikut</h3><span className="num text-sm">{n(p)} dari {p.rsvp.quota}</span></div><Bar value={n(p)} max={p.rsvp.quota} color="bg-orange" label="Slot terisi" /><p className="mt-2 text-sm text-mute">Daftar sebelum {fmtDateTime(p.rsvp.deadline)}</p><div className="mt-2"><Peserta key={p.id} postId={p.id} /></div></div> : <p className="mt-4 rounded-xl bg-wash px-3.5 py-3 text-sm">Event ini terbuka, tidak perlu daftar.</p>}</>}</Modal>
  </Panel>;
}
