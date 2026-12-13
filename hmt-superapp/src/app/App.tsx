import { Component, lazy, Suspense, useEffect, type ReactNode } from 'react';
import { BrowserRouter, Navigate, Route, Routes, useLocation } from 'react-router';
import { dispatch, getState, useStore, useUser } from '@/lib/store';
import { memberOf } from '@/lib/selectors';
import { duePosts, purgePhotos, releasePosts } from '@/lib/actions';
import { nowIso } from '@/lib/time';
import { Toaster, Button } from './ui/kit';
import { NotFound } from './ui/NotFound';
import Shell from './Shell';
import Login from './pages/Login';
import Home from './pages/Home';
import Jadwal from './pages/Jadwal';

const Agenda = lazy(() => import('./pages/Agenda')), Presensi = lazy(() => import('./pages/Presensi')), Akademik = lazy(() => import('./pages/Akademik')), Tutor = lazy(() => import('./pages/Tutor'));
const Hmt = lazy(() => import('./pages/Hmt')), Kabar = lazy(() => import('./pages/Kabar')), Dokumen = lazy(() => import('./pages/Dokumen')), Divisi = lazy(() => import('./pages/Divisi')), Apresiasi = lazy(() => import('./pages/Apresiasi'));
const Rapor = lazy(() => import('./pages/Rapor')), Profil = lazy(() => import('./pages/Profil')), Anggota = lazy(() => import('./pages/Anggota')), Cari = lazy(() => import('./pages/Cari')), Notifikasi = lazy(() => import('./pages/Notifikasi'));
const Papan = lazy(() => import('./pages/Papan')), Desain = lazy(() => import('./pages/Desain')), Kelola = lazy(() => import('./pages/admin/Kelola'));
const KAgenda = lazy(() => import('./pages/admin/Agenda')), KKehadiran = lazy(() => import('./pages/admin/Kehadiran')), KPresensi = lazy(() => import('./pages/admin/Presensi')), KDokumen = lazy(() => import('./pages/admin/Dokumen')), KKinerja = lazy(() => import('./pages/admin/Kinerja')), KNilai = lazy(() => import('./pages/admin/Nilai')), KKonten = lazy(() => import('./pages/admin/Konten')), KData = lazy(() => import('./pages/admin/Data')), KAkun = lazy(() => import('./pages/admin/Akun')), KSistem = lazy(() => import('./pages/admin/Sistem'));

class Boundary extends Component<{ children: ReactNode }, { bad: boolean }> {
  state = { bad: false };
  static getDerivedStateFromError() { return { bad: true }; }
  render() { return this.state.bad ? <div className="grid min-h-dvh place-items-center p-6 text-center"><div><h1 className="head text-xl">Halaman ini gagal dibuka</h1><p className="mt-2 text-mute">Muat ulang halaman. Data yang sudah tersimpan tidak hilang.</p><Button variant="primary" className="mt-4" onClick={() => location.assign('/app')}>Kembali ke Home</Button></div></div> : this.props.children; }
}
const Loading = () => <div role="status" className="mx-auto max-w-[1120px] space-y-4 px-4 pt-9 sm:px-10"><span className="sr-only">Memuat halaman</span><div className="h-9 w-56 animate-pulse rounded-lg bg-line" /><div className="h-48 animate-pulse rounded-panel bg-line/60" /></div>;
function ScrollTop() { const { pathname } = useLocation(); useEffect(() => { window.scrollTo(0, 0); }, [pathname]); return null; }

/** Alamat lama /hmt?tab=... tetap jalan. */
function HmtIndex() { const t = new URLSearchParams(useLocation().search).get('tab'); return <Navigate to={`/hmt/${t && ['dokumen', 'layanan', 'divisi'].includes(t) ? t : 'kabar'}`} replace />; }
function Inner() {
  const s = useStore(), id = useUser(), loc = useLocation(); const m = memberOf(s, id ?? undefined);
  useEffect(() => { const now = nowIso(); if (id && s.records.some((r) => r.photoUntil && r.photoUntil < now)) dispatch(purgePhotos); }, [id]);
  useEffect(() => { if (!id) return; const go = () => { if (duePosts(getState()).length) dispatch(releasePosts); }; go(); const t = setInterval(go, 20_000); return () => clearInterval(t); }, [id]);
  if (!m || m.status !== 'aktif') return loc.pathname === '/masuk' ? <Login /> : <Navigate to="/masuk" replace state={{ to: loc.pathname + loc.search }} />;
  if (loc.pathname === '/masuk') return <Navigate to={(loc.state as { to?: string } | null)?.to ?? '/'} replace />;
  return (
    <Shell key={id}>
      <Suspense fallback={<Loading />}>
        <Routes>
          <Route index element={<Home />} /><Route path="jadwal" element={<Jadwal />} /><Route path="agenda/:id" element={<Agenda />} /><Route path="presensi/:id" element={<Presensi />} />
          <Route path="akademik" element={<Akademik />} /><Route path="akademik/tutor/:id" element={<Tutor />} />
          <Route path="hmt" element={<HmtIndex />} />{(['kabar', 'dokumen', 'layanan', 'divisi'] as const).map((b) => <Route key={b} path={`hmt/${b}`} element={<Hmt bagian={b} />} />)}<Route path="hmt/kabar/:id" element={<Kabar />} /><Route path="hmt/dokumen/:id" element={<Dokumen />} /><Route path="hmt/divisi/:id" element={<Divisi />} /><Route path="hmt/apresiasi" element={<Apresiasi />} />
          <Route path="rapor" element={<Rapor />} /><Route path="profil" element={<Profil />} /><Route path="anggota" element={<Anggota />} /><Route path="cari" element={<Cari />} /><Route path="notifikasi" element={<Notifikasi />} />
          <Route path="papan/:id?" element={<Papan />} /><Route path="desain" element={<Desain />} />
          <Route path="kelola" element={<Kelola />} /><Route path="kelola/agenda" element={<KAgenda />} /><Route path="kelola/kehadiran/:id?" element={<KKehadiran />} /><Route path="kelola/presensi/:id?" element={<KPresensi />} /><Route path="kelola/dokumen" element={<KDokumen />} /><Route path="kelola/kinerja" element={<KKinerja />} /><Route path="kelola/nilai" element={<KNilai />} /><Route path="kelola/konten" element={<KKonten />} /><Route path="kelola/data/:key?" element={<KData />} /><Route path="kelola/akun" element={<KAkun />} /><Route path="kelola/sistem" element={<KSistem />} />
          <Route path="*" element={<NotFound />} />
        </Routes>
      </Suspense>
    </Shell>
  );
}
export default function App() { return <Boundary><BrowserRouter basename="/app"><ScrollTop /><Inner /><Toaster /></BrowserRouter></Boundary>; }
