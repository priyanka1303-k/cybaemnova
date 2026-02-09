// Data Access Layer - Types & Interfaces

export interface QueryOptions {
  filters?: Record<string, any>;
  orderBy?: { column: string; ascending?: boolean };
  limit?: number;
  offset?: number;
  select?: string;
  eq?: Record<string, any>;
  neq?: Record<string, any>;
  in?: Record<string, any[]>;
  contains?: Record<string, any>;
  search?: { column: string; query: string };
}

export interface MutationResult<T = any> {
  data: T | null;
  error: Error | null;
}

export interface DALAdapter {
  get<T = any>(table: string, options?: QueryOptions): Promise<MutationResult<T[]>>;
  getById<T = any>(table: string, id: string, select?: string): Promise<MutationResult<T>>;
  create<T = any>(table: string, record: Partial<T>, select?: string): Promise<MutationResult<T>>;
  update<T = any>(table: string, id: string, updates: Partial<T>, select?: string): Promise<MutationResult<T>>;
  remove(table: string, id: string): Promise<MutationResult<void>>;
  rpc<T = any>(fnName: string, params?: Record<string, any>): Promise<MutationResult<T>>;
  
  // Auth operations
  auth: {
    getUser(): Promise<any>;
    getSession(): Promise<any>;
    signIn(email: string, password: string): Promise<any>;
    signUp(email: string, password: string, metadata?: any): Promise<any>;
    signOut(): Promise<any>;
    onAuthStateChange(callback: (event: string, session: any) => void): any;
    resetPassword(email: string): Promise<any>;
    updatePassword(password: string): Promise<any>;
  };

  // Storage operations
  storage: {
    upload(bucket: string, path: string, file: File): Promise<MutationResult<{ path: string }>>;
    getPublicUrl(bucket: string, path: string): string;
    remove(bucket: string, paths: string[]): Promise<MutationResult<void>>;
  };

  // Realtime
  channel(name: string): any;

  // Raw access (escape hatch)
  raw(): any;
}

export interface CacheEntry<T = any> {
  data: T;
  timestamp: number;
  staleTime: number;
  key: string;
}

export interface CacheOptions {
  staleTime?: number; // ms before data is considered stale (default 30s)
  enabled?: boolean;
}

export interface OfflineAction {
  id: string;
  table: string;
  operation: 'create' | 'update' | 'delete';
  payload: any;
  timestamp: number;
  retries: number;
  status: 'pending' | 'syncing' | 'failed';
}

export type StorageMode = 'supabase' | 'json';
