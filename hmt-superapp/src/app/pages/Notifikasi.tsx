import { CheckCheck } from 'lucide-react';
import { useNavigate } from 'react-router';
import { readNotif } from '@/lib/actions';
import { notifsOf } from '@/lib/selectors';
import { dispatch } from '@/lib/store';
import { ago } from '@/lib/time';
import { useMe } from '../me';
import { Button, Empty, Page, cx, run } from '../ui/kit';
export default function Notifikasi() {
  const { s, id } = useMe(), go = useNavigate(), list = notifsOf(s, id), n = list.filter((x) => !x.readBy.includes(id)).length;
  return <Page title="Notifikasi" sub={n ? `${n} belum dibaca` : 'Semua sudah dibaca'} actions={n > 0 && <Button icon={CheckCheck} onClick={() => run(() => dispatch(readNotif, 'semua'))}>Tandai semua dibaca</Button>}><ul className="max-w-2xl divide-y divide-line">{list.slice(0, 60).map((x) => { const isNew = !x.readBy.includes(id); return <li key={x.id}><button type="button" onClick={() => { run(() => dispatch(readNotif, x.id)); go(x.href); }} className="flex w-full gap-3 py-3.5 text-left hover:text-r500"><span className={cx('mt-2 size-2.5 shrink-0 rounded-full', isNew ? 'bg-r500' : 'bg-transparent')}>{isNew && <span className="sr-only">Belum dibaca</span>}</span><span className="min-w-0 flex-1"><span className={cx('block', isNew ? 'font-bold' : 'font-medium')}>{x.title}</span><span className="block text-mute">{x.body}</span></span><span className="shrink-0 text-sm text-mute">{ago(x.at)}</span></button></li>; })}</ul>{!list.length && <Empty>Belum ada notifikasi.</Empty>}</Page>;
}
