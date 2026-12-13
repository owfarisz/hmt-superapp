import { ArrowLeft, ArrowRight, CameraOff, Eye, RefreshCw, ScanFace } from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';
import { PERINTAH, gabung, konsisten, maju, selesai, sesiBaru, type Langkah, type Sesi } from '@/lib/wajah';
import type { Mesin } from '@/lib/wajah-mesin';
import { Button, Note, cx } from './kit';

type Tahap = 'muat' | 'jalan' | 'hitung' | 'gagal';
const IKON = { lurus: ScanFace, kiri: ArrowLeft, kanan: ArrowRight, kedip: Eye };
/** Potret 360 px dari video, dipakai petugas bila hasilnya perlu ditinjau. */
const potret = (v: HTMLVideoElement) => { const w = 360, h = Math.round((v.videoHeight / v.videoWidth) * w), c = document.createElement('canvas'); c.width = w; c.height = h; c.getContext('2d')!.drawImage(v, 0, 0, w, h); return c.toDataURL('image/jpeg', 0.7); };

/** Video singkat dengan gerakan yang diminta. Videonya tidak direkam: yang keluar hanya pola wajah dan satu potret. */
export function VideoWajah({ langkah, onSelesai }: { langkah: Langkah[]; onSelesai: (x: { pola: number[]; foto: string }) => void }) {
  const video = useRef<HTMLVideoElement>(null), kirim = useRef(onSelesai); kirim.current = onSelesai;
  const [tahap, setTahap] = useState<Tahap>('muat'), [sesi, setSesi] = useState<Sesi>(() => sesiBaru(langkah, 0)), [pesan, setPesan] = useState<string | null>(null), [galat, setGalat] = useState(''), [coba, setCoba] = useState(0);
  const mulai = useCallback(() => {
    let mati = false, raf = 0, stream: MediaStream | undefined; setTahap('muat'); setGalat(''); setPesan(null);
    const gagal = (t: string) => { if (!mati) { setGalat(t); setTahap('gagal'); } stream?.getTracks().forEach((x) => x.stop()); };
    (async () => {
      const v = video.current!; let mesin: Mesin;
      try { if (!navigator.mediaDevices?.getUserMedia) throw new DOMException('', 'NotFoundError'); stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'user', width: { ideal: 640 }, height: { ideal: 480 } }, audio: false }); if (mati) return stream.getTracks().forEach((x) => x.stop()); v.srcObject = stream; await v.play().catch(() => {}); }
      catch (e) { return gagal((e as DOMException).name === 'NotAllowedError' ? 'Izin kamera ditolak. Buka pengaturan situs di browser, izinkan kamera, lalu coba lagi.' : 'Kamera tidak ditemukan di perangkat ini.'); }
      try { mesin = await (await import('@/lib/wajah-mesin')).siapkanMesin(); } catch (e) { console.warn(e); return gagal('Pembaca wajah gagal dimuat. Periksa koneksi, lalu coba lagi.'); }
      if (mati) return; let s = sesiBaru(langkah, performance.now()), foto = '', sibuk = false, lalu = 0; const pola: Float32Array[] = []; setSesi(s); setTahap('jalan');
      const putar = async () => {
        if (mati) return; raf = requestAnimationFrame(putar); const kini = performance.now(); if (sibuk || kini - lalu < 70 || v.readyState < 2) return; lalu = kini; sibuk = true;
        try {
          const b = mesin.baca(v, kini), r = maju(s, b, kini); if (r.sesi.ke < s.ke) { pola.length = 0; foto = ''; } s = r.sesi; setSesi(s); setPesan(r.pesan);
          if (r.ambil && b.titik) { if (!foto) foto = potret(v); pola.push(await mesin.pola(v, b.titik)); }
          if (mati) return; if (s.gagal) { cancelAnimationFrame(raf); mati = true; stream?.getTracks().forEach((x) => x.stop()); setGalat(s.gagal); setTahap('gagal'); return; }
          if (selesai(s)) { cancelAnimationFrame(raf); mati = true; stream?.getTracks().forEach((x) => x.stop()); if (!pola.length || !konsisten(pola)) { setGalat('Wajah di videonya berubah-ubah. Pastikan cahayanya cukup dan hanya kamu yang terlihat.'); setTahap('gagal'); return; } setTahap('hitung'); kirim.current({ pola: gabung(pola), foto }); }
        } catch (e) { console.warn(e); mati = true; cancelAnimationFrame(raf); stream?.getTracks().forEach((x) => x.stop()); setGalat('Pembacaan wajah terhenti. Coba lagi.'); setTahap('gagal'); } finally { sibuk = false; }
      };
      raf = requestAnimationFrame(putar);
    })();
    return () => { mati = true; cancelAnimationFrame(raf); stream?.getTracks().forEach((x) => x.stop()); };
  }, [langkah]);
  useEffect(() => mulai(), [mulai, coba]);

  const l = langkah[Math.min(sesi.ke, langkah.length - 1)], Ikon = IKON[l], K = 2 * Math.PI * 47, tiap = K / langkah.length;
  return <div className="text-center">
    <div className="relative mx-auto aspect-square w-full max-w-[300px]">
      <div className="absolute inset-[5%] overflow-hidden rounded-full bg-ink"><video ref={video} muted playsInline className={cx('size-full -scale-x-100 object-cover transition-opacity', tahap !== 'jalan' && 'opacity-40')} aria-label="Preview kamera" />{tahap === 'gagal' && <CameraOff className="absolute inset-0 m-auto size-10 text-white/80" aria-hidden />}</div>
      <svg viewBox="0 0 100 100" className="absolute inset-0 -rotate-90" aria-hidden>{langkah.map((_, i) => <circle key={i} cx="50" cy="50" r="47" fill="none" strokeWidth="3" strokeLinecap="round" strokeDasharray={`${tiap - 5} ${K}`} strokeDashoffset={-(i * tiap + 2.5)} className={cx('transition-[stroke] duration-300', tahap === 'hitung' || i < sesi.ke ? 'stroke-navy' : i === sesi.ke && tahap === 'jalan' ? 'stroke-yellow' : 'stroke-line')} />)}</svg>
    </div>
    <div aria-live="polite" className="mt-4 min-h-[68px]">
      {tahap === 'muat' ? <><p className="head text-lg">Menyiapkan kamera</p><p className="text-sm text-mute">Pertama kali perlu men-download pembaca wajah, sekitar 20 MB.</p></>
        : tahap === 'jalan' ? <><p className="head flex items-center justify-center gap-2 text-xl"><Ikon className="size-6 text-r500" aria-hidden />{sesi.ke === langkah.length - 1 && langkah.length > 1 ? 'Terakhir, lihat lurus lagi' : PERINTAH[l]}</p><p className={cx('mt-0.5 text-sm', pesan ? 'font-semibold text-r600' : 'text-mute')}>{pesan ?? `Langkah ${sesi.ke + 1} dari ${langkah.length}`}</p></>
        : tahap === 'hitung' ? <p className="head text-lg">Selesai</p> : <div className="space-y-3 text-left"><Note tone="red">{galat}</Note><Button icon={RefreshCw} className="w-full" onClick={() => setCoba(coba + 1)}>Coba lagi</Button></div>}
    </div>
  </div>;
}
