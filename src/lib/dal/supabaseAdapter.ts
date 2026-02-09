// Supabase implementation of the DAL adapter

import { supabase } from '@/integrations/supabase/client';
import { DALAdapter, QueryOptions, MutationResult } from './types';

function applyOptions(query: any, options?: QueryOptions) {
  if (!options) return query;

  if (options.eq) {
    for (const [col, val] of Object.entries(options.eq)) {
      query = query.eq(col, val);
    }
  }

  if (options.neq) {
    for (const [col, val] of Object.entries(options.neq)) {
      query = query.neq(col, val);
    }
  }

  if (options.in) {
    for (const [col, vals] of Object.entries(options.in)) {
      query = query.in(col, vals);
    }
  }

  if (options.contains) {
    for (const [col, val] of Object.entries(options.contains)) {
      query = query.contains(col, val);
    }
  }

  if (options.search) {
    query = query.ilike(options.search.column, `%${options.search.query}%`);
  }

  if (options.orderBy) {
    query = query.order(options.orderBy.column, { ascending: options.orderBy.ascending ?? true });
  }

  if (options.limit) {
    query = query.limit(options.limit);
  }

  if (options.offset) {
    query = query.range(options.offset, options.offset + (options.limit ?? 50) - 1);
  }

  return query;
}

export const supabaseAdapter: DALAdapter = {
  async get<T>(table: string, options?: QueryOptions): Promise<MutationResult<T[]>> {
    try {
      let query = (supabase as any).from(table).select(options?.select ?? '*');
      query = applyOptions(query, options);
      const { data, error } = await query;
      if (error) return { data: null, error: new Error(error.message) };
      return { data: data as T[], error: null };
    } catch (e: any) {
      return { data: null, error: e };
    }
  },

  async getById<T>(table: string, id: string, select?: string): Promise<MutationResult<T>> {
    try {
      const { data, error } = await (supabase as any).from(table)
        .select(select ?? '*')
        .eq('id', id)
        .single();
      if (error) return { data: null, error: new Error(error.message) };
      return { data: data as T, error: null };
    } catch (e: any) {
      return { data: null, error: e };
    }
  },

  async create<T>(table: string, record: Partial<T>, select?: string): Promise<MutationResult<T>> {
    try {
      const { data, error } = await (supabase as any).from(table)
        .insert(record)
        .select(select ?? '*')
        .single();
      if (error) return { data: null, error: new Error(error.message) };
      return { data: data as T, error: null };
    } catch (e: any) {
      return { data: null, error: e };
    }
  },

  async update<T>(table: string, id: string, updates: Partial<T>, select?: string): Promise<MutationResult<T>> {
    try {
      const { data, error } = await (supabase as any).from(table)
        .update(updates)
        .eq('id', id)
        .select(select ?? '*')
        .single();
      if (error) return { data: null, error: new Error(error.message) };
      return { data: data as T, error: null };
    } catch (e: any) {
      return { data: null, error: e };
    }
  },

  async remove(table: string, id: string): Promise<MutationResult<void>> {
    try {
      const { error } = await (supabase as any).from(table).delete().eq('id', id);
      if (error) return { data: null, error: new Error(error.message) };
      return { data: null, error: null };
    } catch (e: any) {
      return { data: null, error: e };
    }
  },

  async rpc<T>(fnName: string, params?: Record<string, any>): Promise<MutationResult<T>> {
    try {
      const { data, error } = await supabase.rpc(fnName as any, params as any);
      if (error) return { data: null, error: new Error(error.message) };
      return { data: data as T, error: null };
    } catch (e: any) {
      return { data: null, error: e };
    }
  },

  auth: {
    getUser: () => supabase.auth.getUser(),
    getSession: () => supabase.auth.getSession(),
    signIn: (email, password) => supabase.auth.signInWithPassword({ email, password }),
    signUp: (email, password, metadata) =>
      supabase.auth.signUp({ email, password, options: { data: metadata } }),
    signOut: () => supabase.auth.signOut(),
    onAuthStateChange: (callback) => supabase.auth.onAuthStateChange(callback),
    resetPassword: (email) => supabase.auth.resetPasswordForEmail(email),
    updatePassword: (password) => supabase.auth.updateUser({ password }),
  },

  storage: {
    upload: async (bucket, path, file) => {
      const { data, error } = await supabase.storage.from(bucket).upload(path, file);
      if (error) return { data: null, error: new Error(error.message) };
      return { data: { path: data.path }, error: null };
    },
    getPublicUrl: (bucket, path) => {
      const { data } = supabase.storage.from(bucket).getPublicUrl(path);
      return data.publicUrl;
    },
    remove: async (bucket, paths) => {
      const { error } = await supabase.storage.from(bucket).remove(paths);
      if (error) return { data: null, error: new Error(error.message) };
      return { data: null, error: null };
    },
  },

  channel: (name: string) => supabase.channel(name),

  raw: () => supabase,
};
