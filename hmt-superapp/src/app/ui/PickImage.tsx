import { ImagePlus } from 'lucide-react';
import { useId, useState } from 'react';
import { Button, Note } from './kit';

/** Gambar dikecilkan di browser dulu, karena data demo hanya muat sekitar 5 MB. */
async function kecilkan(file: File) {
  const b = await createImageBitmap(file), k = Math.min(1, 1200 / Math.max(b.width, b.height)), c = document.createElement('canvas'); c.width = Math.round(b.width * k); c.height = Math.round(b.height * k); c.getContext('2d')!.drawImage(b, 0, 0, c.width, c.height); b.close();
  for (const q of [0.78, 0.6, 0.42]) { const u = c.toDataURL('image/jpeg', q); if (u.length < 300_000) return u; } throw new Error('besar');
}
export function PickImage({ value, onChange, label = 'Gambar (opsional)' }: { value: string; onChange: (v: string) => void; label?: string }) {
  const id = useId(), [err, setErr] = useState('');
  return <div><p className="mb-1.5 text-sm font-semibold">{label}</p><input id={id} type="file" accept="image/jpeg,image/png,image/webp" className="peer sr-only" onChange={async (e) => { const f = e.target.files?.[0]; e.target.value = ''; if (!f) return; setErr(''); try { onChange(await kecilkan(f)); } catch { setErr('Gambar tidak bisa dibaca. Pakai JPG, PNG, atau WebP.'); } }} />
    {value ? <div className="flex items-center gap-3"><img src={value} alt="Preview gambar" className="h-24 w-36 rounded-xl object-cover" /><div className="flex flex-col items-start gap-1"><label htmlFor={id} className="link inline-flex min-h-9 items-center text-sm">Ganti</label><Button small variant="ghost" onClick={() => onChange('')}>Hapus gambar</Button></div></div>
      : <label htmlFor={id} className="flex min-h-16 items-center justify-center gap-2.5 rounded-xl border-2 border-dashed border-r200 bg-r25 px-4 font-semibold hover:bg-r50 peer-focus-visible:outline-2 peer-focus-visible:outline-navy"><ImagePlus className="size-5 text-r500" aria-hidden />Upload gambar</label>}{err && <div className="mt-2"><Note tone="red">{err}</Note></div>}</div>;
}
