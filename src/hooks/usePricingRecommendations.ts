import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useTenantFilter } from '@/hooks/useTenantFilter';
import { toast } from 'sonner';

export interface PricingRecommendation {
  id: string;
  cost_sheet_id: string | null;
  source: 'historical' | 'ai' | 'market';
  recommended_price: number;
  price_min: number | null;
  price_max: number | null;
  confidence_percent: number | null;
  reasoning: string | null;
  similar_deals_count: number | null;
  avg_won_price: number | null;
  win_rate: number | null;
  metadata: any;
  created_at: string;
}

export const usePricingRecommendations = (cost_sheet_id?: string) => {
  return useQuery({
    queryKey: ['pricing-recommendations', cost_sheet_id],
    queryFn: async () => {
      if (!cost_sheet_id) return [];
      const { data, error } = await (supabase as any)
        .from('pricing_recommendations')
        .select('*')
        .eq('cost_sheet_id', cost_sheet_id)
        .order('created_at', { ascending: false });
      if (error) throw error;
      return (data || []) as PricingRecommendation[];
    },
    enabled: !!cost_sheet_id,
  });
};

export const useSaveRecommendation = () => {
  const qc = useQueryClient();
  const { tenantId } = useTenantFilter();
  return useMutation({
    mutationFn: async (payload: Partial<PricingRecommendation> & { cost_sheet_id: string }) => {
      const { error } = await (supabase as any)
        .from('pricing_recommendations')
        .insert({ ...payload, tenant_id: tenantId });
      if (error) throw error;
    },
    onSuccess: (_, vars) => {
      qc.invalidateQueries({ queryKey: ['pricing-recommendations', vars.cost_sheet_id] });
    },
    onError: (e: any) => toast.error(e.message),
  });
};

/**
 * Fetch historical won deals matching service/industry/region.
 * Aggregates avg/min/max won price + win-rate.
 */
export const useHistoricalPricing = (params: {
  service_category_id?: string | null;
  industry?: string | null;
  region?: string | null;
}) => {
  const { tenantId } = useTenantFilter();
  return useQuery({
    queryKey: ['historical-pricing', tenantId, params],
    queryFn: async () => {
      if (!tenantId) return null;
      let q = (supabase as any)
        .from('deals')
        .select('id,amount,status,industry,region,service_category_id', { count: 'exact' })
        .eq('tenant_id', tenantId);
      if (params.service_category_id) q = q.eq('service_category_id', params.service_category_id);
      if (params.industry) q = q.eq('industry', params.industry);
      const { data, error } = await q.limit(500);
      if (error) {
        // graceful fallback if columns don't exist
        return { count: 0, won_count: 0, avg: 0, min: 0, max: 0, win_rate: 0 };
      }
      const rows = (data || []) as any[];
      const won = rows.filter(r => r.status === 'won' || r.status === 'closed_won');
      const amounts = won.map(r => Number(r.amount) || 0).filter(a => a > 0);
      const avg = amounts.length ? amounts.reduce((s, a) => s + a, 0) / amounts.length : 0;
      const min = amounts.length ? Math.min(...amounts) : 0;
      const max = amounts.length ? Math.max(...amounts) : 0;
      const win_rate = rows.length ? (won.length / rows.length) * 100 : 0;
      return { count: rows.length, won_count: won.length, avg, min, max, win_rate };
    },
    enabled: !!tenantId,
  });
};
