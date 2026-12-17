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
      if (parsed && parsed.version === 1) return { ...createDemoDefaults(), ...parsed };
    }
  } catch { /* ignore */ }
  return createDemoState();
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
