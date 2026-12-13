import { FolderOpen, PlaySquare, Video } from 'lucide-react';
import { useParams } from 'react-router';
import { clock, fmtDay } from '@/lib/time';
import { useMe } from '../me';
import { NotFound } from '../ui/NotFound';
import { Chip, Empty, Page, Panel, btn } from '../ui/kit';
export default function Tutor() {
  const { id } = useParams(); const { s } = useMe(); const c = s.courses.find((x) => x.id === id); if (!c) return <NotFound />; const now = new Date().toISOString();
  const list = s.tutorials.filter((t) => t.courseId === id).sort((a, b) => b.start.localeCompare(a.start)), exam = s.events.find((e) => e.source === 'ujian' && e.courseId === id && e.start > now);
  return <Page title={c.name} sub={`Angkatan ${c.angkatan}${exam ? `. ${exam.title} ${fmtDay(exam.start)}, ${clock(exam.start)}` : ''}`} back={{ to: `/akademik?tab=tutor&angkatan=${c.angkatan}`, label: 'Pusat tutorial' }}>
    <div className="space-y-3">{list.map((t) => <Panel key={t.id} title={t.title} sub={`${t.tutor}. ${fmtDay(t.start)}, ${clock(t.start)}`} action={<Chip tone={t.start > now ? 'orange' : 'gray'}>{t.start > now ? 'Akan datang' : 'Selesai'}</Chip>}>
      <div className="flex flex-wrap gap-2">{([[t.zoom, 'Masuk Zoom', Video], [t.youtube, 'Tonton rekaman', PlaySquare], [t.drive, 'Bahan ajar', FolderOpen]] as const).map(([u, l, I], i) => u && <a key={l} href={u} target="_blank" rel="noopener noreferrer" className={btn(i === 0 ? 'primary' : 'secondary')}><I className="size-[18px]" aria-hidden />{l}</a>)}{!t.zoom && !t.youtube && !t.drive && <p className="text-sm text-mute">Tautan belum diisi.</p>}</div></Panel>)}{!list.length && <Empty>Belum ada tutor untuk mata kuliah ini.</Empty>}</div></Page>;
}
