import { useState } from 'react';
import { enrollFace, giveConsent } from '@/lib/actions';
import { dispatch, useStore } from '@/lib/store';
import { Camera } from './Camera';
import { Button, Check_, Modal, run } from './kit';
/** Persetujuan terpisah, lalu tiga foto. Foto pendaftaran tidak disimpan. */
export function FaceEnroll({ open, onClose }: { open: boolean; onClose: () => void }) {
  const s = useStore(); const [ok, setOk] = useState(false); const [step, setStep] = useState<'izin' | 'foto'>('izin'); const [n, setN] = useState(0); const close = () => { setStep('izin'); setOk(false); setN(0); onClose(); };
  const hints = ['Lihat lurus ke kamera', 'Menoleh sedikit ke kiri', 'Menoleh sedikit ke kanan'];
  return <Modal open={open} onClose={close} title={step === 'izin' ? 'Persetujuan data wajah' : `Foto ${Math.min(n + 1, 3)} dari 3`} sub={step === 'foto' ? hints[Math.min(n, 2)] : undefined} footer={step === 'izin' && <><Button onClick={close}>Tidak setuju</Button><Button variant="primary" disabled={!ok} onClick={() => { if (run(() => dispatch(giveConsent, 'wajah'))) setStep('foto'); }}>Setuju dan lanjut</Button></>}>
    {step === 'izin' ? <div className="space-y-3"><dl className="space-y-3">{[['Tujuan', 'Memastikan presensi agenda kuorum diisi oleh orang yang benar.'], ['Data yang dipakai', 'Pola wajah dari tiga foto, foto saat presensi, dan lokasi saat presensi.'], ['Masa simpan', `Foto presensi ${s.settings.photoDays} hari. Pola wajah sampai kamu menarik persetujuan atau keluar dari himpunan.`], ['Siapa yang bisa melihat', 'Petugas presensi, dan setiap pembukaan foto dicatat.'], ['Hakmu', 'Boleh menolak tanpa sanksi dan presensi lewat petugas. Persetujuan bisa ditarik kapan saja dari halaman Profil.']].map(([a, b]) => <div key={a}><dt className="font-semibold">{a}</dt><dd className="text-mute">{b}</dd></div>)}</dl><p className="rounded-xl bg-yellow50 px-3.5 py-3 text-sm">Di prototipe ini pola wajah tidak dihitung dan tiga foto pendaftaran langsung dibuang.</p><Check_ checked={ok} onChange={setOk} label="Saya menyetujui penggunaan data wajah untuk presensi." /></div>
      : <Camera key={n} label={`Ambil foto ${Math.min(n + 1, 3)}`} onShot={() => { if (n < 2) setN(n + 1); else if (run(() => dispatch(enrollFace, 3), 'Wajah terdaftar.')) close(); }} />}
  </Modal>;
}
