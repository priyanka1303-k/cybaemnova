import React, { createContext, useContext, useState, useEffect, useCallback, ReactNode } from 'react';
import { useParams } from 'react-router-dom';
import { supabase } from '@/integrations/supabase/client';

interface PortalUser { id: string; email: string; full_name: string; role: string; client_id?: string | null; }
interface PortalTenant { id: string; name: string; slug: string; logo_url?: string | null; theme?: any; }
interface PortalClient { id: string; business_name: string; email?: string; mobile?: string; }

interface PortalCtx {
  slug: string | null;
  tenant: PortalTenant | null;
  user: PortalUser | null;
  client: PortalClient | null;
  token: string | null;
  loading: boolean;
  invoke: (action: string, payload?: any) => Promise<any>;
  login: (email: string, password: string) => Promise<{ ok: boolean; error?: string }>;
  register: (data: { email: string; password: string; full_name: string; phone?: string }) => Promise<{ ok: boolean; error?: string }>;
  logout: () => Promise<void>;
  refresh: () => Promise<void>;
}

const Ctx = createContext<PortalCtx | undefined>(undefined);
export const usePortal = () => {
  const c = useContext(Ctx);
  if (!c) throw new Error('usePortal must be used within PortalProvider');
  return c;
};

export const PortalProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const { slug } = useParams<{ slug: string }>();
  const [tenant, setTenant] = useState<PortalTenant | null>(null);
  const [user, setUser] = useState<PortalUser | null>(null);
  const [client, setClient] = useState<PortalClient | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  const tokenKey = slug ? `portal_token_${slug}` : '';

  const invoke = useCallback(async (action: string, payload?: any) => {
    if (!slug) throw new Error('No tenant slug');
    const stored = tokenKey ? localStorage.getItem(tokenKey) : null;
    const { data, error } = await supabase.functions.invoke('support-portal', {
      body: { action, slug, sessionToken: stored, payload },
    });
    if (error) throw error;
    if (data?.error) throw new Error(data.error);
    return data;
  }, [slug, tokenKey]);

  const refresh = useCallback(async () => {
    if (!slug) return;
    setLoading(true);
    try {
      const branding = await invoke('tenant_branding');
      setTenant(branding.tenant);
      const stored = localStorage.getItem(tokenKey);
      if (stored) {
        try {
          const me = await invoke('me');
          setUser(me.user);
          setClient(me.client);
          setToken(stored);
        } catch {
          localStorage.removeItem(tokenKey);
          setUser(null); setClient(null); setToken(null);
        }
      }
    } catch (e) {
      console.error('Portal init failed', e);
      setTenant(null);
    } finally { setLoading(false); }
  }, [slug, invoke, tokenKey]);

  useEffect(() => { refresh(); }, [refresh]);

  const login = async (email: string, password: string) => {
    try {
      const res = await invoke('login', { email, password });
      localStorage.setItem(tokenKey, res.token);
      setToken(res.token); setUser(res.user);
      const me = await invoke('me');
      setClient(me.client);
      return { ok: true };
    } catch (e: any) { return { ok: false, error: e.message }; }
  };

  const register = async (data: { email: string; password: string; full_name: string; phone?: string }) => {
    try {
      const res = await invoke('register', data);
      localStorage.setItem(tokenKey, res.token);
      setToken(res.token); setUser(res.user);
      const me = await invoke('me');
      setClient(me.client);
      return { ok: true };
    } catch (e: any) { return { ok: false, error: e.message }; }
  };

  const logout = async () => {
    try { await invoke('logout'); } catch { /* ignore */ }
    if (tokenKey) localStorage.removeItem(tokenKey);
    setUser(null); setClient(null); setToken(null);
  };

  return (
    <Ctx.Provider value={{ slug: slug || null, tenant, user, client, token, loading, invoke, login, register, logout, refresh }}>
      {children}
    </Ctx.Provider>
  );
};
