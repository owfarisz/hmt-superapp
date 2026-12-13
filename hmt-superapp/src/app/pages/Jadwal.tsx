import { CalendarPlus, ChevronLeft, ChevronRight } from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router';
import { deletePersonal } from '@/lib/actions';
import { agenda, type AgendaItem } from '@/lib/selectors';
import { dispatch } from '@/lib/store';
import { DAYS, addDays, addMonths, clock, dateKey, fmtDate, fmtMonth, fmtShort, monday, relDay, weekday } from '@/lib/time';
import { useMe } from '../me';
import { DayList, Legend, SOURCE } from '../ui/Agenda';
import { Gcal, GcalButton } from '../ui/Gcal';
import { PersonalForm } from '../ui/Personal';
import { Button, Empty, IconButton, Page, Panel, Segment, cx, run, useTab } from '../ui/kit';

const mins = (iso: string) => { const [h, m] = clock(iso).split('.').map(Number); return h * 60 + m; };
/** Jam selesai di hari yang sama. Kejadian yang lewat tengah malam dipotong di 24.00. */
const akhir = (x: AgendaItem) => (dateKey(x.end) > dateKey(x.start) ? 1440 : mins(x.end));
/** Bagi kolom untuk kejadian yang bertumpuk jamnya. */
function layout(items: AgendaItem[]) {
  const out: { x: AgendaItem; col: number; cols: number }[] = []; let group: typeof out = [], end = 0;
  const flush = () => { const n = Math.max(0, ...group.map((g) => g.col)) + 1; group.forEach((g) => (g.cols = n)); out.push(...group); group = []; };
  for (const x of items) { const a = mins(x.start), b = Math.max(akhir(x), a + 40); if (group.length && a >= end) { flush(); end = 0; } const used = new Set(group.filter((g) => Math.max(akhir(g.x), mins(g.x.start) + 40) > a).map((g) => g.col)); let c = 0; while (used.has(c)) c++; group.push({ x, col: c, cols: 1 }); end = Math.max(end, b); } flush(); return out;
}
const tip = (x: AgendaItem) => `${x.title}, ${x.allDay ? 'seharian' : `${clock(x.start)} sampai ${clock(x.end)}`}${x.location ? `, ${x.location}` : ''}${x.note ? `. ${x.note}` : ''}`;

export default function Jadwal() {
  const { s, id } = useMe(); const today = dateKey(); const [tampil, setTampil] = useTab<'minggu' | 'bulan'>('minggu', 'tampil'); const [day, setDay] = useState(today); const [form, setForm] = useState<{ id?: string; day?: string } | null>(null), [gcal, setGcal] = useState(false);
  const bulan = tampil === 'bulan', month = day.slice(0, 7), start = monday(bulan ? `${month}-01` : day), minggu = bulan ? Math.ceil((weekday(`${month}-01`) + Number(addDays(`${addMonths(month, 1)}-01`, -1).slice(8))) / 7) : 1;
  const days = Array.from({ length: minggu * 7 }, (_, i) => addDays(start, i)), items = agenda(s, id, start, days.at(-1)!); const perHari = new Map<string, AgendaItem[]>(); items.forEach((x) => { const k = dateKey(x.start); perHari.set(k, [...(perHari.get(k) ?? []), x]); }); const on = (d: string) => perHari.get(d) ?? [];
  const move = (n: number) => { if (bulan) { const m = addMonths(month, n); setDay(today.startsWith(m) ? today : `${m}-01`); } else { const a = addDays(start, n * 7); setDay(a <= today && today <= addDays(a, 6) ? today : a); } };
  const unit = bulan ? 'Bulan' : 'Minggu';
  const daftar = <Panel title={relDay(day)} action={<Button small icon={CalendarPlus} onClick={() => setForm({ day })}>Tambah</Button>}>{on(day).length ? <DayList items={on(day)} isToday={day === today} onEdit={(x) => setForm({ id: x })} onDelete={(x) => run(() => dispatch(deletePersonal, x), 'Jadwal dihapus.')} /> : <Empty>Kosong. Waktu yang bagus untuk istirahat.</Empty>}<div className="mt-4 border-t border-line pt-3"><Legend /></div></Panel>;
  return (
    <Page wide title="Jadwal" sub={bulan ? fmtMonth(month) : `${fmtShort(start)} sampai ${fmtDate(days[6])}`} actions={<><GcalButton onClick={() => setGcal(true)} /><Button variant="primary" icon={CalendarPlus} className="max-lg:hidden" onClick={() => setForm({ day })}>Tambah jadwal</Button></>}>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <Segment label="Tampilan" value={tampil} onChange={setTampil} options={[['minggu', 'Minggu'], ['bulan', 'Bulan']]} />
        <div className="flex items-center rounded-control border border-line bg-white"><IconButton label={`${unit} sebelumnya`} icon={ChevronLeft} onClick={() => move(-1)} /><button type="button" onClick={() => setDay(today)} className="min-h-10 px-2 text-sm font-semibold hover:text-r500">{unit} ini</button><IconButton label={`${unit} berikutnya`} icon={ChevronRight} onClick={() => move(1)} /></div>
      </div>
      {bulan ? <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_340px] lg:items-start"><Bulan days={days} month={month} day={day} today={today} on={on} onPick={setDay} />{daftar}</div> : <>
        <div className="lg:hidden"><div role="group" aria-label="Pilih hari" className="mb-4 grid grid-cols-7 gap-1">{days.map((d, i) => { const src = [...new Set(on(d).map((x) => x.source))]; return <button key={d} type="button" aria-pressed={d === day} aria-label={`${DAYS[i]} ${fmtShort(d)}, ${on(d).length} agenda`} onClick={() => setDay(d)} className={cx('flex min-h-[68px] flex-col items-center justify-center rounded-xl text-sm', d === day ? 'bg-r600 text-white' : d === today ? 'bg-r50 text-r600' : 'bg-white')}><span className="text-xs">{DAYS[i].slice(0, 3)}</span><span className="num text-lg font-bold leading-tight">{Number(d.slice(8))}</span><span className="mt-0.5 flex h-1.5 gap-0.5">{src.map((x) => <span key={x} className={cx('size-1.5 rounded-full', d === day ? 'bg-white' : SOURCE[x].dot)} />)}</span></button>; })}</div>{daftar}</div>
        <div className="hidden lg:block"><Minggu days={days} today={today} items={items} on={on} onEdit={(x) => setForm({ id: x })} /><div className="mt-3"><Legend /></div></div>
      </>}
      <PersonalForm open={!!form} id={form?.id} day={form?.day} onClose={() => setForm(null)} /><Gcal open={gcal} onClose={() => setGcal(false)} />
    </Page>
  );
}

function Minggu({ days, today, items, on, onEdit }: { days: string[]; today: string; items: AgendaItem[]; on: (d: string) => AgendaItem[]; onEdit: (id: string) => void }) {
  const jam = items.filter((x) => !x.allDay), from = Math.min(7, ...jam.map((x) => Math.floor(mins(x.start) / 60))), to = Math.max(21, ...jam.map((x) => Math.ceil(akhir(x) / 60))), H = 46, cols = 'grid-cols-[52px_repeat(7,minmax(0,1fr))]', kini = mins(new Date().toISOString()) / 60;
  return <div className="overflow-hidden rounded-panel border border-line bg-white">
    <div className={cx('grid border-b border-line', cols)}><span />{days.map((d, i) => <div key={d} className={cx('flex items-baseline gap-1.5 border-l border-line px-2.5 py-2.5', d === today && 'bg-r50 text-r600')}><span className="text-sm">{DAYS[i]}</span><span className="num head text-lg">{Number(d.slice(8))}</span></div>)}</div>
    {items.some((x) => x.allDay) && <div className={cx('grid border-b border-line', cols)}><span className="py-1.5 pr-2 text-right text-xs leading-tight text-mute">Sehari penuh</span>{days.map((d) => <div key={d} className="min-w-0 space-y-1 border-l border-line p-1">{on(d).filter((x) => x.allDay).map((x) => <p key={x.key} title={tip(x)} className={cx('truncate rounded-md px-1.5 py-0.5 text-[13px] font-semibold', SOURCE[x.source].block)}>{x.title}</p>)}</div>)}</div>}
    <div className={cx('relative grid', cols)} style={{ height: (to - from) * H + 12 }}>
      <div className="relative">{Array.from({ length: to - from }, (_, i) => <span key={i} className="num absolute right-2 text-xs text-mute" style={{ top: i * H + 2 }}>{String(from + i).padStart(2, '0')}.00</span>)}</div>
      {days.map((d) => <div key={d} className={cx('relative border-l border-line', weekday(d) > 4 && 'bg-wash')} style={{ backgroundImage: `repeating-linear-gradient(to bottom, #EAE1DD 0 1px, transparent 1px ${H}px)` }}>
        {d === today && kini >= from && kini <= to && <span className="absolute inset-x-0 z-10 h-0.5 bg-r500" style={{ top: (kini - from) * H }}><span className="absolute -top-[3px] -left-1 size-2 rounded-full bg-r500" /></span>}
        {layout(on(d).filter((x) => !x.allDay)).map(({ x, col, cols: n }) => { const a = mins(x.start), h = Math.max(38, ((akhir(x) - a) / 60) * H - 3); const cls = cx('absolute overflow-hidden rounded-lg px-2 py-1 text-left text-[13px] leading-tight ring-1 ring-white', SOURCE[x.source].block, x.cancelled && 'opacity-55 line-through'); const st = { top: (a / 60 - from) * H + 1, height: h, left: `calc(${(col / n) * 100}% + 2px)`, width: `calc(${100 / n}% - 4px)` }; const body = <><span className="line-clamp-2 font-semibold">{x.title}</span>{h > 50 && <span className="num block truncate opacity-85">{clock(x.start)} {x.location}</span>}{x.note && h > 62 && <span className="block truncate font-semibold">{x.note}</span>}</>;
          return x.personalId && !x.gcal ? <button key={x.key} type="button" title={tip(x)} onClick={() => onEdit(x.personalId!)} className={cls} style={st}>{body}</button> : !x.eventId || x.source === 'kuliah' ? <div key={x.key} title={tip(x)} className={cls} style={st}>{body}</div> : <Link key={x.key} to={`/agenda/${x.eventId}`} title={tip(x)} className={cls} style={st}>{body}</Link>; })}
      </div>)}
    </div>
  </div>;
}

/** Kisi bulan: judul agenda di layar lebar, titik warna di HP. Isi hari yang dipilih tampil di sebelahnya. */
function Bulan({ days, month, day, today, on, onPick }: { days: string[]; month: string; day: string; today: string; on: (d: string) => AgendaItem[]; onPick: (d: string) => void }) {
  return <div className="overflow-hidden rounded-panel border border-line bg-white">
    <div className="grid grid-cols-7 border-b border-line" aria-hidden>{DAYS.map((d) => <span key={d} className="py-2 text-center text-xs font-semibold text-mute lg:px-2.5 lg:text-left lg:text-sm"><span className="lg:hidden">{d.slice(0, 3)}</span><span className="max-lg:hidden">{d}</span></span>)}</div>
    <div role="group" aria-label={`Pilih hari di ${fmtMonth(month)}`} className="grid grid-cols-7 gap-px bg-line">{days.map((d) => { const xs = on(d), luar = !d.startsWith(month), pilih = d === day;
      return <button key={d} type="button" aria-pressed={pilih} aria-label={`${fmtDate(d)}, ${xs.length} agenda`} onClick={() => onPick(d)} className={cx('flex min-h-14 min-w-0 flex-col items-center gap-1 p-1 text-left transition-colors lg:min-h-[118px] lg:items-stretch lg:p-1.5', pilih ? 'bg-r50' : luar ? 'bg-wash' : 'bg-white hover:bg-r25', pilih && 'shadow-[inset_0_0_0_2px_var(--color-r500)]')}>
        <span className={cx('num grid size-7 place-items-center rounded-full text-sm font-bold', d === today ? 'bg-r500 text-white' : luar ? 'text-[#A1948E]' : '')}>{Number(d.slice(8))}</span>
        <span className="flex h-1.5 gap-0.5 lg:hidden">{[...new Set(xs.map((x) => x.source))].map((x) => <span key={x} className={cx('size-1.5 rounded-full', SOURCE[x].dot)} />)}</span>
        <span className="hidden space-y-0.5 lg:block">{xs.slice(0, 3).map((x) => <span key={x.key} title={tip(x)} className={cx('block truncate rounded px-1.5 py-px text-[12.5px] font-medium', SOURCE[x.source].block, luar && 'opacity-60', x.cancelled && 'line-through opacity-55')}>{!x.allDay && <span className="num mr-1 opacity-80">{clock(x.start)}</span>}{x.title}</span>)}{xs.length > 3 && <span className="block px-1.5 text-[12.5px] font-semibold text-mute">{xs.length - 3} lagi</span>}</span>
      </button>; })}</div>
  </div>;
}
