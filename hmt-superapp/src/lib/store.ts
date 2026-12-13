import { useSyncExternalStore } from 'react';
import { produce } from 'immer';
import type { Id, State } from './types';
import { seed, VERSION } from './seed';
import { dateKey } from './time';

/**
 * Pengganti server untuk prototipe: satu objek State di localStorage.
 * Dua jendela di peramban yang sama saling melihat perubahan lewat event `storage`.
 * Saat pindah ke FastAPI, izin dan hitungan ikut pindah ke server. Lihat HANDOFF.md bagian 16.
 */
const KEY = 'hmt-demo', SESSION = 'hmt-demo-akun';
let state: State | null = null, raw: string | null = null;
let user: Id | null | undefined;
const subs = new Set<() => void>();
const emit = () => subs.forEach((f) => f());

function load(): State {
  raw = localStorage.getItem(KEY);
  if (raw) try { const s = JSON.parse(raw) as State; if (s.version === VERSION) return s; } catch { /* data rusak: mulai ulang */ }
  const s = seed(); raw = JSON.stringify(s);
  try { localStorage.setItem(KEY, raw); } catch { /* mode privat: tetap jalan di memori */ }
  return s;
}
export function getState(): State { return (state ??= load()); }
export function currentUser(): Id | null { if (user === undefined) user = sessionStorage.getItem(SESSION); return user; }
export function setUser(id: Id | null) {
  user = id; if (id) sessionStorage.setItem(SESSION, id); else sessionStorage.removeItem(SESSION); emit();
}
export function resetDemo() { localStorage.removeItem(KEY); state = null; state = load(); emit(); }
export const isStale = () => getState().seededOn !== dateKey();

if (typeof window !== 'undefined') window.addEventListener('storage', (e) => {
  if (e.key !== KEY || !e.newValue) return;
  try { state = JSON.parse(e.newValue) as State; raw = e.newValue; emit(); } catch { /* abaikan tulisan yang belum utuh */ }
});

export class UserError extends Error {}

/** Jalankan aksi sebagai akun yang sedang masuk. Aksi memeriksa izinnya sendiri. */
export function dispatch<A extends unknown[], R>(action: (s: State, actor: Id, ...args: A) => R, ...args: A): R {
  const actor = currentUser(); if (!actor) throw new UserError('Masuk dulu untuk melakukan ini.');
  const latest = localStorage.getItem(KEY);
  if (latest && latest !== raw) { state = JSON.parse(latest) as State; raw = latest; }
  let result!: R;
  const next = produce(getState(), (draft) => { result = action(draft as State, actor, ...args); });
  const text = JSON.stringify(next);
  try { localStorage.setItem(KEY, text); } catch { throw new UserError('Penyimpanan browser penuh. Reset data demo, lalu coba lagi.'); }
  state = next; raw = text; emit();
  return result;
}

const subscribe = (f: () => void) => { subs.add(f); return () => { subs.delete(f); }; };
export const useStore = () => useSyncExternalStore(subscribe, getState, getState);
export const useUser = () => useSyncExternalStore(subscribe, currentUser, () => null);
