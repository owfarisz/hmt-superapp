import { ArrowRight, BookOpenText, Cake, CalendarPlus, Camera, CheckCheck, ChevronDown, ClipboardCheck, Fingerprint, Megaphone, Plus, ScanFace, Trash2, type LucideIcon } from 'lucide-react';
import { useEffect, useState, type ReactNode } from 'react';
import { Link } from 'react-router';
import { deletePersonal, deleteTodo, saveTodo, toggleTodo } from '@/lib/actions';
import { agenda, birthdays, currentVersion, divName, openSessions, pendingConfirmations, postsFor, readers, recordOf, todos, unread } from '@/lib/selectors';
import { safeUrl } from '@/lib/rules';
import { dispatch } from '@/lib/store';
import { addDays, ago, at, clock, dateKey, fmtDate, fmtDay, fmtMonth, relDay, until } from '@/lib/time';
import { angka, useMe } from '../me';
import { DayList, Legend } from '../ui/Agenda';
import { Spark, change, fmtChange } from '../ui/Charts';
import { Upcoming } from '../ui/Ikut';
import { PersonalForm } from '../ui/Personal';
import { BareInput, Button, Chip, Empty, IconButton, Ext, List, Modal, Page, Panel, btn, cx, run } from '../ui/kit';

const greet = () => { const h = Number(clock(new Date().toISOString()).slice(0, 2)); return h < 11 ? 'Selamat pagi' : h < 15 ? 'Selamat siang' : h < 18 ? 'Selamat sore' : 'Selamat malam'; };
/** Presensi yang sedang dibuka: satu-satunya hal yang boleh berdiri di atas Today Agenda. */
function Live({ to, icon: Icon, title, detail }: { to: string; icon: LucideIcon; title: string; detail: string }) {
  return <li><Link to={to} className="group flex h-full items-center gap-3 rounded-panel bg-r500 px-4 py-3 text-white transition-colors hover:bg-r600">
    <Icon className="size-6 shrink-0" aria-hidden />
    <span className="min-w-0 flex-1"><span className="head block leading-snug">{title}</span><span className="mt-0.5 block text-sm text-white/90">{detail}</span></span>
    <span className="shrink-0 rounded-control bg-white px-3 py-2 text-sm font-semibold text-r600">Isi presensi</span></Link></li>;
}
function Need({ to, icon: Icon, title, detail }: { to: string; icon: LucideIcon; title: string; detail: ReactNode }) {
  return <li><Link to={to} className="group flex items-center gap-3 py-3"><Icon className="size-5 shrink-0 text-r500" aria-hidden /><span className="min-w-0 flex-1"><span className="block font-semibold leading-snug group-hover:text-r500">{title}</span><span className="mt-0.5 block text-sm text-mute">{detail}</span></span><ArrowRight className="size-4 shrink-0 text-mute transition-transform group-hover:translate-x-0.5" aria-hidden /></Link></li>;
}
export default function Home() {
  const { s, id, me } = useMe(); const today = dateKey();
  const items = agenda(s, id, today, today), list = todos(s, id), sessions = openSessions(s, id).filter((x) => !recordOf(s, x.session.id, id)), conf = pendingConfirmations(s, id), docs = unread(s, id), posts = postsFor(s, id).slice(0, 4), bday = birthdays(s);
  const [form, setForm] = useState<{ id?: string } | null>(null); const [t, setT] = useState(''); const [due, setDue] = useState(''); const [all, setAll] = useState(false);
  // Semua yang menunggu tindakan anggota, yang paling dekat deadline-nya lebih dulu. Tiga teratas tampil, sisanya dibuka lewat tombol.
  const bulan = dateKey().slice(0, 7), [semua, setSemua] = useState(false);
  const perlu: { key: string; to: string; icon: LucideIcon; title: string; detail: ReactNode }[] = [
    ...[...conf].sort((a, b) => a.confirm!.closesAt.localeCompare(b.confirm!.closesAt)).map((e) => ({ key: e.id, to: `/agenda/${e.id}`, icon: ClipboardCheck, title: `Konfirmasi ${e.title}`, detail: `${relDay(e.start)}, ${clock(e.start)}. Ditutup ${until(e.confirm!.closesAt)}.` })),
    ...docs.map((d) => { const v = currentVersion(d); return { key: d.id, to: `/hmt/dokumen/${d.id}`, icon: BookOpenText, title: `Baca ${d.title}`, detail: <>{v.no > 1 && `Versi ${v.no}, ada revisi. `}<span className="num">{readers(s, v.id)} dari {v.threshold}</span> pembaca untuk koprik.</> }; }),
    ...(s.aspirationDone[bulan]?.includes(id) ? [] : [{ key: 'aspirasi', to: '/hmt/divisi/senator', icon: Megaphone, title: `Isi aspirasi ${fmtMonth(bulan)}`, detail: 'Wajib sebulan sekali, boleh tanpa nama.' }]),
    ...(s.faces.some((f) => f.memberId === id) ? [] : [{ key: 'wajah', to: '/profil?wajah=daftar', icon: ScanFace, title: 'Daftarkan wajah untuk presensi', detail: 'Cukup sekali, video 10 detik. Boleh dilewati.' }]),
  ];
  const open = list.filter((x) => !x.done), shown = all ? list : open.slice(0, 6); const tomorrow = agenda(s, id, addDays(today, 1), addDays(today, 1)).filter((x) => !x.cancelled);
  return (
    <Page title={`${greet()}, ${me.name.split(' ')[0]}`} sub={fmtDay(today)}>
      {sessions.length > 0 && <section aria-label="Presensi sedang dibuka" className="mb-5"><ul className={cx('grid gap-2', sessions.length > 1 && 'lg:grid-cols-2 lg:gap-3')}>
        {sessions.map(({ session, event }) => <Live key={session.id} to={`/presensi/${session.id}`} icon={session.photoRequired ? Camera : Fingerprint} title={event.title} detail={`${clock(event.start)}, ${event.location}${session.photoRequired ? ', pakai foto' : ''}`} />)}
      </ul></section>}
      {/* Di HP urutannya: agenda, yang perlu diisi, to-do, lalu kabar. Di layar lebar menjadi dua kolom. */}
      <div className="flex flex-col gap-5 lg:grid lg:grid-cols-[minmax(0,1.45fr)_minmax(0,1fr)] lg:items-start">
        <div className="contents lg:block lg:space-y-5">
          <Panel title="Today Agenda" className="order-1" action={<Button small icon={CalendarPlus} onClick={() => setForm({})}>Tambah</Button>}>
            {items.length ? <DayList items={items} isToday onEdit={(x) => setForm({ id: x })} onDelete={(x) => run(() => dispatch(deletePersonal, x), 'Jadwal dihapus.')} /> : <Empty>Tidak ada agenda hari ini. Tambahkan jadwal pribadi bila perlu.</Empty>}
            <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-line pt-3"><Legend /><Link to="/jadwal" className="link text-sm">Lihat minggu ini</Link></div>
            {tomorrow.length > 0 && <p className="mt-2 text-sm text-mute">Besok dimulai {clock(tomorrow[0].start)} dengan {tomorrow[0].title}.</p>}
          </Panel>
          <Panel title="To-do" className="order-3" sub={open.length ? `${open.length} belum selesai` : undefined} action={list.length > open.slice(0, 6).length && <Button small variant="ghost" onClick={() => setAll(!all)}>{all ? 'Ringkas' : 'Tampilkan semua'}</Button>}>
            {shown.length ? <List>{shown.map((x) => { const late = !x.done && x.due && x.due < new Date().toISOString(); return <li key={x.id} className="flex items-start gap-1"><label className="flex min-h-12 flex-1 cursor-pointer items-start gap-3 py-2.5"><input type="checkbox" checked={x.done} onChange={() => run(() => dispatch(toggleTodo, x.id))} className="mt-0.5 size-5 shrink-0 accent-r500" /><span className="min-w-0"><span className={cx('block font-medium', x.done && 'text-mute line-through')}>{x.title}</span>{x.due && <span className={cx('text-sm', late ? 'font-semibold text-r600' : 'text-mute')}>{late ? 'Terlambat, ' : ''}{relDay(x.due)}, {clock(x.due)}{x.from === 'kesra' && ' · dari Kesra'}</span>}</span></label>{x.from === 'pribadi' && <IconButton label={`Hapus ${x.title}`} icon={Trash2} className="mt-1" onClick={() => run(() => dispatch(deleteTodo, x.id), 'To-do dihapus.')} />}</li>; })}</List> : <Empty>Semua to-do sudah selesai.</Empty>}
            <form className="mt-3 grid grid-cols-[1fr_auto] gap-2 sm:grid-cols-[1fr_170px_auto]" onSubmit={(e) => { e.preventDefault(); if (run(() => dispatch(saveTodo, { title: t, due: due ? at(due, '20:00') : undefined }), 'To-do ditambahkan.')) { setT(''); setDue(''); } }}><BareInput label="Tugas baru" placeholder="Tambah to-do" value={t} onChange={(e) => setT(e.target.value)} className="col-span-2 sm:col-span-1" /><BareInput label="Deadline" type="date" value={due} min={today} onChange={(e) => setDue(e.target.value)} /><button type="submit" aria-label="Tambah to-do" className="grid size-11 place-items-center rounded-control bg-r500 text-white hover:bg-r600"><Plus className="size-5" /></button></form>
          </Panel>
          <Panel title="Kabar HMT" className="order-5" action={<Link to="/hmt/kabar" className="link text-sm">Semua</Link>}><List>{posts.map((p) => <li key={p.id}><Link to={`/hmt/kabar/${p.id}`} className="group block py-3"><span className="text-sm text-mute">{divName(s, p.divisionId)}, {ago(p.publishAt)}</span><span className="mt-0.5 block font-semibold leading-snug group-hover:text-r500">{p.title}</span>{p.rsvp && <span className="mt-1 inline-block"><Chip tone="orange">{Math.max(0, p.rsvp.quota - s.rsvps.filter((r) => r.postId === p.id).length)} slot tersisa</Chip></span>}</Link></li>)}</List></Panel>
        </div>
        <div className="contents lg:block lg:space-y-5">
          {perlu.length > 0 && <Panel title="Perlu kamu isi" className="order-2" action={<span className="num text-sm text-mute">{perlu.length} hal</span>}><List className="-mt-1">
            {(semua ? perlu : perlu.slice(0, 3)).map(({ key, ...x }) => <Need key={key} {...x} />)}
          </List>{perlu.length > 3 && <button type="button" aria-expanded={semua} onClick={() => setSemua(!semua)} className="-mb-1 flex min-h-11 w-full items-center justify-center gap-1.5 border-t border-line pt-2 text-sm font-semibold text-r500 hover:text-r600">{semua ? 'Ringkas' : `Lihat ${perlu.length - 3} lagi`}<ChevronDown className={cx('size-4 transition-transform', semua && 'rotate-180')} aria-hidden /></button>}</Panel>}
          <Upcoming className="order-2" />
          {bday.length > 0 && <Link to="/hmt/apresiasi" className="order-4 flex items-center gap-3 rounded-panel bg-yellow px-4 py-3.5 hover:brightness-[.98]"><Cake className="size-6 shrink-0" aria-hidden /><span className="min-w-0 flex-1"><span className="head block">Habede Boss!</span><span className="text-sm">{bday.map((b) => `${b.name}, angkatan ${b.angkatan}`).join('; ')} berulang tahun hari ini</span></span><ArrowRight className="size-5 shrink-0" aria-hidden /></Link>}
          <Panel title="Indikator tambang" className="order-6" sub={`Angka contoh, diisi Kaprop. Terakhir ${fmtDate(s.indicators[0].values.at(-1)!.at)}.`}><Indicators /></Panel>
          {docs.length === 0 && <div className="order-7 flex items-center gap-3 rounded-panel bg-navy50 px-4 py-3.5 text-navy"><CheckCheck className="size-5 shrink-0" aria-hidden /><p className="text-sm font-medium">Semua dokumen wajib sudah kamu baca.</p></div>}
        </div>
      </div>
      <PersonalForm open={!!form} id={form?.id} onClose={() => setForm(null)} /><Popup />
    </Page>
  );
}
function Indicators() {
  const { s } = useMe();
  return <ul className="divide-y divide-line">{s.indicators.map((x) => { const c = change(x.values), v = x.values.at(-1)!.value; return <li key={x.id} className="grid grid-cols-[minmax(0,1fr)_64px_116px] items-center gap-3 py-2.5 sm:grid-cols-[minmax(0,1fr)_88px_128px]"><div><p className="font-semibold">{x.name}</p><p className="text-sm text-mute">{x.note}</p></div><Spark data={x.values} label={x.name} /><div className="text-right"><p className="num font-bold">{angka(v)}</p><p className="num text-[13px] text-mute">{x.unit}, {fmtChange(c)}</p></div></li>; })}</ul>;
}
/** Pop-up dari Biro Yudha Bumi. Muncul sekali untuk setiap pengumuman, mati secara bawaan. */
function Popup() {
  const { s, id } = useMe(); const p = s.popup, key = `hmt-popup-${id}`, ok = s.consents.some((c) => c.memberId === id && c.purpose === 'privasi'); const [open, set] = useState(false);
  useEffect(() => { if (ok && p.on && localStorage.getItem(key) !== p.at) { const t = setTimeout(() => set(true), 500); return () => clearTimeout(t); } }, [ok, p.on, p.at]);
  const close = () => { localStorage.setItem(key, p.at); set(false); }; const href = p.url && safeUrl(p.url);
  return <Modal open={open} onClose={close} title={p.title} footer={<>{href && <Ext href={href} className={btn('primary')}>{p.label ?? 'Lihat detail'}</Ext>}<Button onClick={close}>Tutup</Button></>}>{p.image && <img src={p.image} alt="" className="mb-4 max-h-72 w-full rounded-xl object-cover" />}<p className="whitespace-pre-line">{p.body}</p></Modal>;
}
