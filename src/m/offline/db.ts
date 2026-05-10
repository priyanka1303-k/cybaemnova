import { openDB, DBSchema, IDBPDatabase } from 'idb';

export interface PendingMutation {
  id: string;
  table: string;
  op: 'insert' | 'update';
  payload: any;
  match?: Record<string, any>;
  created_at: number;
  attempts: number;
  last_error?: string;
}

interface MobileDB extends DBSchema {
  tickets: { key: string; value: any; indexes: { 'by-updated': string } };
  visits: { key: string; value: any };
  kb_articles: { key: string; value: any };
  mutations: { key: string; value: PendingMutation };
  meta: { key: string; value: any };
}

let dbPromise: Promise<IDBPDatabase<MobileDB>> | null = null;

export const getDB = () => {
  if (!dbPromise) {
    dbPromise = openDB<MobileDB>('technician-mobile', 1, {
      upgrade(db) {
        const t = db.createObjectStore('tickets', { keyPath: 'id' });
        t.createIndex('by-updated', 'updated_at');
        db.createObjectStore('visits', { keyPath: 'id' });
        db.createObjectStore('kb_articles', { keyPath: 'id' });
        db.createObjectStore('mutations', { keyPath: 'id' });
        db.createObjectStore('meta');
      },
    });
  }
  return dbPromise;
};

export const cacheRows = async (store: 'tickets' | 'visits' | 'kb_articles', rows: any[]) => {
  if (!rows?.length) return;
  const db = await getDB();
  const tx = db.transaction(store, 'readwrite');
  await Promise.all(rows.map((r) => tx.store.put(r)));
  await tx.done;
};

export const getCached = async <T = any>(store: 'tickets' | 'visits' | 'kb_articles'): Promise<T[]> => {
  const db = await getDB();
  return (await db.getAll(store)) as T[];
};

export const queueMutation = async (m: Omit<PendingMutation, 'id' | 'created_at' | 'attempts'>) => {
  const db = await getDB();
  const id = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
  await db.put('mutations', { ...m, id, created_at: Date.now(), attempts: 0 });
  return id;
};

export const listPending = async () => {
  const db = await getDB();
  return db.getAll('mutations');
};

export const clearMutation = async (id: string) => {
  const db = await getDB();
  await db.delete('mutations', id);
};

export const updateMutation = async (m: PendingMutation) => {
  const db = await getDB();
  await db.put('mutations', m);
};
