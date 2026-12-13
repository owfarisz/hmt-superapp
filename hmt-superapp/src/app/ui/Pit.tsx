import { BENCH_COLORS, RADII, bench, haulRoad } from '@/lib/pit';

const ROAD = haulRoad(RADII.map((r, i) => (i === 0 ? 640 : i < 6 ? r - 22 : r - 18)));

/** Ilustrasi utama: tambang terbuka tampak atas, memakai kedua palet. */
export function Pit({ className = '', trucks = true }: { className?: string; trucks?: boolean }) {
  return (
    <svg viewBox="-20 20 840 760" className={className} aria-hidden="true" preserveAspectRatio="xMidYMid slice">
      {RADII.map((r, i) => (
        <g key={r}>
          <path d={bench(r)} fill={BENCH_COLORS[i]} />
          <path d={bench(r - 9)} fill="none" stroke="#20150F" strokeOpacity={0.07 + i * 0.012} strokeWidth="1.5" strokeDasharray="1.5 7" strokeLinecap="round" />
        </g>
      ))}
      <path d={ROAD} fill="none" stroke="#20150F" strokeOpacity=".16" strokeWidth="23" strokeLinecap="round" transform="translate(0 3)" />
      <path d={ROAD} fill="none" stroke="#E9E1B9" strokeWidth="19" strokeLinecap="round" />
      <path d={ROAD} fill="none" stroke="#AB3434" strokeOpacity=".35" strokeWidth="1.4" strokeDasharray="7 9" />
      <path d={bench(30)} fill="#0E367C" transform="translate(6 10)" />
      <path d="M392 402q8-5 16 0t16 0M398 415q6-4 12 0t12 0" fill="none" stroke="#E7ECF5" strokeOpacity=".55" strokeWidth="2" strokeLinecap="round" />
      {trucks && [0, 1, 2, 3].map((k) => (
        <g key={k} className="truck" style={{ offsetPath: `path('${ROAD}')`, offsetDistance: `${8 + k * 24}%`, animationDelay: `${-k * 11.5 - 3}s` }}>
          <rect x="-13" y="-8" width="26" height="16" rx="3" fill="#20150F" opacity=".22" transform="translate(0 2.5)" />
          <rect x="-13" y="-8" width="18" height="16" rx="2.5" fill={k % 2 ? '#F0781C' : '#F7BC53'} />
          <rect x="-10" y="-5" width="12" height="10" rx="1.5" fill="#6B2A14" />
          <rect x="6" y="-6.5" width="7" height="13" rx="2" fill={k % 2 ? '#F7BC53' : '#F0781C'} />
        </g>
      ))}
    </svg>
  );
}

/** Tanda sementara sampai HMT mengirim logo resmi. */
export function Mark({ className = 'size-8', light = false }: { className?: string; light?: boolean }) {
  const c = light ? ['#FFFFFF', '#FC9272', '#99000D'] : ['#99000D', '#EF3B2C', '#FEE5D9'];
  return (
    <svg viewBox="0 0 32 32" className={className} aria-hidden="true">
      <path d="M6 3h20l3.5 6.5-2 16L20 30H9.5L3 23 2.5 9z" fill={c[0]} />
      <path d="M10 8h12.5l2 4.5-1.5 9.5-5 3.5h-6L7.8 20l-.5-7.5z" fill={c[1]} />
      <path d="M13.5 12.5h6l1.2 2.5-1 4.5-3 1.8h-3L11.5 18l.2-3z" fill={c[2]} />
    </svg>
  );
}

/** Penampang jenjang tambang: tiap jenjang adalah bagian menuju ambang. */
export function BenchGauge({ value, threshold, className = '' }: { value: number; threshold: number; className?: string }) {
  const n = 7, filled = Math.min(1, value / threshold) * n;
  return (
    <svg viewBox="0 0 280 92" className={className} role="img" aria-label={`${value} dari ambang ${threshold}`}>
      {Array.from({ length: n }, (_, i) => {
        const x = i * 17, y = i * 12 + 4, w = 280 - x * 2, f = Math.max(0, Math.min(1, filled - i));
        return <g key={i}><rect x={x} y={y} width={w} height="10" rx="2" fill="#EAE1DD" /><rect x={x} y={y} width={w * f} height="10" rx="2" fill={BENCH_COLORS[Math.min(6, i + 1)]} style={{ transition: 'width .6s var(--ease-out-quart)' }} /></g>;
      })}
    </svg>
  );
}
