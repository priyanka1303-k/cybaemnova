import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useTenantFilter } from '@/hooks/useTenantFilter';
import { useAuth } from '@/contexts/AuthContext';
import { toast } from 'sonner';

export interface MarginRule {
  id: string;
  tenant_id: string;
  service_category_id: string | null;
  industry: string | null;
  min_margin_percent: number;
  recommended_margin_percent: number;
  requires_approval_below: number;
  approval_role: string;
  is_active: boolean;
  notes: string | null;
}

export const useMarginRules = () => {
  const { tenantId } = useTenantFilter();
  return useQuery({
    queryKey: ['margin-rules', tenantId],
    queryFn: async () => {
      const { data, error } = await (supabase as any)
        .from('margin_rules')
        .select('*')
        .eq('tenant_id', tenantId!)
        .order('created_at', { ascending: false });
      if (error) throw error;
      return (data || []) as MarginRule[];
    },
    enabled: !!tenantId,
  });
};

export const useSaveMarginRule = () => {
  const qc = useQueryClient();
  const { tenantId } = useTenantFilter();
  const { user } = useAuth();
  return useMutation({
    mutationFn: async ({ id, payload }: { id?: string; payload: Partial<MarginRule> }) => {
      if (id) {
        const { error } = await (supabase as any)
          .from('margin_rules').update(payload).eq('id', id);
        if (error) throw error;
        return id;
      }
      const { data, error } = await (supabase as any)
        .from('margin_rules')
        .insert({ ...payload, tenant_id: tenantId, created_by: user?.id })
        .select('id').single();
      if (error) throw error;
      return data.id;
    },
    onSuccess: () => {
      toast.success('Saved');
      qc.invalidateQueries({ queryKey: ['margin-rules'] });
    },
    onError: (e: any) => toast.error(e.message),
  });
};

export const useDeleteMarginRule = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      const { error } = await (supabase as any).from('margin_rules').delete().eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => {
      toast.success('Deleted');
      qc.invalidateQueries({ queryKey: ['margin-rules'] });
    },
    onError: (e: any) => toast.error(e.message),
  });
};

export const useApplicableMarginRule = (service_category_id?: string | null, industry?: string | null) => {
  const { data: rules = [] } = useMarginRules();
  const match = rules.find(r =>
    r.is_active &&
    (!r.service_category_id || r.service_category_id === service_category_id) &&
    (!r.industry || r.industry === industry)
  ) || rules.find(r => r.is_active);
  return match || null;
};
