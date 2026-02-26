import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';

export interface UserUtilization {
  user_id: string;
  tenant_id: string;
  full_name: string;
  entry_date: string;
  week_start: string;
  month_start: string;
  total_minutes: number;
  billable_minutes: number;
  non_billable_minutes: number;
  weekly_capacity_hours: number;
}

export const useUtilization = (filters?: { userId?: string; dateFrom?: string; dateTo?: string }) => {
  const { user } = useAuth();

  const { data: utilization = [], isLoading } = useQuery({
    queryKey: ['utilization', filters],
    queryFn: async () => {
      let query = supabase
        .from('v_user_utilization')
        .select('*')
        .order('entry_date', { ascending: false });

      if (filters?.userId) query = query.eq('user_id', filters.userId);
      if (filters?.dateFrom) query = query.gte('entry_date', filters.dateFrom);
      if (filters?.dateTo) query = query.lte('entry_date', filters.dateTo);

      const { data, error } = await query;
      if (error) throw error;
      return data as unknown as UserUtilization[];
    },
    enabled: !!user,
  });

  // Aggregate weekly utilization per user
  const weeklyUtilization = utilization.reduce((acc, row) => {
    const key = `${row.user_id}_${row.week_start}`;
    if (!acc[key]) {
      acc[key] = {
        user_id: row.user_id,
        full_name: row.full_name,
        week_start: row.week_start,
        total_minutes: 0,
        billable_minutes: 0,
        capacity_minutes: (row.weekly_capacity_hours || 40) * 60,
      };
    }
    acc[key].total_minutes += row.total_minutes;
    acc[key].billable_minutes += row.billable_minutes;
    return acc;
  }, {} as Record<string, { user_id: string; full_name: string; week_start: string; total_minutes: number; billable_minutes: number; capacity_minutes: number }>);

  const weeklyData = Object.values(weeklyUtilization).map(w => ({
    ...w,
    utilization_percent: w.capacity_minutes > 0 ? Math.round((w.billable_minutes / w.capacity_minutes) * 100) : 0,
    is_over_utilized: w.total_minutes > w.capacity_minutes,
    is_under_utilized: w.capacity_minutes > 0 && (w.billable_minutes / w.capacity_minutes) < 0.5,
  }));

  return { utilization, weeklyData, isLoading };
};
