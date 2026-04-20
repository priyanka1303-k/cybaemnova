import { useEffect } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useTenantFilter } from '@/hooks/useTenantFilter';

export type PerformanceStatus = 'achieved' | 'in_progress' | 'at_risk' | 'not_met' | 'no_target';

export interface TeamPerformanceRow {
  user_id: string;
  name: string;
  today_deals: number;
  today_revenue: number;
  monthly_deals: number;
  monthly_revenue: number;
  target_value: number | null;
  achievement_percent: number | null;
  forecast_revenue: number;
  forecast_percent: number | null;
  rank: number;
  status: PerformanceStatus;
}

/**
 * Live performance feed.
 * - Single optimized RPC (`get_team_performance`)
 * - Polls every 30s (auto-refresh)
 * - Realtime invalidation on `closures` and `user_sales_targets`
 */
export const useTeamPerformance = () => {
  const qc = useQueryClient();
  const { tenantId } = useTenantFilter();

  const query = useQuery({
    queryKey: ['team-performance', tenantId],
    enabled: !!tenantId,
    refetchInterval: 30_000,
    refetchOnWindowFocus: true,
    queryFn: async (): Promise<TeamPerformanceRow[]> => {
      const { data, error } = await supabase.rpc('get_team_performance' as any, {
        _tenant_id: tenantId,
      });
      if (error) throw error;
      return (data || []) as TeamPerformanceRow[];
    },
  });

  useEffect(() => {
    if (!tenantId) return;
    const channel = supabase
      .channel(`team-perf-${tenantId}`)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'closures' }, () => {
        qc.invalidateQueries({ queryKey: ['team-performance', tenantId] });
      })
      .on('postgres_changes', { event: '*', schema: 'public', table: 'user_sales_targets' }, () => {
        qc.invalidateQueries({ queryKey: ['team-performance', tenantId] });
      })
      .subscribe();
    return () => {
      supabase.removeChannel(channel);
    };
  }, [tenantId, qc]);

  return query;
};
