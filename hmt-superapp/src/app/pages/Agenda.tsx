import { CalendarClock, CircleCheck, CircleX, Clock3, MapPin, Video } from 'lucide-react';
import { useState } from 'react';
import { Link, useParams } from 'react-router';
import { confirm, ratify } from '@/lib/actions';
import { divName, isFor, recordOf, required, sessionStats } from '@/lib/selectors';
import { quorum, windowState } from '@/lib/rules';
import { dispatch } from '@/lib/store';
import { clock, fmtDateTime, fmtDay, until } from '@/lib/time';
import { NotFound } from '../ui/NotFound';
import { useMe } from '../me';
import { Bar, BareSelect, Button, Chip, Ext, FormModal, Input, LinkButton, List, Note, Page, Panel, Textarea, run } from '../ui/kit';

const KIND = { kuorum: 'Agenda kuorum', nonkuorum: 'Agenda non-kuorum', rapat: 'Rapat divisi' };
export default function Agenda() {
  const { id: eid } = useParams(); const { s, id, can, menus } = useMe(); const e = s.events.find((x) => x.id === eid);
  const [izin, setIzin] = useState(false); const [reason, setReason] = useState(''); const [proof, setProof] = useState(''); const [res, setRes] = useState<Record<string, 'sah' | 'ditunda'>>({});
  if (!e || (!isFor(s, e, id) && !can('event.manage') && !menus.kehadiran)) return <NotFound />;
  const mine = isFor(s, e, id), conf = s.confirmations.find((c) => c.eventId === e.id && c.memberId === id), leave = s.leaves.find((l) => l.eventId === e.id && l.memberId === id), w = e.confirm && windowState(e.confirm);
  const ses = s.sessions.filter((x) => x.eventId === e.id).at(-1), rec = ses && recordOf(s, ses.id, id), st = ses && sessionStats(s, ses.id), rat = s.ratifications.find((r) => r.eventId === e.id), n = required(s, e).length;
  return (
    <Page title={e.title} back={{ to: '/jadwal', label: 'Jadwal' }} sub={`${divName(s, e.divisionId)}${e.kind ? ` · ${KIND[e.kind]}` : ''}`} actions={menus.kehadiran && e.confirm && <LinkButton to={`/kelola/kehadiran/${e.id}`}>Rekap konfirmasi</LinkButton>}>
      <div className="grid gap-5 lg:grid-cols-[minmax(0,1.45fr)_minmax(0,1fr)]">
        <div className="space-y-5">
          {mine && ses && !ses.closedAt && !rec && <div className="flex flex-wrap items-center justify-between gap-3 rounded-panel bg-r500 px-5 py-4 text-white"><div><p className="head text-lg">Presensi sedang dibuka</p><p className="text-sm text-white/90">{ses.photoRequired ? 'Siapkan kamera dan izin lokasi.' : 'Cukup satu ketukan.'}</p></div><LinkButton to={`/presensi/${ses.id}`} className="border-transparent bg-white text-r600 hover:bg-r50">Isi presensi</LinkButton></div>}
          <Panel>{e.description && <p className="mb-4 whitespace-pre-line">{e.description}</p>}<dl className="space-y-2.5">{([[CalendarClock, 'Waktu', `${fmtDay(e.start)}, ${clock(e.start)} sampai ${clock(e.end)}`], [MapPin, 'Tempat', e.location]] as const).map(([I, t, v]) => <div key={t} className="flex gap-3"><dt className="flex items-center gap-2 text-mute"><I className="size-[18px]" aria-hidden /><span className="sr-only">{t}</span></dt><dd className="font-medium">{v}</dd></div>)}{e.link && <div className="flex gap-3"><dt className="text-mute"><Video className="mt-0.5 size-[18px]" aria-hidden /><span className="sr-only">Tautan</span></dt><dd><Ext href={e.link}>Buka tautan rapat</Ext></dd></div>}</dl></Panel>
          {rat && <Panel title="Dokumen yang disahkan" sub={rat.at ? `Dicatat ${fmtDateTime(rat.at)} dengan ${rat.present} dari ${rat.total} anggota hadir.` : 'Pengesahan sah bila kuorum tercapai.'}>
            <List>{rat.items.map((i) => { const d = s.docs.find((x) => x.id === i.documentId)!, v = d.versions.find((x) => x.id === i.versionId)!; return <li key={i.documentId} className="flex flex-wrap items-center justify-between gap-2 py-3"><Link to={`/hmt/dokumen/${d.id}`} className="font-semibold hover:text-r500">{d.title} <span className="font-normal text-mute">versi {v.no}</span></Link>{i.result ? <Chip tone={i.result === 'sah' ? 'solid' : 'yellow'}>{i.result === 'sah' ? 'Disahkan' : 'Ditunda'}</Chip> : (can('document.publish') || can('event.manage')) && <BareSelect label={`Hasil ${d.title}`} value={res[d.id] ?? ''} onChange={(x) => setRes({ ...res, [d.id]: x.target.value as 'sah' })}><option value="">Pilih hasil</option><option value="sah">Disahkan</option><option value="ditunda">Ditunda</option></BareSelect>}</li>; })}</List>
            {!rat.at && (can('document.publish') || can('event.manage')) && <div className="mt-3 flex justify-end"><Button variant="primary" onClick={() => run(() => dispatch(ratify, rat.id, res), 'Hasil pengesahan dicatat.')}>Catat hasil pengesahan</Button></div>}</Panel>}
        </div>
        <div className="space-y-5">
          {mine && e.confirm && <Panel title="Konfirmasi kehadiran" sub={w === 'belum' ? `Dibuka ${fmtDateTime(e.confirm.opensAt)}` : w === 'buka' ? `Ditutup ${fmtDateTime(e.confirm.closesAt)}, ${until(e.confirm.closesAt)}` : `Sudah ditutup ${fmtDateTime(e.confirm.closesAt)}`}>
            {conf && <div className="mb-3"><Note tone={conf.answer === 'hadir' ? 'navy' : 'yellow'} icon={conf.answer === 'hadir' ? CircleCheck : Clock3}>{conf.answer === 'hadir' ? 'Kamu menjawab akan hadir.' : <>Kamu mengajukan izin. Status: {leave?.status ?? 'menunggu'}.{leave?.note && <> {leave.note}</>}<span className="block text-mute">{leave?.reason}</span></>}</Note></div>}
            {w === 'buka' ? <div className="grid grid-cols-2 gap-2"><Button variant={conf?.answer === 'hadir' ? 'navy' : conf ? 'secondary' : 'primary'} icon={CircleCheck} disabled={conf?.answer === 'hadir'} onClick={() => run(() => dispatch(confirm, e.id, 'hadir'), 'Konfirmasi hadir tersimpan.')}>Hadir</Button><Button icon={CircleX} onClick={() => setIzin(true)}>{conf?.answer === 'izin' ? 'Ubah izin' : 'Izin'}</Button></div> : w === 'tutup' && <p className="text-sm text-mute">{conf ? 'Jawaban sudah dikunci.' : 'Kamu belum menjawab sebelum ditutup.'} Hubungi Sekjen bila ada perubahan.</p>}
          </Panel>}
          {st && <Panel title="Presensi" sub={st.session.closedAt ? 'Sudah ditutup' : 'Sedang dibuka'}><p className="display num text-[28px]">{st.hadir}<span className="text-lg font-semibold text-mute"> dari {st.wajib.length} hadir</span></p>{e.kind === 'kuorum' && <><div className="mt-3"><Bar value={st.hadir} max={st.wajib.length} mark={st.quorum} color={st.met ? 'bg-navy' : 'bg-r500'} label="Jumlah hadir" /></div><p className="mt-2 text-sm text-mute">{st.met ? `Kuorum ${st.quorum} orang sudah tercapai.` : `Perlu ${st.quorum - st.hadir} orang lagi untuk kuorum ${st.quorum}.`}</p></>}{rec && <p className="mt-3 border-t border-line pt-3 text-sm"><span className="font-semibold">Presensimu: </span>{rec.status === 'hadir' ? `hadir, ${clock(rec.at)}` : rec.status === 'ditinjau' ? 'sedang ditinjau petugas' : 'ditolak'}</p>}</Panel>}
          {!ses && e.source === 'himpunan' && <p className="px-1 text-sm text-mute">{n} anggota diharapkan hadir{e.kind === 'kuorum' ? `, kuorum ${quorum(n)} orang` : ''}. Presensi dibuka petugas saat agenda dimulai.</p>}
        </div>
      </div>
      <FormModal open={izin} onClose={() => setIzin(false)} title="Ajukan izin" sub="Kadiv, Kabid, Ring 0, dan Kahim akan menerima notifikasi." submit="Kirim izin" onSubmit={() => run(() => dispatch(confirm, e.id, 'izin', reason, proof), 'Izin terkirim.')}><Textarea label="Alasan" value={reason} onChange={(x) => setReason(x.target.value)} maxLength={500} autoFocus /><Input label="Tautan bukti (opsional)" placeholder="drive.google.com/..." hint="Unggah bukti ke Drive, lalu tempel tautannya." value={proof} onChange={(x) => setProof(x.target.value)} /></FormModal>
    </Page>
  );
}
