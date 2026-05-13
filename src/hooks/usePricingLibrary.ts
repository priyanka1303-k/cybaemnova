import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useTenantFilter } from '@/hooks/useTenantFilter';
import { useAuth } from '@/contexts/AuthContext';
import { toast } from 'sonner';
import type { PricingCategory } from '@/lib/pricing/costEngine';

export interface PricingLibraryItem {
  id: string;
  tenant_id: string;
  category: PricingCategory;
  name: string;
  description: string | null;
  unit: string;
  default_cost: number;
  default_markup_percent: number;
  currency: string;
  vendor: string | null;
  notes: string | null;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export const usePricingLibrary = (category?: PricingCategory) => {
  const { tenantId } = useTenantFilter();
  return useQuery({
    queryKey: ['pricing-library', tenantId, category ?? 'all'],
    queryFn: async () => {
      let q = (supabase as any)
        .from('pricing_library')
        .select('*')
        .eq('tenant_id', tenantId!)
        .eq('is_active', true)
        .order('category', { ascending: true })
        .order('name', { ascending: true });
      if (category) q = q.eq('category', category);
      const { data, error } = await q;
      if (error) throw error;
      return (data || []) as PricingLibraryItem[];
    },
    enabled: !!tenantId,
  });
};

export const useSavePricingLibraryItem = () => {
  const qc = useQueryClient();
  const { tenantId } = useTenantFilter();
  const { user } = useAuth();
  return useMutation({
    mutationFn: async ({ id, payload }: { id?: string; payload: Partial<PricingLibraryItem> }) => {
      if (id) {
        const { error } = await (supabase as any)
          .from('pricing_library').update(payload).eq('id', id);
        if (error) throw error;
        return id;
      }
      const { data, error } = await (supabase as any)
        .from('pricing_library')
        .insert({ ...payload, tenant_id: tenantId, created_by: user?.id })
        .select('id').single();
      if (error) throw error;
      return data.id;
    },
    onSuccess: () => {
      toast.success('Saved');
      qc.invalidateQueries({ queryKey: ['pricing-library'] });
    },
    onError: (e: any) => toast.error(e.message),
  });
};

export const useDeletePricingLibraryItem = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      const { error } = await (supabase as any).from('pricing_library').delete().eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => {
      toast.success('Deleted');
      qc.invalidateQueries({ queryKey: ['pricing-library'] });
    },
    onError: (e: any) => toast.error(e.message),
  });
};
