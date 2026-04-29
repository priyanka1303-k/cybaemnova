import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useTenantFilter } from '@/hooks/useTenantFilter';
import { format } from 'date-fns';
import type { PerformanceStatus } from '@/hooks/useTeamPerformance';

export interface HistoryRow {
  user_id: string;
  name: string;
  monthly_deals: number;
  monthly_revenue: number;
  target_value: number | null;
  achievement_percent: number | null;
  forecast_revenue: number;
  forecast_percent: number | null;
  rank: number;
  status: PerformanceStatus;
  period_start: string;
  period_end: string;
}

/** Months that have any deal activity (for picker). */
export const usePerformanceHistoryMonths = () => {
  const { tenantId } = useTenantFilter();
  return useQuery({
    queryKey: ['perf-history-months', tenantId],
    enabled: !!tenantId,
    queryFn: async (): Promise<Date[]> => {
      const { data, error } = await supabase.rpc(
        'get_performance_history_months' as any,
        { _tenant_id: tenantId }
      );
      if (error) throw error;
      return ((data || []) as { month_start: string }[])
        .map(r => new Date(r.month_start));
    },
  });
};

/** Per-user performance snapshot for a single past month. */
export const usePerformanceHistory = (month: Date | null) => {
  const { tenantId } = useTenantFilter();
  const monthKey = month ? format(month, 'yyyy-MM-dd') : null;
  return useQuery({
    queryKey: ['perf-history', tenantId, monthKey],
    enabled: !!tenantId && !!monthKey,
    queryFn: async (): Promise<HistoryRow[]> => {
      const { data, error } = await supabase.rpc(
        'get_team_performance_history' as any,
        { _tenant_id: tenantId, _month: monthKey }
      );
      if (error) throw error;
      return (data || []) as HistoryRow[];
    },
  });
};
