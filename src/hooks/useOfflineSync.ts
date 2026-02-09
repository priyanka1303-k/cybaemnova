// Hook to monitor offline queue status and provide sync controls

import { useState, useEffect, useCallback } from 'react';
import { dal, OfflineAction } from '@/lib/dal';

export const useOfflineSync = () => {
  const [queue, setQueue] = useState<OfflineAction[]>([]);
  const [isOnline, setIsOnline] = useState(navigator.onLine);

  useEffect(() => {
    const unsubscribe = dal.onOfflineQueueChange(setQueue);

    const handleOnline = () => setIsOnline(true);
    const handleOffline = () => setIsOnline(false);
    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    // Initialize
    setQueue(dal.getOfflineQueue());

    return () => {
      unsubscribe();
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  const syncNow = useCallback(() => dal.syncOffline(), []);
  const pendingCount = dal.getOfflinePendingCount();

  return { queue, isOnline, pendingCount, syncNow };
};
