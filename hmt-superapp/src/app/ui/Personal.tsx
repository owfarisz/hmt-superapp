import { useEffect, useState } from 'react';
import { deletePersonal, savePersonal } from '@/lib/actions';
import { dispatch, getState } from '@/lib/store';
import { at, dateKey, hm } from '@/lib/time';
import { Button, FormModal, Input, run } from './kit';
/** Tambah atau ubah jadwal pribadi. */
export function PersonalForm({ open, onClose, id, day }: { open: boolean; onClose: () => void; id?: string; day?: string }) {
  const empty = { title: '', date: day ?? dateKey(), start: '19:00', end: '20:00', location: '' }; const [f, set] = useState(empty);
  useEffect(() => { if (!open) return; const p = getState().personal.find((x) => x.id === id); set(p ? { title: p.title, date: dateKey(p.start), start: hm(p.start), end: hm(p.end), location: p.location } : empty); }, [open, id, day]);
  const u = (k: keyof typeof f) => (e: { target: { value: string } }) => set({ ...f, [k]: e.target.value });
  return <FormModal open={open} onClose={onClose} title={id ? 'Ubah jadwal pribadi' : 'Tambah jadwal pribadi'} sub="Hanya kamu yang bisa melihatnya." submit="Simpan" extra={id && <Button variant="danger" onClick={() => { if (run(() => dispatch(deletePersonal, id), 'Jadwal dihapus.')) onClose(); }}>Hapus</Button>}
    onSubmit={() => run(() => dispatch(savePersonal, { id, title: f.title, start: at(f.date, f.start), end: at(f.date, f.end), location: f.location }), 'Jadwal disimpan.')}>
    <Input label="Kegiatan" value={f.title} onChange={u('title')} autoFocus maxLength={120} /><Input label="Tanggal" type="date" value={f.date} onChange={u('date')} />
    <div className="grid grid-cols-2 gap-3"><Input label="Mulai" type="time" value={f.start} onChange={u('start')} /><Input label="Selesai" type="time" value={f.end} onChange={u('end')} /></div><Input label="Tempat (opsional)" value={f.location} onChange={u('location')} />
  </FormModal>;
}
