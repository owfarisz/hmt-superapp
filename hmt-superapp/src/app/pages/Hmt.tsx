import { ArrowRight, Award, BookOpenCheck, Boxes, FilePlus2, GraduationCap, HandHeart, Landmark, LibraryBig, Megaphone, Newspaper, Palette, Shirt, Sparkles, UsersRound, Wrench, Music4, type LucideIcon } from 'lucide-react';
import { useState, type ReactNode } from 'react';
import { Link } from 'react-router';
import { STAGE_LABEL, currentVersion, divName, docStage, postsFor, readers, receiptOf, unread } from '@/lib/selectors';
import { BIDANG } from '@/lib/permissions';
import type { Doc, Post } from '@/lib/types';
import { fmtDateTime, fmtMonth, monthKey } from '@/lib/time';

import { useMe } from '../me';
import { PostRow } from '../ui/PostCard';
import { Bar, Chip, Empty, LinkButton, Page, cx } from '../ui/kit';

export type Bagian = 'kabar' | 'dokumen' | 'layanan' | 'divisi';
const INFO: Record<Bagian, [string, string]> = { kabar: ['Kabar', 'Berita, kajian, dan pengumuman himpunan.'], dokumen: ['Dokumen', 'Dokumen resmi, dari tahap membaca sampai disahkan.'], layanan: ['Layanan', 'Cari berdasarkan keperluanmu, tidak perlu tahu divisinya.'], divisi: ['Divisi', 'Siapa mengurus apa di himpunan.'] };
/** Di layar lebar keempat bagian ada di sidebar. Di HP pindahnya lewat baris di atas, karena bilah bawah hanya muat satu tombol HMT. */
export default function Hmt({ bagian }: { bagian: Bagian }) {
  const { s, id, can } = useMe(), n = unread(s, id).length;
  return <Page title={INFO[bagian][0]} sub={INFO[bagian][1]} actions={can('document.publish') && bagian === 'dokumen' && <LinkButton to="/kelola/dokumen" variant="primary" icon={FilePlus2}>Kelola dokumen</LinkButton>}>
    <nav aria-label="Bagian HMT" className="scroll-x -mx-4 mb-5 flex gap-1 border-b border-line px-4 sm:mx-0 sm:px-0 lg:hidden">{(Object.keys(INFO) as Bagian[]).map((b) => <Link key={b} to={`/hmt/${b}`} aria-current={b === bagian ? 'page' : undefined} className={cx('relative inline-flex min-h-11 items-center whitespace-nowrap px-3 text-[15px] font-semibold', b === bagian ? 'text-r600 after:absolute after:inset-x-2 after:-bottom-px after:h-[3px] after:rounded-t after:bg-r500' : 'text-mute')}>{INFO[b][0]}{b === 'dokumen' && n > 0 && <span className="num ml-1.5 rounded-full bg-r50 px-1.5 py-0.5 text-xs text-r600">{n}</span>}</Link>)}</nav>
    {bagian === 'kabar' ? <Kabar /> : bagian === 'dokumen' ? <Dokumen /> : bagian === 'layanan' ? <Layanan /> : <Divisi />}
  </Page>;
}
const Judul = ({ children, n }: { children: ReactNode; n?: number }) => <h2 className="head mb-3 text-lg">{children}{n !== undefined && <span className="num ml-2 font-normal text-mute">{n}</span>}</h2>;

// ── Kabar ─────────────────────────────────────────────────────────
const JENIS: [string, string, Post['category'][]][] = [['', 'Semua', []], ['himpunan', 'Himpunan', ['kabar', 'internalisasi', 'konser', 'video']], ['kajian', 'Kajian', ['kajian']], ['ikut', 'Event dan lomba', ['kegiatan', 'lomba', 'olahraga', 'sosial']]];
function Kabar() {
  const { s, id } = useMe(); const [j, setJ] = useState(''); const jenis = JENIS.find((x) => x[0] === j)![2], baca = postsFor(s, id).filter((p) => !j || jenis.includes(p.category));
  return <section className="max-w-[820px]">
    <div role="group" aria-label="Jenis kabar" className="scroll-x -mx-4 flex gap-1.5 px-4 sm:mx-0 sm:px-0">{JENIS.map(([k, t]) => <button key={k} type="button" aria-pressed={j === k} onClick={() => setJ(k)} className={cx('min-h-10 shrink-0 rounded-full border px-4 text-sm font-semibold transition-colors', j === k ? 'border-r600 bg-r600 text-white' : 'border-line bg-white hover:bg-r25')}>{t}</button>)}</div>
    <div className="mt-1 divide-y divide-line">{baca.map((p) => <PostRow key={p.id} s={s} p={p} />)}</div>{!baca.length && <div className="mt-3"><Empty>Belum ada kabar jenis ini.</Empty></div>}</section>;
}

// ── Dokumen: dikelompokkan menurut apa yang perlu kamu lakukan ────
function Dokumen() {
  const { s, id } = useMe(); const docs = s.docs.filter((d) => !d.archivedAt), perlu = unread(s, id), sah = docs.filter((d) => docStage(s, d) === 'sah' || !d.mandatory), jalan = docs.filter((d) => !perlu.includes(d) && !sah.includes(d));
  return <div className="space-y-9">
    <section><Judul n={perlu.length || undefined}>Perlu kamu baca</Judul>{perlu.length ? <ul className="grid gap-3 md:grid-cols-2">{perlu.map((d) => <Kartu key={d.id} d={d} utama />)}</ul> : <p className="flex items-center gap-2.5 rounded-panel bg-navy50 px-4 py-3.5 font-medium text-navy"><BookOpenCheck className="size-5 shrink-0" aria-hidden />Tidak ada. Semua dokumen wajib sudah kamu baca.</p>}</section>
    {jalan.length > 0 && <section><Judul n={jalan.length}>Sedang berjalan</Judul><ul className="grid gap-3 md:grid-cols-2">{jalan.map((d) => <Kartu key={d.id} d={d} />)}</ul></section>}
    {sah.length > 0 && <section><Judul n={sah.length}>Arsip dan rujukan</Judul><ul className="divide-y divide-line rounded-panel border border-line bg-white">{sah.map((d) => <li key={d.id}><Link to={`/hmt/dokumen/${d.id}`} className="group flex items-center gap-4 px-4 py-3.5 sm:px-5"><span className="min-w-0 flex-1"><span className="block font-semibold group-hover:text-r500">{d.title}</span><span className="block text-sm text-mute">{divName(s, d.divisionId)}, versi {currentVersion(d).no}{docStage(s, d) === 'sah' && ', sudah disahkan'}</span></span><ArrowRight className="size-4 shrink-0 text-mute transition-transform group-hover:translate-x-0.5" aria-hidden /></Link></li>)}</ul></section>}
  </div>;
}
function Kartu({ d, utama }: { d: Doc; utama?: boolean }) {
  const { s, id } = useMe(); const v = currentVersion(d), r = readers(s, v.id), st = docStage(s, d), done = !!receiptOf(s, v.id, id)?.doneAt, k = s.kopriks.find((x) => x.versionId === v.id && x.status === 'dijadwalkan');
  return <li className={cx('flex flex-col rounded-panel border bg-white p-4 sm:p-5', utama ? 'border-r200' : 'border-line')}>
    <div className="mb-2 flex flex-wrap gap-2"><Chip tone={st === 'dibaca' ? 'yellow' : 'navy'}>{STAGE_LABEL[st]}</Chip>{done && <Chip icon={BookOpenCheck}>Sudah kamu baca</Chip>}</div><h3 className="head text-lg">{d.title}</h3><p className="mt-1 text-sm text-mute">{divName(s, d.divisionId)}, versi {v.no}, {v.pages.length} halaman</p>
    {['dibaca', 'siap', 'koprik'].includes(st) && <div className="mt-4"><Bar value={r} max={v.n} mark={v.threshold} color={r >= v.threshold ? 'bg-navy' : 'bg-r500'} label="Jumlah pembaca" /><p className="num mt-2 text-sm">{r} dari {v.n} anggota sudah membaca. {r >= v.threshold ? 'Ambang tercapai.' : `Koprik bisa dimulai pada ${v.threshold}.`}</p></div>}{k && <p className="mt-1 text-sm text-mute">Koprik dijadwalkan {fmtDateTime(k.start)}</p>}
    <div className="mt-4 flex flex-1 items-end"><LinkButton to={`/hmt/dokumen/${d.id}`} variant={utama ? 'primary' : 'secondary'}>{done ? 'Buka lagi' : 'Baca dokumen'}</LinkButton></div></li>;
}

// ── Layanan: dikelompokkan menurut keperluan anggota ──────────────
type L = [string, LucideIcon, string, string, string];
const LAYANAN: [string, L[]][] = [
  ['Minta dan pinjam', [['/desain', Palette, 'Minta desain', 'Poster, feeds, sertifikat, dan lainnya', 'Yudha Bumi'], ['/hmt/divisi/pmb', Boxes, 'Pinjam inventaris', 'Lihat barang yang sedang tersedia', 'PMB'], ['/hmt/divisi/bu', Shirt, 'Pesan merchandise', 'Katalog dan pemesanan lewat WhatsApp', 'Badan Usaha']]],
  ['Orang dan kegiatan', [['/hmt/apresiasi', Award, 'Apresiasi dan ulang tahun', 'Best staff, juara lomba, ucapan', 'Internal'], ['/anggota', UsersRound, 'Direktori anggota', 'Cari anggota aktif', 'MSDA'], ['/hmt/divisi/ekstrakampus', LibraryBig, 'Cerita alumni', 'Pengalaman dan pesan dari lapangan', 'Ekstrakampus'], ['/hmt/divisi/sosmas', HandHeart, 'Donasi dan aksi sosial', 'Progres penggalangan dana', 'Sosmas'], ['/hmt/divisi/osd', Music4, 'Latihan OSD', 'Jadwal latihan dan tampil', 'OSD']]],
  ['Belajar dan lomba', [['/akademik', GraduationCap, 'Tutor dan beasiswa', 'Jadwal ujian, rekaman tutor, beasiswa', 'Kesra'], ['/hmt/divisi/dpkk', Wrench, 'Modul software tambang', 'Pilih software dan kumpulkan modul', 'DPKK'], ['/hmt/divisi/dkk', Sparkles, 'Cari ahli untuk lomba', 'Direktori anggota dan referensi lomba', 'DKK'], ['/hmt/divisi/kaprop', Newspaper, 'Berita tambang', 'Pilihan bacaan dari Kaprop', 'Kaprop']]],
  ['Suara dan keterbukaan', [['/hmt/divisi/senator', Megaphone, 'Kirim aspirasi', 'Boleh tanpa nama', 'Senator'], ['/hmt/divisi/bendahara', Landmark, 'Laporan keuangan', 'Pemasukan dan pengeluaran per bulan', 'Bendahara']]],
];
function Layanan() {
  const { s, id } = useMe(); const bulan = monthKey(), aspirasi = !s.aspirationDone[bulan]?.includes(id);
  return <div className="lg:columns-2 lg:gap-x-10">{LAYANAN.map(([t, xs]) => <section key={t} className="mb-8 break-inside-avoid"><Judul>{t}</Judul><ul className="divide-y divide-line rounded-panel border border-line bg-white">{xs.map(([to, I, n, d, div]) => <li key={to}><Link to={to} className="group flex items-center gap-3.5 px-4 py-3.5"><I className="size-[22px] shrink-0 text-r500" aria-hidden /><span className="min-w-0 flex-1"><span className="block font-semibold leading-snug group-hover:text-r500">{n}</span><span className="block text-sm text-mute">{to.endsWith('senator') && aspirasi ? <span className="font-semibold text-r600">Aspirasi {fmtMonth(bulan)} belum kamu isi</span> : d}</span></span><span className="shrink-0 text-right text-[13px] text-mute">{div}</span></Link></li>)}</ul></section>)}</div>;
}

// ── Divisi: mengikuti susunan organogram ──────────────────────────
function Divisi() {
  const { s } = useMe();
  return <div className="-mt-2 divide-y divide-line">{BIDANG.map((b) => <section key={b.id} className="grid gap-x-8 gap-y-2 py-5 lg:grid-cols-[230px_minmax(0,1fr)]"><h2 className="head text-lg lg:pt-2.5">{b.name}</h2><ul className="grid gap-x-6 sm:grid-cols-2 xl:grid-cols-3">{s.divisions.filter((d) => d.bidang === b.id).map((d) => <li key={d.id}><Link to={`/hmt/divisi/${d.id}`} className="group -mx-3 block rounded-control px-3 py-2.5 hover:bg-white"><span className="block font-semibold group-hover:text-r500">{d.name}</span><span className="mt-0.5 block text-sm text-mute">{d.about}</span></Link></li>)}</ul></section>)}</div>;
}
