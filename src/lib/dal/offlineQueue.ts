// Offline mutation queue - queues writes when offline, syncs when back online

import { OfflineAction } from './types';

const STORAGE_KEY = 'dal_offline_queue';
const MAX_RETRIES = 3;

class OfflineQueue {
  private queue: OfflineAction[] = [];
  private isSyncing = false;
  private syncFn: ((action: OfflineAction) => Promise<boolean>) | null = null;
  private listeners: Array<(queue: OfflineAction[]) => void> = [];

  constructor() {
    this.loadFromStorage();
    
    if (typeof window !== 'undefined') {
      window.addEventListener('online', () => this.sync());
    }
  }

  setSyncHandler(fn: (action: OfflineAction) => Promise<boolean>) {
    this.syncFn = fn;
  }

  isOnline(): boolean {
    return typeof navigator !== 'undefined' ? navigator.onLine : true;
  }

  enqueue(action: Omit<OfflineAction, 'id' | 'timestamp' | 'retries' | 'status'>) {
    const entry: OfflineAction = {
      ...action,
      id: crypto.randomUUID(),
      timestamp: Date.now(),
      retries: 0,
      status: 'pending',
    };

    this.queue.push(entry);
    this.saveToStorage();
    this.notifyListeners();

    // Try immediate sync if online
    if (this.isOnline()) {
      this.sync();
    }
  }

  async sync() {
    if (this.isSyncing || !this.syncFn || !this.isOnline()) return;
    this.isSyncing = true;

    const pending = this.queue.filter(a => a.status === 'pending' || a.status === 'failed');

    for (const action of pending) {
      action.status = 'syncing';
      this.notifyListeners();

      try {
        const success = await this.syncFn(action);
        if (success) {
          this.queue = this.queue.filter(a => a.id !== action.id);
        } else {
          action.retries++;
          action.status = action.retries >= MAX_RETRIES ? 'failed' : 'pending';
        }
      } catch {
        action.retries++;
        action.status = action.retries >= MAX_RETRIES ? 'failed' : 'pending';
      }
    }

    this.saveToStorage();
    this.notifyListeners();
    this.isSyncing = false;
  }

  getQueue(): OfflineAction[] {
    return [...this.queue];
  }

  getPendingCount(): number {
    return this.queue.filter(a => a.status !== 'failed').length;
  }

  clearFailed() {
    this.queue = this.queue.filter(a => a.status !== 'failed');
    this.saveToStorage();
    this.notifyListeners();
  }

  subscribe(listener: (queue: OfflineAction[]) => void) {
    this.listeners.push(listener);
    return () => {
      this.listeners = this.listeners.filter(l => l !== listener);
    };
  }

  private notifyListeners() {
    this.listeners.forEach(l => l(this.getQueue()));
  }

  private loadFromStorage() {
    try {
      const stored = localStorage.getItem(STORAGE_KEY);
      if (stored) {
        this.queue = JSON.parse(stored);
      }
    } catch {
      this.queue = [];
    }
  }

  private saveToStorage() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(this.queue));
    } catch {
      // Storage full - drop oldest
      this.queue = this.queue.slice(-50);
      localStorage.setItem(STORAGE_KEY, JSON.stringify(this.queue));
    }
  }
}

export const offlineQueue = new OfflineQueue();
