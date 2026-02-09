// In-memory cache with TTL support

import { CacheEntry, CacheOptions } from './types';

const DEFAULT_STALE_TIME = 30_000; // 30 seconds
const MAX_CACHE_SIZE = 500;

class DataCache {
  private cache = new Map<string, CacheEntry>();
  private accessOrder: string[] = [];

  buildKey(table: string, params?: any): string {
    const suffix = params ? JSON.stringify(params, Object.keys(params).sort()) : '';
    return `${table}:${suffix}`;
  }

  get<T>(key: string): T | null {
    const entry = this.cache.get(key);
    if (!entry) return null;

    const isStale = Date.now() - entry.timestamp > entry.staleTime;
    if (isStale) {
      this.cache.delete(key);
      return null;
    }

    // Move to end of access order (LRU)
    this.accessOrder = this.accessOrder.filter(k => k !== key);
    this.accessOrder.push(key);

    return entry.data as T;
  }

  set<T>(key: string, data: T, options?: CacheOptions): void {
    if (options?.enabled === false) return;

    // Evict oldest if at capacity
    while (this.cache.size >= MAX_CACHE_SIZE && this.accessOrder.length > 0) {
      const oldest = this.accessOrder.shift()!;
      this.cache.delete(oldest);
    }

    this.cache.set(key, {
      data,
      timestamp: Date.now(),
      staleTime: options?.staleTime ?? DEFAULT_STALE_TIME,
      key,
    });

    this.accessOrder.push(key);
  }

  invalidate(pattern: string): void {
    const keysToDelete: string[] = [];
    for (const key of this.cache.keys()) {
      if (key.startsWith(pattern)) {
        keysToDelete.push(key);
      }
    }
    keysToDelete.forEach(k => {
      this.cache.delete(k);
      this.accessOrder = this.accessOrder.filter(ak => ak !== k);
    });
  }

  invalidateAll(): void {
    this.cache.clear();
    this.accessOrder = [];
  }

  getStats() {
    return {
      size: this.cache.size,
      keys: Array.from(this.cache.keys()),
    };
  }
}

// Singleton
export const dataCache = new DataCache();
