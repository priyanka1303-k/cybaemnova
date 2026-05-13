import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useTenantFilter } from '@/hooks/useTenantFilter';
import { useAuth } from '@/contexts/AuthContext';
import { toast } from 'sonner';

export interface PricingVersion {
  id: string;
  cost_sheet_id: string;
  version_number: number;
  total_cost: number;
  subtotal: number;
  recommended_price: number;
  final_price: number;
  margin_percent: number;
  pricing_mode: string | null;
  snapshot: any;
  note: string | null;
  created_by: string | null;
  created_at: string;
}

export const usePricingVersions = (cost_sheet_id?: string) => {
  return useQuery({
    queryKey: ['pricing-versions', cost_sheet_id],
    queryFn: async () => {
      if (!cost_sheet_id) return [];
      const { data, error } = await (supabase as any)
        .from('pricing_versions')
        .select('*')
        .eq('cost_sheet_id', cost_sheet_id)
        .order('version_number', { ascending: false });
      if (error) throw error;
      return (data || []) as PricingVersion[];
    },
    enabled: !!cost_sheet_id,
  });
};

export const useSavePricingVersion = () => {
  const qc = useQueryClient();
  const { tenantId } = useTenantFilter();
  const { user } = useAuth();
  return useMutation({
    mutationFn: async (payload: Omit<PricingVersion, 'id' | 'version_number' | 'created_at' | 'created_by'> & { version_number?: number }) => {
      // determine next version
      const { data: existing } = await (supabase as any)
        .from('pricing_versions')
        .select('version_number')
        .eq('cost_sheet_id', payload.cost_sheet_id)
        .order('version_number', { ascending: false })
        .limit(1);
      const next = ((existing?.[0]?.version_number as number) || 0) + 1;
      const { error } = await (supabase as any)
        .from('pricing_versions')
        .insert({ ...payload, version_number: next, tenant_id: tenantId, created_by: user?.id });
      if (error) throw error;
      return next;
    },
    onSuccess: (_, vars) => {
      toast.success('Version saved');
      qc.invalidateQueries({ queryKey: ['pricing-versions', vars.cost_sheet_id] });
    },
    onError: (e: any) => toast.error(e.message),
  });
};
