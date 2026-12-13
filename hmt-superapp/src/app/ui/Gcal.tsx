import { CalendarSync, FileUp } from 'lucide-react';
import { useId, useState } from 'react';
import { clearGcal, importGcal } from '@/lib/actions';
import { bacaBerkas, type IcsItem } from '@/lib/ics';
import { dispatch } from '@/lib/store';
import { addDays, clock, dateKey, fmtDate, fmtDateTime, fmtDay } from '@/lib/time';
import { useMe } from '../me';
import { Button, Ext, Modal, Note, cx, run } from './kit';

/** Salin jadwal dari ekspor Google Calendar. Berkasnya dibaca di browser dan tidak dikirim ke mana pun. */
export function Gcal({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { s, id } = useMe(); const fid = useId(); const [items, setItems] = useState<IcsItem[] | null>(null), [nama, setNama] = useState(''), [galat, setGalat] = useState(''), [seret, setSeret] = useState(false); const lalu = s.gcal[id], dari = addDays(dateKey(), -30), sampai = addDays(dateKey(), 180);
  const close = () => { setItems(null); setGalat(''); onClose(); };
  const baca = async (f?: File) => { if (!f) return; setGalat(''); setNama(f.name); try { const x = await bacaBerkas(f, dari, sampai); if (!x.length) return setGalat(`Tidak ada jadwal antara ${fmtDate(dari)} dan ${fmtDate(sampai)} di berkas ini.`); setItems(x); } catch { setGalat('Berkas ini bukan ekspor Google Calendar. Pilih berkas .zip atau .ics hasil ekspor.'); } };
  const depan = items?.filter((x) => x.end > new Date().toISOString()) ?? [];
  return <Modal open={open} onClose={close} title="Sync Google Calendar" sub={lalu ? `Terakhir disalin ${fmtDateTime(lalu.at)}, ${lalu.jumlah} jadwal.` : 'Salin jadwal pribadimu ke sini.'}
    footer={items ? <><Button onClick={() => setItems(null)}>Ganti berkas</Button><Button variant="primary" onClick={() => { if (run(() => dispatch(importGcal, items), `${items.length} jadwal disalin dari Google Calendar.`)) close(); }}>Salin {items.length} jadwal</Button></> : lalu && <Button variant="danger" className="mr-auto" onClick={() => { if (run(() => dispatch(clearGcal), 'Jadwal dari Google Calendar dihapus.')) close(); }}>Hapus jadwal Google</Button>}>
    {items ? <div className="space-y-3"><p><span className="font-semibold">{nama}</span> berisi {items.length} jadwal dari {fmtDate(items[0].start)} sampai {fmtDate(items.at(-1)!.start)}.</p><ul className="divide-y divide-line rounded-xl border border-line px-3.5">{(depan.length ? depan : items).slice(0, 5).map((x) => <li key={x.uid + x.start} className="flex gap-3 py-2.5"><span className="num w-28 shrink-0 text-sm text-mute">{fmtDay(x.start).split(', ')[1]}<br />{x.allDay ? 'Seharian' : clock(x.start)}</span><span className="min-w-0 font-medium">{x.title}</span></li>)}</ul>{lalu && <Note tone="navy">Salinan sebelumnya diganti, jadi tidak ada jadwal ganda.</Note>}</div>
      : <div className="space-y-4">
        <ol className="list-decimal space-y-1.5 pl-5"><li>Buka <Ext href="https://calendar.google.com/calendar/r/settings/export">Ekspor Google Calendar</Ext> dari laptop. Aplikasi HP tidak punya menu ini.</li><li>Klik <b>Ekspor</b>. Berkas .zip akan terunduh.</li><li>Unggah berkas itu di sini, tidak perlu dibuka dulu.</li></ol>
        <label htmlFor={fid} onDragOver={(e) => { e.preventDefault(); setSeret(true); }} onDragLeave={() => setSeret(false)} onDrop={(e) => { e.preventDefault(); setSeret(false); baca(e.dataTransfer.files[0]); }} className={cx('flex min-h-32 cursor-pointer flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed px-4 py-6 text-center transition-colors focus-within:border-navy', seret ? 'border-r500 bg-r50' : 'border-[#CDBFB9] hover:bg-r25')}><FileUp className="size-7 text-r500" aria-hidden /><span className="font-semibold">Pilih berkas .zip atau .ics</span><span className="text-sm text-mute">atau tarik ke sini</span><input id={fid} type="file" accept=".zip,.ics,text/calendar,application/zip" className="sr-only" onChange={(e) => { baca(e.target.files?.[0]); e.target.value = ''; }} /></label>
        {galat && <Note tone="red">{galat}</Note>}
        <p className="text-sm text-mute">Yang disalin 30 hari ke belakang sampai 6 bulan ke depan, dan hanya kamu yang melihatnya. Perubahan di Google tidak ikut otomatis. Unggah lagi bila jadwalmu berubah.</p>
      </div>}
  </Modal>;
}
export const GcalButton = ({ onClick }: { onClick: () => void }) => <Button icon={CalendarSync} onClick={onClick}>Sync Google Calendar</Button>;
