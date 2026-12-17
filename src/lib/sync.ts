import { supabase } from './supabase';
import { getState, setState } from './store';

let running = false;

/** Skickar offline-kön till Supabase när användaren är inloggad och online. */
export async function flushQueue(): Promise<{ ok: boolean; sent: number; reason?: string }> {
  const s = getState();
  if (!navigator.onLine) return { ok: false, sent: 0, reason: 'offline' };
  if (!supabase || s.auth.mode !== 'supabase') {
    setState((x) => ({ ...x, lastSync: Date.now() }));
    return { ok: true, sent: 0, reason: 'local' };
  }
  if (running) return { ok: false, sent: 0, reason: 'busy' };
  running = true;
  let sent = 0;
  try {
    const { data } = await supabase.auth.getUser();
    const userId = data.user?.id;
    if (!userId) return { ok: false, sent: 0, reason: 'auth' };
    for (const item of getState().syncQueue) {
      const row = { ...(item.payload as Record<string, unknown>), user_id: userId };
      const res = item.op === 'delete'
        ? await supabase.from(item.table).delete().eq('id', (row as unknown as { id: string }).id)
        : await supabase.from(item.table).upsert(row);
      if (res.error) break;
      sent++;
      setState((x) => ({ ...x, syncQueue: x.syncQueue.filter((q) => q.id !== item.id) }));
    }
    setState((x) => ({ ...x, lastSync: Date.now() }));
    return { ok: true, sent };
  } finally { running = false; }
}

export function startSyncLoop() {
  window.addEventListener('online', () => { flushQueue(); });
  setInterval(() => { if (getState().syncQueue.length) flushQueue(); }, 60000);
  if (supabase) {
    supabase.auth.onAuthStateChange((_e, session) => {
      if (session?.user) {
        setState((x) => ({ ...x, auth: { mode: 'supabase', email: session.user.email, userId: session.user.id }, profile: { ...x.profile, email: session.user.email || x.profile.email } }));
        flushQueue();
      }
    });
  }
}
