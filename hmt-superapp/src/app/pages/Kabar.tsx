import { CalendarDays, MapPin, Pencil, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { useParams } from 'react-router';
import { addPostComment, deletePostComment, toggleRsvp } from '@/lib/actions';
import { divName, nameOf, postsFor } from '@/lib/selectors';
import { dispatch } from '@/lib/store';
import { ago, clock, fmtDateTime, fmtDay } from '@/lib/time';
import { useMe } from '../me';
import { NotFound } from '../ui/NotFound';
import { Peserta } from '../ui/Ikut';
import { CAT } from '../ui/PostCard';
import { Avatar, Bar, BareInput, Button, Chip, Ext, IconButton, LinkButton, Page, Panel, run, toast } from '../ui/kit';
export default function Kabar() {
  const { id: pid } = useParams(); const { s, id, me, can } = useMe(); const [t, setT] = useState(''); const p = postsFor(s, id).find((x) => x.id === pid) ?? s.posts.find((x) => x.id === pid && can('post.publish', x.divisionId)); if (!p) return <NotFound />;
  const go = s.rsvps.filter((r) => r.postId === p.id), mine = go.some((r) => r.memberId === id), closed = p.rsvp && Date.parse(p.rsvp.deadline) < Date.now(), full = p.rsvp && go.length >= p.rsvp.quota, cm = s.postComments.filter((c) => c.postId === p.id);
  return <Page title={p.title} sub={`${divName(s, p.divisionId)}, ${ago(p.publishAt)}`} back={{ to: '/hmt/kabar', label: 'Kabar' }} actions={can('post.publish', p.divisionId) && <LinkButton small to={`/kelola/konten?ubah=${p.id}`} icon={Pencil}>Edit</LinkButton>}>
    <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_320px]">
      <article className="min-w-0">{p.image && <figure className="mb-5"><img src={p.image} alt="" className="max-h-[440px] w-full rounded-panel object-cover" />{p.credit && <figcaption className="mt-1.5 text-sm text-mute">Foto: {p.credit}</figcaption>}</figure>}<Chip tone={CAT[p.category][1]}>{CAT[p.category][0]}</Chip><div className="mt-4 max-w-[65ch] space-y-4 text-[17px] leading-relaxed">{p.body.split(/\n{2,}/).map((x, i) => <p key={i} className="whitespace-pre-line">{x}</p>)}</div>{p.links.length > 0 && <div className="mt-5 flex flex-wrap gap-x-5 gap-y-2">{p.links.map((l) => <Ext key={l.url} href={l.url}>{l.label}</Ext>)}</div>}
        <section className="mt-8 max-w-[65ch] border-t border-line pt-5"><h2 className="head text-[17px]">Komentar</h2><ul className="mt-3 space-y-4">{cm.map((c) => <li key={c.id} className="flex gap-3"><Avatar name={nameOf(s, c.memberId)} /><div className="min-w-0 flex-1"><p className="text-sm"><span className="font-semibold">{nameOf(s, c.memberId)}</span> <span className="text-mute">{ago(c.at)}</span></p><p className="break-words">{c.body}</p></div>{(c.memberId === id || can('post.publish', p.divisionId)) && <IconButton label="Hapus komentar" icon={Trash2} onClick={() => run(() => dispatch(deletePostComment, c.id), 'Komentar dihapus.')} />}</li>)}</ul>{!cm.length && <p className="mt-2 text-mute">Belum ada komentar.</p>}
          <form className="mt-4 flex gap-2" onSubmit={(e) => { e.preventDefault(); if (run(() => dispatch(addPostComment, p.id, t))) setT(''); }}><BareInput label="Tulis komentar" placeholder="Tulis komentar" value={t} onChange={(e) => setT(e.target.value)} maxLength={500} /><Button type="submit" variant="primary">Kirim</Button></form></section></article>
      {(p.rsvp || p.when) && <aside className="order-first lg:order-none"><Panel className="lg:sticky lg:top-6"><dl className="space-y-2">{p.when && <div className="flex gap-2.5"><dt><CalendarDays className="mt-0.5 size-[18px] text-mute" aria-label="Waktu" /></dt><dd className="font-medium">{fmtDay(p.when)}, {clock(p.when)}</dd></div>}{p.where && <div className="flex gap-2.5"><dt><MapPin className="mt-0.5 size-[18px] text-mute" aria-label="Tempat" /></dt><dd className="font-medium">{p.where}</dd></div>}</dl>
        {p.rsvp && <div className="mt-4 border-t border-line pt-4"><p className="num mb-2 text-sm"><span className="font-semibold">{go.length} dari {p.rsvp.quota}</span> slot terisi</p><Bar value={go.length} max={p.rsvp.quota} color="bg-orange" label="Kursi terisi" /><p className="mt-2 text-sm text-mute">Ditutup {fmtDateTime(p.rsvp.deadline)}</p><Button variant={mine ? 'secondary' : 'primary'} className="mt-3 w-full" disabled={!!closed || (!!full && !mine)} onClick={() => { const r = run(() => dispatch(toggleRsvp, p.id)); if (r !== undefined) toast(r ? 'Kamu terdaftar.' : 'Pendaftaranmu dibatalkan.'); }}>{closed ? 'Pendaftaran ditutup' : mine ? 'Batalkan pendaftaran' : full ? 'Kuota penuh' : 'Daftar ikut'}</Button>{!mine && !closed && !full && <p className="mt-2 text-sm text-mute">Terdaftar sebagai {me.name}, NIM {me.nim}.</p>}<div className="mt-4 border-t border-line pt-3"><h2 className="head mb-1">Siapa yang ikut</h2><Peserta postId={p.id} /></div></div>}</Panel></aside>}
    </div></Page>;
}
