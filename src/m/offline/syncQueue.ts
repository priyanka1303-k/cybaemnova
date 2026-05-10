import { supabase } from '@/integrations/supabase/client';
import { listPending, clearMutation, updateMutation } from './db';

let isSyncing = false;
let listeners: Array<(pending: number) => void> = [];

export const onSyncChange = (fn: (pending: number) => void) => {
  listeners.push(fn);
  return () => { listeners = listeners.filter((l) => l !== fn); };
};

const notify = async () => {
  const p = await listPending();
  listeners.forEach((l) => l(p.length));
};

export const flushQueue = async () => {
  if (isSyncing || !navigator.onLine) return;
  isSyncing = true;
  try {
    const pending = await listPending();
    for (const m of pending) {
      try {
        let result;
        if (m.op === 'insert') {
          result = await (supabase.from(m.table as any).insert(m.payload) as any);
        } else {
          let q: any = supabase.from(m.table as any).update(m.payload);
          for (const [k, v] of Object.entries(m.match || {})) q = q.eq(k, v);
          result = await q;
        }
        if (result.error) throw result.error;
        await clearMutation(m.id);
      } catch (e: any) {
        m.attempts += 1;
        m.last_error = e?.message || String(e);
        if (m.attempts >= 5) await clearMutation(m.id);
        else await updateMutation(m);
      }
    }
  } finally {
    isSyncing = false;
    await notify();
  }
};

export const startSyncEngine = () => {
  window.addEventListener('online', () => { void flushQueue(); });
  window.addEventListener('focus', () => { void flushQueue(); });
  setInterval(() => { void flushQueue(); }, 30000);
  void flushQueue();
};
