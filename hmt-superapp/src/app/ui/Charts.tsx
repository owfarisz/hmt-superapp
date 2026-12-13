import { useState } from 'react';
import { fmtShort } from '@/lib/time';
import { angka } from '../me';
/** Garis satu seri dengan tooltip. Angka terakhir selalu tertulis di sampingnya. */
export function Spark({ data, label }: { data: { at: string; value: number }[]; label: string }) {
  const [h, set] = useState<number | null>(null); const W = 120, H = 34, min = Math.min(...data.map((d) => d.value)), max = Math.max(...data.map((d) => d.value));
  const p = data.map((d, i) => [(i / Math.max(1, data.length - 1)) * (W - 8) + 4, H - 5 - ((d.value - min) / (max - min || 1)) * (H - 10)]); const k = h ?? data.length - 1;
  return <div className="relative" onPointerLeave={() => set(null)} onPointerMove={(e) => { const r = e.currentTarget.getBoundingClientRect(); set(Math.max(0, Math.min(data.length - 1, Math.round(((e.clientX - r.left) / r.width) * (data.length - 1))))); }}>
    <svg viewBox={`0 0 ${W} ${H}`} className="block h-auto w-full" role="img" aria-label={`${label}, ${data.length} data terakhir, dari ${angka(data[0].value)} ke ${angka(data[data.length - 1].value)}`}><polyline points={p.map((x) => x.join(',')).join(' ')} fill="none" stroke="#CB181D" strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" /><circle cx={p[k][0]} cy={p[k][1]} r="4" fill="#CB181D" stroke="#fff" strokeWidth="2" /></svg>
    {h !== null && <span className="num pointer-events-none absolute -top-7 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-md bg-ink px-2 py-0.5 text-xs font-medium text-white">{fmtShort(data[k].at)}: {angka(data[k].value)}</span>}
  </div>;
}
export const change = (v: { value: number }[]) => { const a = v.at(-2)?.value, b = v.at(-1)!.value; return a ? ((b - a) / a) * 100 : 0; };
export const fmtChange = (n: number) => `${n > 0 ? 'naik' : n < 0 ? 'turun' : 'tetap'} ${Math.abs(n).toLocaleString('id-ID', { maximumFractionDigits: 1 })}%`;
