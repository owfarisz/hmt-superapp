import { useState } from 'react';
import { enrollFace, giveConsent } from '@/lib/actions';
import { dispatch, useStore } from '@/lib/store';
import { LANGKAH_DAFTAR } from '@/lib/wajah';
import { VideoWajah } from './VideoWajah';
import { Button, Check_, Modal, run } from './kit';
/** Persetujuan terpisah, lalu satu video singkat. Videonya tidak disimpan. */
export function FaceEnroll({ open, onClose, onDone }: { open: boolean; onClose: () => void; onDone?: () => void }) {
  const s = useStore(); const [ok, setOk] = useState(false); const [step, setStep] = useState<'izin' | 'video'>('izin'); const close = () => { setStep('izin'); setOk(false); onClose(); };
  const simpan = (pola?: number[]) => { if (run(() => dispatch(enrollFace, pola), pola ? 'Wajah terdaftar.' : 'Wajah contoh terdaftar.')) { close(); onDone?.(); } };
  return <Modal open={open} onClose={close} title={step === 'izin' ? 'Persetujuan data wajah' : 'Rekam wajahmu'} sub={step === 'video' ? 'Ikuti petunjuknya, sekitar 10 detik. Lepas masker dan kacamata hitam.' : undefined} footer={step === 'izin' && <><Button onClick={close}>Tidak setuju</Button><Button variant="primary" disabled={!ok} onClick={() => { if (run(() => dispatch(giveConsent, 'wajah'))) setStep('video'); }}>Setuju dan lanjut</Button></>}>
    {step === 'izin' ? <div className="space-y-3"><dl className="space-y-3">{[['Tujuan', 'Memastikan presensi agenda kuorum diisi oleh orang yang benar.'], ['Data yang dipakai', 'Pola wajah dari video singkat, satu foto saat presensi, dan lokasi saat presensi. Videonya tidak disimpan.'], ['Masa simpan', `Foto presensi ${s.settings.photoDays} hari. Pola wajah sampai kamu menarik persetujuan atau keluar dari himpunan.`], ['Siapa yang bisa melihat', 'Petugas presensi, dan setiap pembukaan foto dicatat.'], ['Hakmu', 'Boleh menolak tanpa sanksi dan presensi lewat petugas. Persetujuan bisa ditarik kapan saja dari halaman Profil.']].map(([a, b]) => <div key={a}><dt className="font-semibold">{a}</dt><dd className="text-mute">{b}</dd></div>)}</dl><p className="rounded-xl bg-yellow50 px-3.5 py-3 text-sm">Di prototipe ini wajahmu dihitung di perangkatmu sendiri dan polanya hanya tersimpan di browser ini.</p><Check_ checked={ok} onChange={setOk} label="Saya menyetujui penggunaan data wajah untuk presensi." /></div>
      : <><VideoWajah langkah={LANGKAH_DAFTAR} onSelesai={(x) => simpan(x.pola)} /><div className="mt-4 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-dashed border-[#C9A24A] bg-yellow50 px-3.5 py-2.5 text-sm"><span>Demo tanpa kamera?</span><Button small onClick={() => simpan()}>Pakai wajah contoh</Button></div></>}
  </Modal>;
}
