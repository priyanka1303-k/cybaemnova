import { useEffect, useState } from 'react';
import { onSyncChange, flushQueue } from '@/m/offline/syncQueue';
import { listPending } from '@/m/offline/db';

export const useOnlineStatus = () => {
  const [online, setOnline] = useState<boolean>(navigator.onLine);
  const [pending, setPending] = useState<number>(0);

  useEffect(() => {
    const on = () => { setOnline(true); void flushQueue(); };
    const off = () => setOnline(false);
    window.addEventListener('online', on);
    window.addEventListener('offline', off);
    listPending().then((p) => setPending(p.length));
    const unsub = onSyncChange(setPending);
    return () => { window.removeEventListener('online', on); window.removeEventListener('offline', off); unsub(); };
  }, []);

  return { online, pending };
};
