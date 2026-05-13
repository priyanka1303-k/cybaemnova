import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useTenantFilter } from '@/hooks/useTenantFilter';
import { useAuth } from '@/contexts/AuthContext';
import { toast } from 'sonner';

export interface MarketBenchmark {
  id: string;
  service_category_id: string | null;
  industry: string | null;
  region: string | null;
  customer_size: string | null;
  currency: string;
  market_avg_price: number;
  market_min_price: number;
  market_max_price: number;
  competitive_price: number;
  source: string | null;
  notes: string | null;
}

export const useMarketBenchmarks = (filter?: { industry?: string | null; region?: string | null }) => {
  const { tenantId } = useTenantFilter();
  return useQuery({
    queryKey: ['market-benchmarks', tenantId, filter],
    queryFn: async () => {
      if (!tenantId) return [];
      let q = (supabase as any).from('market_benchmarks').select('*').eq('tenant_id', tenantId);
      if (filter?.industry) q = q.eq('industry', filter.industry);
      if (filter?.region) q = q.eq('region', filter.region);
      const { data, error } = await q.order('created_at', { ascending: false });
      if (error) throw error;
      return (data || []) as MarketBenchmark[];
    },
    enabled: !!tenantId,
  });
};

export const useSaveMarketBenchmark = () => {
  const qc = useQueryClient();
  const { tenantId } = useTenantFilter();
  const { user } = useAuth();
  return useMutation({
    mutationFn: async ({ id, payload }: { id?: string; payload: Partial<MarketBenchmark> }) => {
      if (id) {
        const { error } = await (supabase as any).from('market_benchmarks').update(payload).eq('id', id);
        if (error) throw error;
        return id;
      }
      const { data, error } = await (supabase as any).from('market_benchmarks')
        .insert({ ...payload, tenant_id: tenantId, created_by: user?.id })
        .select('id').single();
      if (error) throw error;
      return data.id;
    },
    onSuccess: () => {
      toast.success('Saved');
      qc.invalidateQueries({ queryKey: ['market-benchmarks'] });
    },
    onError: (e: any) => toast.error(e.message),
  });
};

export const useDeleteMarketBenchmark = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      const { error } = await (supabase as any).from('market_benchmarks').delete().eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ['market-benchmarks'] }),
  });
};
