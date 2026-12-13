import { CalendarDays, Globe } from 'lucide-react';
import { Link } from 'react-router';
import { divName } from '@/lib/selectors';
import type { Post, State } from '@/lib/types';
import { ago, clock, fmtDay } from '@/lib/time';
import { Chip, type Tone } from './kit';
export const CAT: Record<Post['category'], [string, Tone]> = { kabar: ['Kabar', 'red'], kajian: ['Kajian', 'navy'], kegiatan: ['Event', 'orange'], lomba: ['Lomba', 'yellow'], olahraga: ['Olahraga', 'orange'], sosial: ['Sosial', 'sand'], video: ['Video', 'navy'], konser: ['Konser', 'red'], internalisasi: ['Internalisasi', 'sand'] };
export function PostRow({ s, p }: { s: State; p: Post }) {
  const left = p.rsvp && Math.max(0, p.rsvp.quota - s.rsvps.filter((r) => r.postId === p.id).length), n = s.postComments.filter((c) => c.postId === p.id).length;
  return <Link to={`/hmt/kabar/${p.id}`} className="group flex gap-4 py-4"><span className="block min-w-0 flex-1"><span className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-sm text-mute"><Chip tone={CAT[p.category][1]}>{CAT[p.category][0]}</Chip>{divName(s, p.divisionId)}, {ago(p.publishAt)}{p.public && <span className="inline-flex items-center gap-1"><Globe className="size-3.5" aria-hidden />publik</span>}</span><span className="head mt-1.5 block text-[17px] group-hover:text-r500">{p.title}</span><span className="mt-1 line-clamp-2 text-mute">{p.body}</span>
    {(p.when || p.rsvp || n > 0) && <span className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm">{p.when && <span className="inline-flex items-center gap-1.5 font-medium"><CalendarDays className="size-4 text-mute" aria-hidden />{fmtDay(p.when)}, {clock(p.when)}</span>}{p.rsvp && <span className="font-semibold text-r600">{left ? `${left} slot tersisa` : 'Kuota penuh'}</span>}{n > 0 && <span className="text-mute">{n} komentar</span>}</span>}</span>{p.image && <img src={p.image} alt="" loading="lazy" decoding="async" className="h-20 w-24 shrink-0 rounded-xl object-cover sm:h-28 sm:w-40" />}</Link>;
}
