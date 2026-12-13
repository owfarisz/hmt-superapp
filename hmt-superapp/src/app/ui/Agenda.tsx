import { Fragment } from 'react';
import { Link } from 'react-router';
import { MapPin, Trash2 } from 'lucide-react';
import type { AgendaItem } from '@/lib/selectors';
import { clock } from '@/lib/time';
import { cx, IconButton, type Tone } from './kit';

export const SOURCE: Record<AgendaItem['source'], { label: string; tone: Tone; block: string; dot: string }> = {
  himpunan: { label: 'Himpunan', tone: 'red', block: 'bg-r50 text-r600', dot: 'bg-r500' }, kuliah: { label: 'Kuliah', tone: 'navy', block: 'bg-navy50 text-navy', dot: 'bg-navy' },
  pribadi: { label: 'Pribadi', tone: 'orange', block: 'bg-orange50 text-[#7A3400]', dot: 'bg-orange' }, ujian: { label: 'Ujian', tone: 'yellow', block: 'bg-yellow text-ink', dot: 'bg-yellow' },
};
export const Legend = () => <ul className="flex flex-wrap gap-x-4 gap-y-1 text-sm text-mute">{Object.values(SOURCE).map((x) => <li key={x.label} className="flex items-center gap-1.5"><span className={cx('size-3 rounded', x.dot)} aria-hidden />{x.label}</li>)}</ul>;

/** Garis waktu satu hari dengan penanda jam sekarang. */
export function DayList({ items, isToday, onDelete, onEdit }: { items: AgendaItem[]; isToday?: boolean; onDelete?: (id: string) => void; onEdit?: (id: string) => void }) {
  const now = new Date().toISOString(); const at = isToday ? items.findIndex((x) => !x.allDay && x.end > now) : -1;
  const line = <li aria-hidden className="flex items-center gap-2 py-0.5"><span className="num w-12 text-right text-[13px] font-bold text-r500">{clock(now)}</span><span className="size-2 rounded-full bg-r500" /><span className="h-px flex-1 bg-r500" /></li>;
  return <ol className="space-y-2">{items.map((x, i) => { const c = SOURCE[x.source], past = isToday && x.end <= now, live = isToday && !x.allDay && x.start <= now && x.end > now;
    const body = <><span className="flex flex-wrap items-baseline justify-between gap-x-3"><span className={cx('font-semibold', x.cancelled && 'line-through')}>{x.title}</span><span className="text-[13px] font-semibold opacity-85">{live ? 'Sedang berlangsung' : x.gcal ? 'Google Calendar' : c.label}</span></span><span className="mt-0.5 flex flex-wrap gap-x-3 text-sm opacity-90">{!x.allDay && <span className="num">sampai {clock(x.end)}</span>}{x.location && <span className="inline-flex items-center gap-1"><MapPin className="size-3.5" aria-hidden />{x.location}</span>}{x.note && <span className="font-semibold">{x.note}</span>}</span></>;
    const cls = cx('block min-w-0 flex-1 rounded-xl px-3.5 py-2.5 text-left transition-[filter]', c.block, x.cancelled && 'opacity-60', past && 'saturate-50 opacity-65');
    return <Fragment key={x.key}>{i === at && x.start > now && line}<li className="flex items-start gap-2"><span className="num w-12 shrink-0 pt-2.5 text-right text-sm font-semibold">{x.allDay ? <span className="text-[12px] leading-tight">Sehari penuh</span> : clock(x.start)}</span>
      {x.eventId && x.source !== 'kuliah' ? <Link to={`/agenda/${x.eventId}`} className={cx(cls, 'hover:brightness-[.97]')}>{body}</Link> : x.personalId && !x.gcal && onEdit ? <button type="button" onClick={() => onEdit(x.personalId!)} className={cx(cls, 'hover:brightness-[.97]')}>{body}</button> : <div className={cls}>{body}</div>}
      {x.personalId && !x.gcal && onDelete && <IconButton label={`Hapus ${x.title}`} icon={Trash2} onClick={() => onDelete(x.personalId!)} className="-mr-2 mt-1.5" />}</li></Fragment>; })}</ol>;
}
