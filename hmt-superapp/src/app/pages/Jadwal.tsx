import { CalendarPlus, ChevronLeft, ChevronRight } from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router';
import { deletePersonal } from '@/lib/actions';
import { agenda, type AgendaItem } from '@/lib/selectors';
import { dispatch } from '@/lib/store';
import { DAYS, addDays, clock, dateKey, fmtDate, fmtShort, monday, relDay, weekday } from '@/lib/time';
import { useMe } from '../me';
import { DayList, Legend, SOURCE } from '../ui/Agenda';
import { PersonalForm } from '../ui/Personal';
import { Button, Empty, IconButton, Page, Panel, cx, run } from '../ui/kit';

const mins = (iso: string) => { const [h, m] = clock(iso).split('.').map(Number); return h * 60 + m; };
/** Bagi kolom untuk kejadian yang bertumpuk jamnya. */
function layout(items: AgendaItem[]) {
  const out: { x: AgendaItem; col: number; cols: number }[] = []; let group: typeof out = [], end = 0;
  const flush = () => { const n = Math.max(0, ...group.map((g) => g.col)) + 1; group.forEach((g) => (g.cols = n)); out.push(...group); group = []; };
  for (const x of items) { const a = mins(x.start), b = Math.max(mins(x.end), a + 40); if (group.length && a >= end) { flush(); end = 0; } const used = new Set(group.filter((g) => Math.max(mins(g.x.end), mins(g.x.start) + 40) > a).map((g) => g.col)); let c = 0; while (used.has(c)) c++; group.push({ x, col: c, cols: 1 }); end = Math.max(end, b); } flush(); return out;
}
export default function Jadwal() {
  const { s, id } = useMe(); const today = dateKey(); const [start, setStart] = useState(monday(today)); const [day, setDay] = useState(today); const [form, setForm] = useState<{ id?: string; day?: string } | null>(null);
  const days = Array.from({ length: 7 }, (_, i) => addDays(start, i)), items = agenda(s, id, start, days[6]); const on = (d: string) => items.filter((x) => dateKey(x.start) === d);
  const move = (n: number) => { const a = addDays(start, n * 7); setStart(a); setDay(a <= today && today <= addDays(a, 6) ? today : a); };
  const from = Math.min(7, ...items.map((x) => Math.floor(mins(x.start) / 60))), to = Math.max(21, ...items.map((x) => Math.ceil(mins(x.end) / 60))), H = 46;
  return (
    <Page wide title="Jadwal" sub={`${fmtShort(start)} sampai ${fmtDate(days[6])}`} actions={<><div className="flex rounded-control border border-line bg-white"><IconButton label="Minggu sebelumnya" icon={ChevronLeft} onClick={() => move(-1)} /><button type="button" onClick={() => { setStart(monday(today)); setDay(today); }} className="px-2 text-sm font-semibold hover:text-r500">Minggu ini</button><IconButton label="Minggu berikutnya" icon={ChevronRight} onClick={() => move(1)} /></div><Button variant="primary" icon={CalendarPlus} onClick={() => setForm({ day })}>Tambah jadwal</Button></>}>
      <div className="lg:hidden">
        <div role="group" aria-label="Pilih hari" className="mb-4 grid grid-cols-7 gap-1">{days.map((d, i) => { const src = [...new Set(on(d).map((x) => x.source))]; return <button key={d} type="button" aria-pressed={d === day} aria-label={`${DAYS[i]} ${fmtShort(d)}, ${on(d).length} agenda`} onClick={() => setDay(d)} className={cx('flex min-h-[68px] flex-col items-center justify-center rounded-xl text-sm', d === day ? 'bg-r600 text-white' : d === today ? 'bg-r50 text-r600' : 'bg-white')}><span className="text-xs">{DAYS[i].slice(0, 3)}</span><span className="num text-lg font-bold leading-tight">{Number(d.slice(8))}</span><span className="mt-0.5 flex h-1.5 gap-0.5">{src.map((x) => <span key={x} className={cx('size-1.5 rounded-full', d === day ? 'bg-white' : SOURCE[x].dot)} />)}</span></button>; })}</div>
        <Panel title={relDay(day)} action={<Button small icon={CalendarPlus} onClick={() => setForm({ day })}>Tambah</Button>}>{on(day).length ? <DayList items={on(day)} isToday={day === today} onEdit={(x) => setForm({ id: x })} onDelete={(x) => run(() => dispatch(deletePersonal, x), 'Jadwal dihapus.')} /> : <Empty>Kosong. Waktu yang bagus untuk istirahat.</Empty>}<div className="mt-4 border-t border-line pt-3"><Legend /></div></Panel>
      </div>
      <div className="hidden lg:block">
        <div className="overflow-hidden rounded-panel border border-line bg-white">
          <div className="grid grid-cols-[52px_repeat(7,minmax(0,1fr))] border-b border-line"><span />{days.map((d, i) => <div key={d} className={cx('flex items-baseline gap-1.5 border-l border-line px-2.5 py-2.5', d === today && 'bg-r50 text-r600')}><span className="text-sm">{DAYS[i]}</span><span className="num head text-lg">{Number(d.slice(8))}</span></div>)}</div>
          <div className="relative grid grid-cols-[52px_repeat(7,minmax(0,1fr))]" style={{ height: (to - from) * H + 12 }}>
            <div className="relative">{Array.from({ length: to - from }, (_, i) => <span key={i} className="num absolute right-2 text-xs text-mute" style={{ top: i * H + 2 }}>{String(from + i).padStart(2, '0')}.00</span>)}</div>
            {days.map((d) => <div key={d} className={cx('relative border-l border-line', weekday(d) > 4 && 'bg-wash')} style={{ backgroundImage: `repeating-linear-gradient(to bottom, #EAE1DD 0 1px, transparent 1px ${H}px)` }}>
              {d === today && <span className="absolute inset-x-0 z-10 h-0.5 bg-r500" style={{ top: Math.max(0, (mins(new Date().toISOString()) / 60 - from) * H) }}><span className="absolute -top-[3px] -left-1 size-2 rounded-full bg-r500" /></span>}
              {layout(on(d)).map(({ x, col, cols }) => { const a = mins(x.start), h = Math.max(38, ((mins(x.end) - a) / 60) * H - 3); const cls = cx('absolute overflow-hidden rounded-lg px-2 py-1 text-left text-[13px] leading-tight ring-1 ring-white', SOURCE[x.source].block, x.cancelled && 'opacity-55 line-through'); const st = { top: (a / 60 - from) * H + 1, height: h, left: `calc(${(col / cols) * 100}% + 2px)`, width: `calc(${100 / cols}% - 4px)` }; const body = <><span className="line-clamp-2 font-semibold">{x.title}</span>{h > 50 && <span className="num block truncate opacity-85">{clock(x.start)} {x.location}</span>}{x.note && h > 62 && <span className="block truncate font-semibold">{x.note}</span>}</>; const tip = `${x.title}, ${clock(x.start)} sampai ${clock(x.end)}, ${x.location}${x.note ? `. ${x.note}` : ''}`;
                return x.personalId ? <button key={x.key} type="button" title={tip} onClick={() => setForm({ id: x.personalId })} className={cls} style={st}>{body}</button> : x.source === 'kuliah' ? <div key={x.key} title={tip} className={cls} style={st}>{body}</div> : <Link key={x.key} to={`/agenda/${x.eventId}`} title={tip} className={cls} style={st}>{body}</Link>; })}
            </div>)}
          </div>
        </div>
        <div className="mt-3"><Legend /></div>
      </div>
      <PersonalForm open={!!form} id={form?.id} day={form?.day} onClose={() => setForm(null)} />
    </Page>
  );
}
