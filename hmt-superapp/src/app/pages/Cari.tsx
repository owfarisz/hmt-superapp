import { useDeferredValue, useMemo } from 'react';
import { Link, useSearchParams } from 'react-router';
import { search } from '@/lib/selectors';
import { useMe } from '../me';
import { BareInput, Empty, Page } from '../ui/kit';
export default function Cari() {
  const { s, id } = useMe(); const [p, set] = useSearchParams(); const q = p.get('q') ?? '', d = useDeferredValue(q), hits = useMemo(() => search(s, id, d), [s, id, d]), types = [...new Set(hits.map((h) => h.type))];
  return <Page title="Cari"><div className="max-w-2xl"><BareInput label="Cari dokumen, tutor, kabar, atau anggota" type="search" autoFocus placeholder="Dokumen, tutor, kabar, atau anggota" className="min-h-13 text-lg" value={q} onChange={(e) => set(e.target.value ? { q: e.target.value } : {}, { replace: true })} />
    {!q ? <div className="mt-5"><p className="text-sm text-mute">Contoh pencarian</p><div className="mt-2 flex flex-wrap gap-2">{['geostatistik', 'kaderisasi', 'angkatan 25', 'paper', 'reklamasi'].map((x) => <button key={x} type="button" onClick={() => set({ q: x })} className="min-h-10 rounded-control border border-line bg-white px-3.5 font-medium hover:bg-r25">{x}</button>)}</div></div> : hits.length ? <div className="mt-6 space-y-6" aria-live="polite">{types.map((t) => { const g = hits.filter((h) => h.type === t); return <section key={t}><h2 className="head flex gap-2">{t}<span className="num font-normal text-mute">{g.length}</span></h2><ul className="mt-1 divide-y divide-line">{g.slice(0, 8).map((h, i) => <li key={i}><Link to={h.href} className="block py-2.5 hover:text-r500"><span className="line-clamp-2 font-semibold">{h.title}</span><span className="text-sm text-mute">{h.detail}</span></Link></li>)}</ul>{g.length > 8 && <p className="pt-1 text-sm text-mute">Dan {g.length - 8} lainnya. Tambahkan kata kunci untuk mempersempit.</p>}</section>; })}</div> : <div className="mt-6"><Empty>Tidak ada hasil untuk "{q}". Coba kata yang lebih umum.</Empty></div>}</div></Page>;
}
