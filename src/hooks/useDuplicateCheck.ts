import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { useEffect, useState } from 'react';

export interface LeadDuplicateMatch {
  id: string;
  business_name: string | null;
  email: string | null;
  mobile: string | null;
  call_status: string | null;
  assigned_to: string | null;
  score: number;
  match_reason: string;
}

export interface ClosureDuplicateMatch {
  id: string;
  business_name: string | null;
  client_email: string | null;
  mobile: string | null;
  assigned_to: string | null;
  payment_status: string | null;
  amount: number | null;
  score: number;
  match_reason: string;
}

interface LeadCheckParams {
  email?: string;
  mobile?: string;
  business_name?: string;
  website?: string;
  excludeId?: string;
  threshold?: number;
}

interface ClosureCheckParams {
  business_name?: string;
  email?: string;
  mobile?: string;
  excludeId?: string;
  threshold?: number;
}

/** Debounce a value by N ms — used so we don't hammer the RPC on every keystroke. */
const useDebounced = <T,>(value: T, delay = 600): T => {
  const [v, setV] = useState(value);
  useEffect(() => {
    const t = setTimeout(() => setV(value), delay);
    return () => clearTimeout(t);
  }, [value, delay]);
  return v;
};

const hasSignal = (p: Record<string, string | undefined>) =>
  Object.values(p).some(v => typeof v === 'string' && v.trim().length >= 3);

export const useDuplicateLeadCheck = (params: LeadCheckParams) => {
  const { tenantId } = useAuth();
  const debounced = useDebounced(params, 600);

  return useQuery({
    queryKey: ['dup-leads', tenantId, debounced],
    enabled: !!tenantId && hasSignal({
      email: debounced.email,
      mobile: debounced.mobile,
      business_name: debounced.business_name,
      website: debounced.website,
    }),
    queryFn: async (): Promise<LeadDuplicateMatch[]> => {
      const { data, error } = await (supabase as any).rpc('detect_duplicate_leads', {
        p_tenant_id: tenantId,
        p_email: debounced.email || null,
        p_mobile: debounced.mobile || null,
        p_business_name: debounced.business_name || null,
        p_website: debounced.website || null,
        p_exclude_id: debounced.excludeId || null,
        p_threshold: debounced.threshold ?? 70,
      });
      if (error) throw error;
      return (data || []) as LeadDuplicateMatch[];
    },
    staleTime: 30_000,
  });
};

export const useDuplicateClosureCheck = (params: ClosureCheckParams) => {
  const { tenantId } = useAuth();
  const debounced = useDebounced(params, 600);

  return useQuery({
    queryKey: ['dup-closures', tenantId, debounced],
    enabled: !!tenantId && hasSignal({
      email: debounced.email,
      mobile: debounced.mobile,
      business_name: debounced.business_name,
    }),
    queryFn: async (): Promise<ClosureDuplicateMatch[]> => {
      const { data, error } = await (supabase as any).rpc('detect_duplicate_closures', {
        p_tenant_id: tenantId,
        p_business_name: debounced.business_name || null,
        p_email: debounced.email || null,
        p_mobile: debounced.mobile || null,
        p_exclude_id: debounced.excludeId || null,
        p_threshold: debounced.threshold ?? 70,
      });
      if (error) throw error;
      return (data || []) as ClosureDuplicateMatch[];
    },
    staleTime: 30_000,
  });
};

/**
 * After creation, mark the new record as a duplicate referencing the top match.
 * Called from the form when the user chooses "Continue anyway".
 */
export const tagAsDuplicate = async (
  table: 'leads' | 'closures',
  newId: string,
  topMatch: { id: string; score: number },
  tagLabel = 'Duplicate'
) => {
  const { error } = await (supabase as any)
    .from(table)
    .update({
      is_duplicate: true,
      duplicate_tag: tagLabel,
      duplicate_score: topMatch.score,
      duplicate_ref_id: topMatch.id,
      duplicate_overridden_at: new Date().toISOString(),
    })
    .eq('id', newId);
  if (error) console.error('[duplicate-tag]', error);
};

/** Imperative one-shot check used right before submit. */
export const checkLeadDuplicatesNow = async (
  tenantId: string,
  params: LeadCheckParams,
): Promise<LeadDuplicateMatch[]> => {
  const { data, error } = await (supabase as any).rpc('detect_duplicate_leads', {
    p_tenant_id: tenantId,
    p_email: params.email || null,
    p_mobile: params.mobile || null,
    p_business_name: params.business_name || null,
    p_website: params.website || null,
    p_exclude_id: params.excludeId || null,
    p_threshold: params.threshold ?? 70,
  });
  if (error) { console.error('[dup-check-leads]', error); return []; }
  return (data || []) as LeadDuplicateMatch[];
};

export const checkClosureDuplicatesNow = async (
  tenantId: string,
  params: ClosureCheckParams,
): Promise<ClosureDuplicateMatch[]> => {
  const { data, error } = await (supabase as any).rpc('detect_duplicate_closures', {
    p_tenant_id: tenantId,
    p_business_name: params.business_name || null,
    p_email: params.email || null,
    p_mobile: params.mobile || null,
    p_exclude_id: params.excludeId || null,
    p_threshold: params.threshold ?? 70,
  });
  if (error) { console.error('[dup-check-closures]', error); return []; }
  return (data || []) as ClosureDuplicateMatch[];
};
