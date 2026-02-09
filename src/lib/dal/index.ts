// Data Access Layer - Main Entry Point
// All modules should use `dal` instead of importing supabase directly.

import { DALAdapter, QueryOptions, MutationResult, CacheOptions, OfflineAction } from './types';
import { supabaseAdapter } from './supabaseAdapter';
import { dataCache } from './cache';
import { offlineQueue } from './offlineQueue';

class DataAccessLayer {
  private adapter: DALAdapter;

  constructor(adapter: DALAdapter) {
    this.adapter = adapter;

    // Set up offline sync handler
    offlineQueue.setSyncHandler(async (action: OfflineAction) => {
      try {
        let result: MutationResult;
        switch (action.operation) {
          case 'create':
            result = await this.adapter.create(action.table, action.payload);
            break;
          case 'update':
            result = await this.adapter.update(action.table, action.payload.id, action.payload.updates);
            break;
          case 'delete':
            result = await this.adapter.remove(action.table, action.payload.id);
            break;
          default:
            return false;
        }
        if (result.error) return false;
        dataCache.invalidate(action.table);
        return true;
      } catch {
        return false;
      }
    });
  }

  // --- READ operations (with caching) ---

  async get<T = any>(table: string, options?: QueryOptions, cache?: CacheOptions): Promise<MutationResult<T[]>> {
    const cacheKey = dataCache.buildKey(table, options);
    const cached = dataCache.get<T[]>(cacheKey);
    if (cached) return { data: cached, error: null };

    const result = await this.adapter.get<T>(table, options);
    if (result.data) {
      dataCache.set(cacheKey, result.data, cache);
    }
    return result;
  }

  async getById<T = any>(table: string, id: string, select?: string, cache?: CacheOptions): Promise<MutationResult<T>> {
    const cacheKey = dataCache.buildKey(table, { id, select });
    const cached = dataCache.get<T>(cacheKey);
    if (cached) return { data: cached, error: null };

    const result = await this.adapter.getById<T>(table, id, select);
    if (result.data) {
      dataCache.set(cacheKey, result.data, cache);
    }
    return result;
  }

  // --- WRITE operations (with offline support) ---

  async create<T = any>(table: string, record: Partial<T>, select?: string): Promise<MutationResult<T>> {
    if (!offlineQueue.isOnline()) {
      offlineQueue.enqueue({ table, operation: 'create', payload: record });
      return { data: record as T, error: null }; // optimistic
    }

    const result = await this.adapter.create<T>(table, record, select);
    if (!result.error) {
      dataCache.invalidate(table);
    }
    return result;
  }

  async update<T = any>(table: string, id: string, updates: Partial<T>, select?: string): Promise<MutationResult<T>> {
    if (!offlineQueue.isOnline()) {
      offlineQueue.enqueue({ table, operation: 'update', payload: { id, updates } });
      return { data: { id, ...updates } as T, error: null };
    }

    const result = await this.adapter.update<T>(table, id, updates, select);
    if (!result.error) {
      dataCache.invalidate(table);
    }
    return result;
  }

  async remove(table: string, id: string): Promise<MutationResult<void>> {
    if (!offlineQueue.isOnline()) {
      offlineQueue.enqueue({ table, operation: 'delete', payload: { id } });
      return { data: null, error: null };
    }

    const result = await this.adapter.remove(table, id);
    if (!result.error) {
      dataCache.invalidate(table);
    }
    return result;
  }

  // --- Passthrough ---

  async rpc<T = any>(fnName: string, params?: Record<string, any>): Promise<MutationResult<T>> {
    return this.adapter.rpc<T>(fnName, params);
  }

  get auth() {
    return this.adapter.auth;
  }

  get storage() {
    return this.adapter.storage;
  }

  channel(name: string) {
    return this.adapter.channel(name);
  }

  /** Escape hatch - returns the raw underlying client */
  raw() {
    return this.adapter.raw();
  }

  // --- Cache management ---

  invalidateCache(table: string) {
    dataCache.invalidate(table);
  }

  invalidateAllCache() {
    dataCache.invalidateAll();
  }

  getCacheStats() {
    return dataCache.getStats();
  }

  // --- Offline queue ---

  getOfflineQueue() {
    return offlineQueue.getQueue();
  }

  getOfflinePendingCount() {
    return offlineQueue.getPendingCount();
  }

  syncOffline() {
    return offlineQueue.sync();
  }

  onOfflineQueueChange(listener: (queue: OfflineAction[]) => void) {
    return offlineQueue.subscribe(listener);
  }
}

// Singleton DAL instance
export const dal = new DataAccessLayer(supabaseAdapter);

// Re-export types
export type { QueryOptions, MutationResult, CacheOptions, DALAdapter, OfflineAction } from './types';
