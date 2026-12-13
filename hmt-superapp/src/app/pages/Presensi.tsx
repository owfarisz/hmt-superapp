import { CircleCheck, Hourglass, MapPin, ScanFace, UserRoundCheck } from 'lucide-react';
import { useMemo, useState } from 'react';
import { useParams } from 'react-router';
import { checkIn } from '@/lib/actions';
import { isFor, recordOf } from '@/lib/selectors';
import { distance } from '@/lib/rules';
import { dispatch } from '@/lib/store';
import type { FaceOutcome } from '@/lib/types';
import { clock, fmtDay } from '@/lib/time';
import { NotFound } from '../ui/NotFound';
import { useMe } from '../me';
import { Camera, locate } from '../ui/Camera';
import { VideoWajah } from '../ui/VideoWajah';
import { kosinus, langkahPresensi, putusan } from '@/lib/wajah';
import { Button, Input, LinkButton, Note, Page, Panel, Segment, run } from '../ui/kit';

export default function Presensi() {
  const { id: sid } = useParams(); const { s, id } = useMe(); const ses = s.sessions.find((x) => x.id === sid), e = ses && s.events.find((x) => x.id === ses.eventId);
  const [code, setCode] = useState(''); const [photo, setPhoto] = useState(''); const [face, setFace] = useState<FaceOutcome>('cocok'); const [loc, setLoc] = useState<'asli' | 'dalam' | 'luar'>('dalam'); const [busy, setBusy] = useState(false); const [pola, setPola] = useState<number[]>(); const [ulang, setUlang] = useState(0); const langkah = useMemo(() => langkahPresensi(), [ulang]);
  if (!ses || !e || !isFor(s, e, id)) return <NotFound />;
  const rec = recordOf(s, ses.id, id), daftar = s.faces.find((f) => f.memberId === id), hasil = daftar?.pola && pola ? putusan(kosinus(daftar.pola, pola)) : undefined, sub = `${fmtDay(e.start)}, ${clock(e.start)} di ${e.location}`;
  const send = async () => { setBusy(true); let d: number | undefined, acc: number | undefined; if (ses.geo) { if (loc === 'asli') { const p = await locate(); if (p) { d = distance(p, ses.geo); acc = p.accuracy; } } else { d = loc === 'dalam' ? 42 : 1260; acc = 18; } } run(() => dispatch(checkIn, ses.id, { code, photo, pola, face, distance: d, accuracy: acc })); setBusy(false); };
  return (
    <Page title={e.title} sub={sub} back={{ to: '/', label: 'Home' }}>
      <div className="max-w-lg space-y-4">
        {rec ? <Panel className="text-center"><div className="py-4">{rec.status === 'hadir' ? <CircleCheck className="mx-auto size-14 text-navy" aria-hidden /> : <Hourglass className="mx-auto size-14 text-orange" aria-hidden />}<h2 className="display mt-4 text-2xl">{rec.status === 'hadir' ? 'Kamu tercatat hadir' : rec.status === 'ditinjau' ? 'Menunggu tinjauan petugas' : 'Presensi ditolak petugas'}</h2><p className="num mt-2 text-mute">Pukul {clock(rec.at)}{rec.distance !== undefined && `, ${rec.distance} m dari ${ses.geo?.label}`}</p>{rec.note && <p className="mx-auto mt-2 max-w-xs text-mute">{rec.note}.{rec.status === 'ditinjau' && ' Kamu tidak dianggap absen selama ditinjau.'}</p>}{rec.photo && <img src={rec.photo} alt="Foto presensimu" className="mx-auto mt-4 w-40 rounded-xl" />}<LinkButton to="/" className="mt-5">Kembali ke Home</LinkButton></div></Panel>
        : ses.closedAt ? <Note>Presensi sudah ditutup pukul {clock(ses.closedAt)}. Hubungi petugas bila kamu hadir tetapi belum tercatat.</Note>
        : <>
          {ses.code && ses.photoRequired && <Panel><Input label="Kode di lokasi" hint="Kode ditampilkan petugas di tempat agenda." value={code} onChange={(x) => setCode(x.target.value.toUpperCase())} autoCapitalize="characters" autoComplete="off" /></Panel>}
          {!ses.photoRequired ? <Panel title="Kamu sudah di lokasi?" sub="Agenda ini cukup satu ketukan, tanpa foto."><form className="space-y-4" onSubmit={(x) => { x.preventDefault(); run(() => dispatch(checkIn, ses.id, { code })); }}>{ses.code && <Input label="Kode di lokasi" hint="Kode ditampilkan petugas di tempat agenda." value={code} onChange={(x) => setCode(x.target.value.toUpperCase())} autoCapitalize="characters" autoComplete="off" />}<Button type="submit" variant="primary" className="min-h-14 w-full" icon={UserRoundCheck}>Saya hadir</Button></form></Panel>
          : !daftar ? <Panel title="Daftarkan wajahmu dulu"><p className="text-mute">Agenda kuorum memakai wajah untuk mencegah titip absen. Pendaftarannya di Profil, cukup sekali, dengan video sekitar 10 detik.</p><div className="mt-4 grid gap-2"><LinkButton to={`/profil?wajah=daftar&presensi=${ses.id}`} variant="primary" icon={ScanFace}>Daftarkan di Profil</LinkButton><p className="text-sm text-mute">Tidak ingin memakai wajah? Temui petugas presensi di lokasi. Kehadiranmu dicatat manual tanpa sanksi.</p></div></Panel>
          : <Panel>{!photo ? (daftar.pola ? <VideoWajah key={ulang} langkah={langkah} onSelesai={(x) => { setPola(x.pola); setPhoto(x.foto); }} /> : <Camera onShot={setPhoto} />) : <div className="space-y-4"><img src={photo} alt="Foto yang akan dikirim" className="w-full -scale-x-100 rounded-panel" />{hasil && <Note tone={hasil === 'cocok' ? 'navy' : 'red'} icon={hasil === 'cocok' ? CircleCheck : Hourglass}>{hasil === 'cocok' ? 'Wajahmu cocok dengan yang terdaftar.' : hasil === 'ragu' ? 'Wajahmu kurang jelas. Rekam ulang, atau kirim untuk ditinjau petugas.' : 'Wajah ini berbeda dari yang terdaftar. Bila dikirim, petugas akan meninjaunya.'}</Note>}
              <fieldset className="rounded-xl border border-dashed border-[#C9A24A] bg-yellow50 p-3.5"><legend className="px-1 text-sm font-semibold">Simulasi demo</legend><p className="mb-3 text-sm">{daftar.pola ? 'Wajahmu dicocokkan sungguhan. Lokasinya bisa diganti untuk demo.' : 'Akun ini memakai wajah contoh, jadi hasilnya dipilih sendiri. Daftar ulang di Profil untuk pencocokan sungguhan.'}</p><div className="space-y-2">{!daftar.pola && <Segment label="Hasil wajah" value={face} onChange={setFace} options={[['cocok', 'Cocok'], ['ragu', 'Kurang jelas'], ['tidak', 'Tidak cocok']]} />}{ses.geo && <Segment label="Lokasi" value={loc} onChange={setLoc} options={[['dalam', 'Di lokasi'], ['luar', 'Di luar radius'], ['asli', 'Lokasi asli']]} />}</div></fieldset>
              <div className="grid grid-cols-2 gap-2"><Button onClick={() => { setPhoto(''); setPola(undefined); setUlang(ulang + 1); }}>{daftar.pola ? 'Rekam ulang' : 'Foto ulang'}</Button><Button variant="primary" disabled={busy} onClick={send}>{busy ? 'Mengirim...' : 'Kirim presensi'}</Button></div></div>}
            {ses.geo && <p className="mt-3 flex gap-2 text-sm text-mute"><MapPin className="mt-0.5 size-4 shrink-0" aria-hidden />Lokasi diperiksa dalam radius {ses.geo.radius} m dari {ses.geo.label}.</p>}</Panel>}
        </>}
      </div>
    </Page>
  );
}
