import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { startOfMonth, endOfMonth, subMonths, format } from 'date-fns';
import { fetchMilestonesMap, getEligibleRevenue, isEligibleClosure } from '@/lib/dealEligibility';

export interface MonthlyPerformanceRecord {
  month: string; // YYYY-MM
  monthLabel: string;
  deals: number;
  revenue: number;
  target: number;
  achieved: number;
  shortfall: number;
  achievementPct: number;
  incentiveEarned: number;
}

export interface CarryForwardInfo {
  previousMonth: string;
  previousMonthLabel: string;
  targetAmount: number;
  achievedAmount: number;
  shortfallAmount: number;
  achievementPct: number;
  hasShortfall: boolean;
}

export const usePerformanceHistory = (selectedMonth?: Date) => {
  const { user, role } = useAuth();
  const isAdmin = role === 'admin' || role === 'tenant_admin' || role === 'branch_manager' || role === 'sales_manager';

  // Fetch historical performance data for a given user or all users (admin)
  const { data: history = [], isLoading } = useQuery({
    queryKey: ['performance-history', user?.id, selectedMonth?.toISOString()],
    queryFn: async () => {
      if (!user?.id) return [];
      
      const months: MonthlyPerformanceRecord[] = [];
      const now = selectedMonth || new Date();
      
      // Fetch last 6 months
      for (let i = 0; i < 6; i++) {
        const monthDate = subMonths(now, i);
        const monthStart = startOfMonth(monthDate).toISOString();
        const monthEnd = endOfMonth(monthDate).toISOString();
        const monthKey = format(startOfMonth(monthDate), 'yyyy-MM-dd');
        const monthLabel = format(monthDate, 'MMM yyyy');

        // Fetch closures for this month (eligible only: paid + partial)
        let closuresQuery = supabase
          .from('closures')
          .select('id, amount, payment_status, is_archived, created_at')
          .eq('is_archived', false)
          .gte('created_at', monthStart)
          .lte('created_at', monthEnd);

        if (!isAdmin) {
          closuresQuery = closuresQuery.eq('assigned_to', user.id);
        }

        const { data: closures } = await closuresQuery;
        const eligible = (closures || []).filter(isEligibleClosure);
        const partialIds = eligible.filter(c => c.payment_status === 'partial').map(c => c.id);
        const milestones = partialIds.length ? await fetchMilestonesMap(partialIds) : undefined;

        // Fetch target for this month
        let targetQuery = supabase
          .from('performance_targets')
          .select('target_value, target_type')
          .eq('target_month', monthKey)
          .eq('target_level', 'person')
          .eq('target_type', 'revenue');

        if (!isAdmin) {
          targetQuery = targetQuery.eq('user_id', user.id);
        }

        const { data: targets } = await targetQuery;

        const totalRevenue = eligible.reduce((s, c) => s + getEligibleRevenue(c, milestones), 0);
        const totalDeals = eligible.length;
        const targetAmount = targets?.reduce((s, t) => s + (t.target_value || 0), 0) || 0;
        const shortfall = Math.max(0, targetAmount - totalRevenue);
        const achievementPct = targetAmount > 0 ? Math.round((totalRevenue / targetAmount) * 100) : 0;

        // Fetch incentive earned
        let incentiveQuery = supabase
          .from('incentive_calculations')
          .select('total_incentive')
          .gte('created_at', monthStart)
          .lte('created_at', monthEnd);

        if (!isAdmin) {
          incentiveQuery = incentiveQuery.eq('user_id', user.id);
        }

        const { data: incentives } = await incentiveQuery;
        const incentiveEarned = incentives?.reduce((s, i) => s + (i.total_incentive || 0), 0) || 0;

        months.push({
          month: monthKey,
          monthLabel,
          deals: totalDeals,
          revenue: totalRevenue,
          target: targetAmount,
          achieved: totalRevenue,
          shortfall,
          achievementPct,
          incentiveEarned,
        });
      }

      return months;
    },
    enabled: !!user,
  });

  // Carry-forward: previous month shortfall
  const { data: carryForward } = useQuery({
    queryKey: ['carry-forward', user?.id],
    queryFn: async (): Promise<CarryForwardInfo | null> => {
      if (!user?.id) return null;

      const prevMonth = subMonths(new Date(), 1);
      const monthStart = startOfMonth(prevMonth).toISOString();
      const monthEnd = endOfMonth(prevMonth).toISOString();
      const monthKey = format(startOfMonth(prevMonth), 'yyyy-MM-dd');
      const monthLabel = format(prevMonth, 'MMM yyyy');

      // Closures (eligible only)
      const { data: closures } = await supabase
        .from('closures')
        .select('id, amount, payment_status, is_archived, created_at')
        .eq('assigned_to', user.id)
        .eq('is_archived', false)
        .gte('created_at', monthStart)
        .lte('created_at', monthEnd);
      const eligible = (closures || []).filter(isEligibleClosure);
      const partialIds = eligible.filter(c => c.payment_status === 'partial').map(c => c.id);
      const milestones = partialIds.length ? await fetchMilestonesMap(partialIds) : undefined;

      // Target
      const { data: targets } = await supabase
        .from('performance_targets')
        .select('target_value')
        .eq('user_id', user.id)
        .eq('target_month', monthKey)
        .eq('target_level', 'person')
        .eq('target_type', 'revenue');

      const achieved = eligible.reduce((s, c) => s + getEligibleRevenue(c, milestones), 0);
      const target = targets?.reduce((s, t) => s + (t.target_value || 0), 0) || 0;
      const shortfall = Math.max(0, target - achieved);

      if (target === 0) return null;

      return {
        previousMonth: monthKey,
        previousMonthLabel: monthLabel,
        targetAmount: target,
        achievedAmount: achieved,
        shortfallAmount: shortfall,
        achievementPct: Math.round((achieved / target) * 100),
        hasShortfall: shortfall > 0,
      };
    },
    enabled: !!user,
  });

  return { history, carryForward, isLoading };
};
