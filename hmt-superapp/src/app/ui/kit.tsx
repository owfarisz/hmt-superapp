import * as RD from '@radix-ui/react-dialog';
import { ArrowLeft, ArrowUpRight, Check, CircleAlert, X, type LucideIcon } from 'lucide-react';
import { useEffect, useId, useRef, useState, type ButtonHTMLAttributes, type InputHTMLAttributes, type ReactNode, type SelectHTMLAttributes, type TextareaHTMLAttributes } from 'react';
import { Link, useSearchParams } from 'react-router';
import { UserError } from '@/lib/store';

export const cx = (...c: (string | false | null | undefined)[]) => c.filter(Boolean).join(' ');

// ── Pesan singkat ────────────────────────────────────────────────
type Toast = { id: number; text: string; bad?: boolean };
let push: (t: Omit<Toast, 'id'>) => void = () => {};
export const toast = (text: string) => push({ text });
/** Jalankan aksi, tampilkan pesan berhasil atau alasan gagalnya. */
export function run<T>(f: () => T, ok?: string): T | undefined {
  try { const r = f(); if (ok) push({ text: ok }); return r === undefined ? (true as T) : r; }
  catch (e) { if (!(e instanceof UserError)) console.error(e); push({ text: e instanceof UserError ? e.message : 'Ada yang gagal. Muat ulang halaman, lalu coba lagi.', bad: true }); return undefined; }
}
export function Toaster() {
  const [list, set] = useState<Toast[]>([]); const n = useRef(0);
  useEffect(() => { push = (t) => { const id = ++n.current; set((l) => [...l.slice(-2), { ...t, id }]); setTimeout(() => set((l) => l.filter((x) => x.id !== id)), t.bad ? 6000 : 3200); }; return () => { push = () => {}; }; }, []);
  return (
    <div aria-live="polite" className="pointer-events-none fixed inset-x-0 bottom-20 z-[80] flex flex-col items-center gap-2 px-4 lg:bottom-6">
      {list.map((t) => <div key={t.id} role={t.bad ? 'alert' : undefined} className={cx('pointer-events-auto flex max-w-md items-start gap-2.5 rounded-xl px-4 py-3 text-sm font-medium text-white shadow-pop animate-[rise_.25s_var(--ease-out-quart)]', t.bad ? 'bg-r600' : 'bg-ink')}>
        {t.bad ? <CircleAlert className="mt-0.5 size-4 shrink-0" /> : <Check className="mt-0.5 size-4 shrink-0" />}<span>{t.text}</span></div>)}
    </div>
  );
}

// ── Tombol ───────────────────────────────────────────────────────
const BTN = 'inline-flex shrink-0 items-center justify-center gap-2 rounded-control font-semibold transition-[background-color,border-color,color,transform] duration-150 active:translate-y-px disabled:opacity-45 disabled:active:translate-y-0 text-center leading-tight';
const VAR = { primary: 'bg-r500 text-white hover:bg-r600', secondary: 'bg-white border border-line hover:border-r200 hover:bg-r25', ghost: 'hover:bg-r25', navy: 'bg-navy text-white hover:bg-[#0a285d]', danger: 'bg-white border border-r200 text-r600 hover:bg-r50' } as const;
type Variant = keyof typeof VAR;
export const btn = (v: Variant = 'secondary', small = false, extra = '') => cx(BTN, VAR[v], small ? 'min-h-10 px-3 text-sm sm:min-h-9' : 'min-h-11 px-4 text-[15px]', extra);
export function Button({ variant = 'secondary', small, icon: Icon, className, children, ...p }: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: Variant; small?: boolean; icon?: LucideIcon }) {
  return <button type="button" className={btn(variant, small, className)} {...p}>{Icon && <Icon className="size-[18px] shrink-0" aria-hidden />}{children}</button>;
}
export function IconButton({ label, icon: Icon, className, ...p }: ButtonHTMLAttributes<HTMLButtonElement> & { label: string; icon: LucideIcon }) {
  return <button type="button" aria-label={label} title={label} className={cx('grid size-10 shrink-0 place-items-center rounded-control text-mute transition-colors hover:bg-r25 hover:text-ink', className)} {...p}><Icon className="size-[18px]" aria-hidden /></button>;
}
export const LinkButton = ({ to, variant = 'secondary', small, icon: Icon, className, children }: { to: string; variant?: Variant; small?: boolean; icon?: LucideIcon; className?: string; children: ReactNode }) =>
  <Link to={to} className={btn(variant, small, className)}>{Icon && <Icon className="size-[18px] shrink-0" aria-hidden />}{children}</Link>;
export const Ext = ({ href, children, className = 'link' }: { href: string; children: ReactNode; className?: string }) =>
  <a href={href} target="_blank" rel="noopener noreferrer" className={cx('inline-flex items-center gap-1', className)}>{children}<ArrowUpRight className="size-4 shrink-0" aria-label="buka di tab baru" /></a>;

// ── Susunan halaman ──────────────────────────────────────────────
export function Page({ title, sub, back, actions, children, wide }: { title: ReactNode; sub?: ReactNode; back?: { to: string; label: string }; actions?: ReactNode; children: ReactNode; wide?: boolean }) {
  useEffect(() => { if (typeof title === 'string') document.title = `${title} · HMT-ITB`; }, [title]);
  return (
    <div className={cx('mx-auto w-full px-4 pt-5 pb-28 sm:px-6 lg:px-10 lg:pt-9 lg:pb-16', wide ? 'max-w-[1320px]' : 'max-w-[1120px]')}>
      {back && <Link to={back.to} className="-ml-1 mb-2 inline-flex min-h-9 items-center gap-1.5 text-sm font-medium text-mute hover:text-ink"><ArrowLeft className="size-4" aria-hidden />{back.label}</Link>}
      <header className="mb-5 flex flex-wrap items-end justify-between gap-x-6 gap-y-3 lg:mb-7">
        <div className="min-w-0 max-w-[46rem]"><h1 className="display text-[26px] lg:text-[32px]">{title}</h1>{sub && <p className="mt-1.5 text-mute">{sub}</p>}</div>
        {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
      </header>
      {children}
    </div>
  );
}
export function Panel({ title, sub, action, children, className, flush }: { title?: ReactNode; sub?: ReactNode; action?: ReactNode; children?: ReactNode; className?: string; flush?: boolean }) {
  return (
    <section className={cx('rounded-panel border border-line bg-white', !flush && 'p-4 sm:p-5', className)}>
      {title && <div className={cx('flex items-start justify-between gap-3', flush ? 'px-4 pt-4 sm:px-5 sm:pt-5' : '', 'mb-3')}><div className="min-w-0"><h2 className="head text-[17px]">{title}</h2>{sub && <p className="mt-0.5 text-sm text-mute">{sub}</p>}</div>{action && <div className="shrink-0">{action}</div>}</div>}
      {children}
    </section>
  );
}
export const List = ({ children, className }: { children: ReactNode; className?: string }) => <ul className={cx('divide-y divide-line', className)}>{children}</ul>;
export function Empty({ children, action }: { children: ReactNode; action?: ReactNode }) { return <div className="rounded-xl border border-line bg-wash px-4 py-6 text-center text-sm text-mute"><p className="mx-auto max-w-sm">{children}</p>{action && <div className="mt-3">{action}</div>}</div>; }
export function Note({ children, tone = 'yellow', icon: Icon = CircleAlert }: { children: ReactNode; tone?: 'yellow' | 'navy' | 'red'; icon?: LucideIcon }) {
  return <div className={cx('flex gap-2.5 rounded-xl px-3.5 py-3 text-sm', { yellow: 'bg-yellow50', navy: 'bg-navy50 text-navy', red: 'bg-r50 text-r600' }[tone])}><Icon className="mt-0.5 size-4 shrink-0" aria-hidden /><div className="min-w-0">{children}</div></div>;
}

const TONE = { red: 'bg-r50 text-r600', navy: 'bg-navy50 text-navy', orange: 'bg-orange50 text-[#8A3B00]', yellow: 'bg-yellow50 text-[#6E4700]', sand: 'bg-sand50 text-[#5B5322]', solid: 'bg-navy text-white', gray: 'bg-wash text-mute' } as const;
export type Tone = keyof typeof TONE;
export const Chip = ({ tone = 'gray', icon: Icon, children }: { tone?: Tone; icon?: LucideIcon; children: ReactNode }) =>
  <span className={cx('inline-flex items-center gap-1 whitespace-nowrap rounded-md px-2 py-0.5 text-[13px] font-semibold', TONE[tone])}>{Icon && <Icon className="size-3.5" aria-hidden />}{children}</span>;

const AV = ['bg-r100 text-r600', 'bg-navy50 text-navy', 'bg-yellow text-ink', 'bg-orange50 text-[#8A3B00]', 'bg-sand text-ink'];
export function Avatar({ name, className = 'size-9 text-[13px]' }: { name: string; className?: string }) {
  const h = [...name].reduce((a, c) => a + c.charCodeAt(0), 0);
  return <span aria-hidden className={cx('grid shrink-0 place-items-center rounded-full font-bold', AV[h % AV.length], className)}>{name.split(' ').slice(0, 2).map((w) => w[0]).join('')}</span>;
}
export function Stat({ label, value, sub }: { label: string; value: ReactNode; sub?: ReactNode }) { return <div className="min-w-0"><p className="text-sm text-mute">{label}</p><p className="display num mt-1 text-[26px]">{value}</p>{sub && <p className="mt-1 text-sm text-mute">{sub}</p>}</div>; }
export function Bar({ value, max, color = 'bg-r500', label, mark }: { value: number; max: number; color?: string; label: string; mark?: number }) {
  const pct = (n: number) => `${max ? Math.min(100, (n / max) * 100) : 0}%`;
  return <div role="progressbar" aria-label={label} aria-valuenow={value} aria-valuemax={max} className="relative h-2.5 rounded-full bg-line"><div className={cx('h-full rounded-full transition-[width] duration-500', color)} style={{ width: pct(value) }} />{mark !== undefined && <span className="absolute -top-1 h-[18px] w-0.5 rounded bg-ink" style={{ left: pct(mark) }} />}</div>;
}

// ── Formulir ─────────────────────────────────────────────────────
const INPUT = 'min-h-11 rounded-control border border-[#CDBFB9] bg-white px-3 text-base placeholder:text-[#8C7D77] hover:border-mute focus:border-navy focus:outline-2 focus:outline-navy focus:outline-offset-0 disabled:bg-wash disabled:text-mute';
export function Field({ label, hint, children, className }: { label: string; hint?: ReactNode; children: (id: string) => ReactNode; className?: string }) { const id = useId(); return <div className={className}><label htmlFor={id} className="mb-1.5 block text-sm font-semibold">{label}</label>{children(id)}{hint && <p className="mt-1.5 text-sm text-mute">{hint}</p>}</div>; }
type F = { label: string; hint?: ReactNode; wrap?: string };
export const Input = ({ label, hint, wrap, className, ...p }: F & InputHTMLAttributes<HTMLInputElement>) => <Field label={label} hint={hint} className={wrap}>{(id) => <input id={id} className={cx(INPUT, 'w-full', className)} {...p} />}</Field>;
export const Textarea = ({ label, hint, wrap, className, ...p }: F & TextareaHTMLAttributes<HTMLTextAreaElement>) => <Field label={label} hint={hint} className={wrap}>{(id) => <textarea id={id} rows={4} className={cx(INPUT, 'w-full py-2.5 leading-relaxed', className)} {...p} />}</Field>;
export const Select = ({ label, hint, wrap, className, children, ...p }: F & SelectHTMLAttributes<HTMLSelectElement>) => <Field label={label} hint={hint} className={wrap}>{(id) => <select id={id} className={cx(INPUT, 'w-full', className)} {...p}>{children}</select>}</Field>;
export const BareInput = ({ label, className, ...p }: { label: string } & InputHTMLAttributes<HTMLInputElement>) => <input aria-label={label} className={cx(INPUT, 'w-full', className)} {...p} />;
export const BareSelect = ({ label, className, children, ...p }: { label: string } & SelectHTMLAttributes<HTMLSelectElement>) => <select aria-label={label} className={cx(INPUT, 'max-w-full', className)} {...p}>{children}</select>;
export function Check_({ label, hint, checked, onChange, disabled }: { label: ReactNode; hint?: ReactNode; checked: boolean; onChange: (v: boolean) => void; disabled?: boolean }) {
  return <label className={cx('flex min-h-11 cursor-pointer items-start gap-3 py-2', disabled && 'opacity-60')}><input type="checkbox" checked={checked} disabled={disabled} onChange={(e) => onChange(e.target.checked)} className="mt-0.5 size-5 shrink-0 accent-r500" /><span><span className="font-medium">{label}</span>{hint && <span className="block text-sm text-mute">{hint}</span>}</span></label>;
}
export function Switch({ label, hint, checked, onChange, disabled }: { label: string; hint?: ReactNode; checked: boolean; onChange: (v: boolean) => void; disabled?: boolean }) {
  const id = useId();
  return <div className="flex items-center justify-between gap-4 py-2.5"><div><label htmlFor={id} className="font-medium">{label}</label>{hint && <p className="text-sm text-mute">{hint}</p>}</div>
    <button id={id} type="button" role="switch" aria-checked={checked} disabled={disabled} onClick={() => onChange(!checked)} className={cx('relative h-7 w-12 shrink-0 rounded-full transition-colors disabled:opacity-50', checked ? 'bg-r500' : 'bg-[#B9AAA4]')}><span className={cx('absolute top-0.5 left-0.5 size-6 rounded-full bg-white shadow transition-transform', checked && 'translate-x-5')} /></button></div>;
}
export function Segment<T extends string>({ label, value, options, onChange }: { label: string; value: T; options: [T, string][]; onChange: (v: T) => void }) {
  return <div role="radiogroup" aria-label={label} className="flex flex-wrap gap-1 rounded-xl bg-line/60 p-1">{options.map(([k, t]) => <button key={k} type="button" role="radio" aria-checked={value === k} onClick={() => onChange(k)} className={cx('min-h-9 flex-1 whitespace-nowrap rounded-lg px-3 text-sm font-semibold transition-colors', value === k ? 'bg-white text-ink shadow-sm' : 'text-mute hover:text-ink')}>{t}</button>)}</div>;
}

// ── Tab yang tersimpan di URL ────────────────────────────────────
export function useTab<T extends string>(first: T, key = 'tab'): [T, (t: T) => void] { const [q, set] = useSearchParams(); return [(q.get(key) as T) ?? first, (t) => set((p) => { const n = new URLSearchParams(p); if (t === first) n.delete(key); else n.set(key, t); return n; }, { replace: true })]; }
export function Tabs<T extends string>({ value, onChange, items, label }: { value: T; onChange: (t: T) => void; items: [T, string, number?][]; label: string }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => { const box = ref.current, on = box?.querySelector<HTMLElement>('[aria-selected=true]'); if (box && on) box.scrollLeft = on.offsetLeft - (box.clientWidth - on.offsetWidth) / 2; }, [value]);
  return <div ref={ref} role="tablist" aria-label={label} className="scroll-x relative -mx-4 mb-5 flex gap-1 border-b border-line px-4 sm:mx-0 sm:px-0">{items.map(([k, t, n]) => <button key={k} type="button" role="tab" aria-selected={value === k} onClick={() => onChange(k)} className={cx('relative min-h-11 whitespace-nowrap px-3 text-[15px] font-semibold transition-colors', value === k ? 'text-r600 after:absolute after:inset-x-2 after:-bottom-px after:h-[3px] after:rounded-t after:bg-r500' : 'text-mute hover:text-ink')}>{t}{!!n && <span className="num ml-1.5 rounded-full bg-r50 px-1.5 py-0.5 text-xs text-r600">{n}</span>}</button>)}</div>;
}

// ── Dialog: lembar bawah di HP, kotak tengah di layar lebar ──────
export function Modal({ open, onClose, title, sub, children, footer, wide }: { open: boolean; onClose: () => void; title: string; sub?: ReactNode; children: ReactNode; footer?: ReactNode; wide?: boolean }) {
  return (
    <RD.Root open={open} onOpenChange={(o) => !o && onClose()}>
      <RD.Portal>
        <RD.Overlay className="fixed inset-0 z-50 bg-[#20150F]/50 animate-[fade_.18s]" />
        <RD.Content {...(sub ? {} : { 'aria-describedby': undefined })} className={cx('fixed inset-x-0 bottom-0 z-50 flex max-h-[92dvh] flex-col rounded-t-[20px] bg-white shadow-pop animate-[sheet_.24s_var(--ease-out-quart)] sm:inset-0 sm:m-auto sm:h-fit sm:max-h-[88dvh] sm:rounded-[20px]', wide ? 'sm:max-w-2xl' : 'sm:max-w-md')}>
          <div className="flex items-start justify-between gap-3 px-5 pt-5 pb-3"><div><RD.Title className="head text-xl">{title}</RD.Title>{sub && <RD.Description asChild><div className="mt-1 text-sm text-mute">{sub}</div></RD.Description>}</div><RD.Close asChild><button type="button" aria-label="Tutup" className="-mt-1 -mr-2 grid size-10 shrink-0 place-items-center rounded-control text-mute hover:bg-r25"><X className="size-5" /></button></RD.Close></div>
          <div className="min-h-0 flex-1 overflow-y-auto px-5 pb-5">{children}</div>
          {footer && <div className="flex flex-wrap justify-end gap-2 border-t border-line px-5 py-3.5 pb-[max(.875rem,env(safe-area-inset-bottom))]">{footer}</div>}
        </RD.Content>
      </RD.Portal>
    </RD.Root>
  );
}
/** Formulir di dalam dialog: Enter mengirim, dan hanya tertutup bila aksinya berhasil. */
export function FormModal({ open, onClose, title, sub, submit, onSubmit, children, wide, danger, extra }: { open: boolean; onClose: () => void; title: string; sub?: ReactNode; submit: string; onSubmit: () => unknown; children: ReactNode; wide?: boolean; danger?: boolean; extra?: ReactNode }) {
  const id = useId();
  return <Modal open={open} onClose={onClose} title={title} sub={sub} wide={wide} footer={<>{extra && <div className="mr-auto">{extra}</div>}<Button onClick={onClose}>Batal</Button><button type="submit" form={id} className={btn(danger ? 'danger' : 'primary')}>{submit}</button></>}><form id={id} noValidate onSubmit={(e) => { e.preventDefault(); if (onSubmit()) onClose(); }} className="space-y-4">{children}</form></Modal>;
}
export function Ask({ open, onClose, title, body, submit, onYes }: { open: boolean; onClose: () => void; title: string; body: ReactNode; submit: string; onYes: () => unknown }) { return <FormModal open={open} onClose={onClose} title={title} submit={submit} onSubmit={onYes} danger><div>{body}</div></FormModal>; }

/** Tabel di layar lebar, daftar bertumpuk di HP. Kolom pertama menjadi judul baris. */
export function Table<T>({ rows, columns, rowKey, empty, limit = 25 }: { rows: T[]; columns: { head: string; cell: (r: T) => ReactNode; right?: boolean; grow?: boolean }[]; rowKey: (r: T) => string; empty: string; limit?: number }) {
  const [n, set] = useState(limit); if (!rows.length) return <Empty>{empty}</Empty>;
  return <div>
    <table className="block w-full text-left md:table"><thead className="hidden md:table-header-group"><tr>{columns.map((c, i) => <th key={i} scope="col" className={cx('border-b border-line px-3 py-2 text-sm font-semibold text-mute first:pl-0 last:pr-0', c.right && 'text-right')}>{c.head}</th>)}</tr></thead>
      <tbody className="block divide-y divide-line md:table-row-group">{rows.slice(0, n).map((r) => <tr key={rowKey(r)} className="grid grid-cols-[1fr_auto] items-center gap-x-3 gap-y-1 py-3 md:table-row">{columns.map((c, i) => <td key={i} className={cx('min-w-0 md:table-cell md:px-3 md:py-2.5 md:align-middle md:first:pl-0 md:last:pr-0', i === 0 ? 'font-medium' : 'text-sm text-mute md:text-[15px] md:text-ink', i > 1 && i < columns.length - 2 && 'col-span-2', i === 2 && columns.length === 3 && 'col-span-2', (i === 1 || (i === columns.length - 1 && i > 2)) && 'justify-self-end text-right md:text-left', c.right && 'md:text-right')}>{i > 1 && i < columns.length - 1 && c.head && <span className="mr-1 md:hidden">{c.head}:</span>}{c.cell(r)}</td>)}</tr>)}</tbody></table>
    {rows.length > n && <div className="pt-3 text-center"><Button small onClick={() => set(n + 50)}>Tampilkan {Math.min(50, rows.length - n)} lagi dari {rows.length - n}</Button></div>}
  </div>;
}
