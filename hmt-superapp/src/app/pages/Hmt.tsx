import { ArrowRight, Award, BookOpenCheck, FilePlus2 } from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router';
import { STAGE_LABEL, currentVersion, divName, docStage, postsFor, readers, receiptOf, unread } from '@/lib/selectors';
import { BIDANG } from '@/lib/permissions';
import type { Post } from '@/lib/types';
import { fmtDateTime } from '@/lib/time';
import { useMe } from '../me';
import { CAT, PostRow } from '../ui/PostCard';
import { BareSelect, Bar, Chip, Empty, LinkButton, Page, Panel, Tabs, useTab } from '../ui/kit';
export default function Hmt() {
  const { s, id, can } = useMe(); const [tab, setTab] = useTab<'kabar' | 'dokumen' | 'divisi'>('kabar'); const [cat, setCat] = useState<Post['category'] | ''>(''); const posts = postsFor(s, id).filter((p) => !cat || p.category === cat), n = unread(s, id).length;
  return (
    <Page title="HMT" sub="Info resmi himpunan. WhatsApp cukup untuk mengobrol." actions={<><LinkButton to="/hmt/apresiasi" icon={Award}>Apresiasi</LinkButton>{can('document.publish') && tab === 'dokumen' && <LinkButton to="/kelola/dokumen" variant="primary" icon={FilePlus2}>Kelola dokumen</LinkButton>}</>}>
      <Tabs label="Bagian HMT" value={tab} onChange={setTab} items={[['kabar', 'Kabar'], ['dokumen', 'Dokumen dan koprik', n], ['divisi', 'Divisi']]} />
      {tab === 'kabar' && <div className="max-w-3xl"><BareSelect label="Kategori" value={cat} onChange={(e) => setCat(e.target.value as Post['category'])}><option value="">Semua kategori</option>{Object.entries(CAT).map(([k, [t]]) => <option key={k} value={k}>{t}</option>)}</BareSelect><div className="mt-2 divide-y divide-line">{posts.map((p) => <PostRow key={p.id} s={s} p={p} />)}</div>{!posts.length && <div className="mt-3"><Empty>Belum ada kabar di kategori ini.</Empty></div>}</div>}
      {tab === 'dokumen' && <div className="grid gap-4 md:grid-cols-2">{s.docs.filter((d) => !d.archivedAt).map((d) => { const v = currentVersion(d), r = readers(s, v.id), st = docStage(s, d), done = !!receiptOf(s, v.id, id)?.doneAt, k = s.kopriks.find((x) => x.versionId === v.id && x.status === 'dijadwalkan'); return <Panel key={d.id} className="flex flex-col"><div className="mb-2 flex flex-wrap gap-2"><Chip tone={st === 'sah' ? 'solid' : st === 'dibaca' ? 'yellow' : 'navy'}>{STAGE_LABEL[st]}</Chip>{done && <Chip icon={BookOpenCheck}>Sudah kamu baca</Chip>}</div><h2 className="head text-lg">{d.title}</h2><p className="mt-1 text-mute">{d.summary}</p><p className="mt-1 text-sm text-mute">{divName(s, d.divisionId)}, versi {v.no}, {v.pages.length} halaman</p>{d.mandatory && <div className="mt-4"><Bar value={r} max={v.n} mark={v.threshold} color={r >= v.threshold ? 'bg-navy' : 'bg-r500'} label="Jumlah pembaca" /><p className="num mt-2 text-sm">{r} dari {v.n} anggota sudah membaca. {r >= v.threshold ? 'Ambang tercapai.' : `Koprik bisa dimulai pada ${v.threshold}.`}</p></div>}{k && <p className="mt-1 text-sm text-mute">Koprik dijadwalkan {fmtDateTime(k.start)}</p>}<div className="mt-4 flex flex-1 items-end"><LinkButton to={`/hmt/dokumen/${d.id}`} variant={done || st === 'sah' || st === 'menunggu' ? 'secondary' : 'primary'}>{done ? 'Buka lagi' : 'Baca dokumen'}</LinkButton></div></Panel>; })}</div>}
      {tab === 'divisi' && <div className="space-y-7">{BIDANG.map((b) => <section key={b.id}><h2 className="head mb-2.5 text-[17px]">{b.name}</h2><ul className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">{s.divisions.filter((d) => d.bidang === b.id).map((d) => <li key={d.id}><Link to={`/hmt/divisi/${d.id}`} className="group flex h-full items-start gap-3 rounded-panel border border-line bg-white p-4 transition-colors hover:border-r200 hover:bg-r25"><span className="min-w-0 flex-1"><span className="head block">{d.name}</span><span className="mt-0.5 block text-sm text-mute">{d.about}</span></span><ArrowRight className="mt-0.5 size-[18px] shrink-0 text-mute transition-transform group-hover:translate-x-0.5" aria-hidden /></Link></li>)}</ul></section>)}</div>}
    </Page>
  );
}
