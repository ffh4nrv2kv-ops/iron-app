import { useSyncExternalStore } from 'react';
import type { AppState, SyncItem } from './types';
import { createDemoState } from './seed';
import { uid } from './utils';

const KEY = 'iron:state:v1';
let state: AppState = load();
const listeners = new Set<() => void>();
let saveTimer: number | undefined;

function load(): AppState {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as AppState;
      if (parsed && parsed.version === 1) return migrateSocial({ ...createDemoDefaults(), ...parsed } as AppState);
    }
  } catch { /* ignore */ }
  return createDemoState();
}
// Äldre sparade inlägg saknar bild, bildtext och synlighet. Fyll på från demon per titel, och gör Johan privat.
function migrateFeed(s: AppState): AppState {
  if (!Array.isArray(s.feed)) return s;
  const demo = createDemoState();
  const byTitle = new Map(demo.feed.map((p) => [p.title, p]));
  const feed = s.feed.map((p) => {
    if (p.visibility) return p;
    const d = byTitle.get(p.title);
    return d && d.userId === p.userId ? { ...p, visibility: d.visibility || 'public', caption: p.caption ?? d.caption, image: p.image ?? d.image } : { ...p, visibility: 'public' as const };
  });
  const friends = s.friends.map((f) => (f.id === 'johan' && f.isPrivate === undefined ? { ...f, isPrivate: true } : f));
  return { ...s, feed, friends };
}

// Äldre sparad data saknar followsYou. Fyll i demovärden så att ömsesidiga vänner fungerar direkt.
function migrateSocial(s: AppState): AppState {
  s = migrateFeed(s);
  if (!Array.isArray(s.friends) || s.friends.every((f) => typeof f.followsYou === 'boolean')) return s;
  const demo = new Map(createDemoState().friends.map((f) => [f.id, f]));
  return {
    ...s,
    friends: s.friends.map((f) => {
      if (typeof f.followsYou === 'boolean') return f;
      const d = demo.get(f.id);
      // Amira följer dig i demon: gör henne till "Följer dig" om du inte redan ändrat något särskilt.
      if (f.id === 'amira' && d) return { ...f, following: false, followsYou: true };
      return { ...f, followsYou: d?.followsYou ?? false };
    }),
  };
}

function createDemoDefaults(): Partial<AppState> { return { exerciseRest: {}, challengesJoined: [], syncQueue: [] }; }

function persist() {
  clearTimeout(saveTimer);
  saveTimer = window.setTimeout(() => {
    try { localStorage.setItem(KEY, JSON.stringify(state)); }
    catch {
      // kvoten full – släpp de äldsta foto-bilderna för att rädda datan
      try { state = { ...state, photos: state.photos.slice(-6) }; localStorage.setItem(KEY, JSON.stringify(state)); } catch { /* ignore */ }
    }
  }, 150);
}

export function getState() { return state; }
export function setState(next: AppState | ((s: AppState) => AppState)) {
  state = typeof next === 'function' ? (next as (s: AppState) => AppState)(state) : next;
  persist();
  listeners.forEach((l) => l());
}
export function update(patch: Partial<AppState>) { setState((s) => ({ ...s, ...patch })); }
function subscribe(l: () => void) { listeners.add(l); return () => listeners.delete(l); }
export function useApp(): AppState { return useSyncExternalStore(subscribe, () => state); }

export function enqueue(table: string, op: SyncItem['op'], payload: unknown) {
  setState((s) => ({ ...s, syncQueue: [...s.syncQueue, { id: uid(), table, op, payload, ts: Date.now() }].slice(-500) }));
}

export function resetToDemo() { setState(createDemoState()); }
export function flushNow() { try { localStorage.setItem(KEY, JSON.stringify(state)); } catch { /* ignore */ } }
window.addEventListener('pagehide', flushNow);
