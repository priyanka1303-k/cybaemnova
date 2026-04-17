import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { startOfMonth, endOfMonth, subMonths, format } from 'date-fns';
import { fetchMilestonesMap, getEligibleRevenue, isEligibleClosure } from '@/lib/dealEligibility';

export interface UserMonthlyRecord {
  userId: string;
  userName: string;
  month: string;
  monthLabel: string;
  deals: number;
  revenue: number;
  target: number;
  shortfall: number;
  achievementPct: number;
  incentiveEarned: number;
  rank: number;
}

export const useLeaderboardHistory = (selectedMonth: string) => {
  const { tenantId } = useAuth();

  const { data: records = [], isLoading } = useQuery({
    queryKey: ['leaderboard-history', tenantId, selectedMonth],
    queryFn: async () => {
      const [year, month] = selectedMonth.split('-').map(Number);
      const monthDate = new Date(year, month - 1, 1);
      const monthStart = startOfMonth(monthDate).toISOString();
      const monthEnd = endOfMonth(monthDate).toISOString();
      const monthKey = format(startOfMonth(monthDate), 'yyyy-MM-dd');
      const monthLabel = format(monthDate, 'MMM yyyy');

      // Fetch all sales profiles
      const { data: profiles } = await supabase
        .from('profiles')
        .select('id, full_name')
        .or('is_deleted.is.null,is_deleted.eq.false');

      const { data: roles } = await supabase
        .from('user_roles')
        .select('user_id, role')
        .in('role', ['sales_executive', 'admin', 'sales_manager', 'branch_manager']);

      const salesUserIds = new Set(roles?.map(r => r.user_id) || []);
      const nameMap = new Map(profiles?.map(p => [p.id, p.full_name]) || []);

      // Closures for this month (eligible only: paid + partial)
      const { data: closures } = await supabase
        .from('closures')
        .select('id, assigned_to, amount, payment_status, is_archived, created_at')
        .eq('is_archived', false)
        .gte('created_at', monthStart)
        .lte('created_at', monthEnd);

      const eligibleClosures = (closures || []).filter(isEligibleClosure);
      const partialIds = eligibleClosures.filter(c => c.payment_status === 'partial').map(c => c.id);
      const milestones = partialIds.length ? await fetchMilestonesMap(partialIds) : undefined;

      // Targets for this month
      const { data: targets } = await supabase
        .from('performance_targets')
        .select('user_id, target_value')
        .eq('target_month', monthKey)
        .eq('target_level', 'person')
        .eq('target_type', 'revenue');

      // Incentive calculations for this month
      const { data: incentives } = await supabase
        .from('incentive_calculations')
        .select('user_id, total_incentive')
        .gte('created_at', monthStart)
        .lte('created_at', monthEnd);

      // Aggregate per user (primary assignee gets 100%)
      const revenueMap: Record<string, number> = {};
      const dealsMap: Record<string, number> = {};
      eligibleClosures.forEach(c => {
        if (!c.assigned_to) return;
        revenueMap[c.assigned_to] = (revenueMap[c.assigned_to] || 0) + getEligibleRevenue(c, milestones);
        dealsMap[c.assigned_to] = (dealsMap[c.assigned_to] || 0) + 1;
      });

      const targetMap: Record<string, number> = {};
      targets?.forEach(t => {
        if (t.user_id) targetMap[t.user_id] = (targetMap[t.user_id] || 0) + (t.target_value || 0);
      });

      const incentiveMap: Record<string, number> = {};
      incentives?.forEach(i => {
        if (i.user_id) incentiveMap[i.user_id] = (incentiveMap[i.user_id] || 0) + (i.total_incentive || 0);
      });

      // Collect all relevant user IDs
      const allUserIds = new Set([
        ...Object.keys(revenueMap),
        ...Object.keys(targetMap),
      ]);

      const results: UserMonthlyRecord[] = [];
      allUserIds.forEach(uid => {
        if (!salesUserIds.has(uid)) return;
        const revenue = revenueMap[uid] || 0;
        const target = targetMap[uid] || 0;
        const deals = dealsMap[uid] || 0;
        const shortfall = Math.max(0, target - revenue);
        const achievementPct = target > 0 ? Math.round((revenue / target) * 100) : 0;
        const incentiveEarned = incentiveMap[uid] || 0;

        results.push({
          userId: uid,
          userName: nameMap.get(uid) || 'Unknown',
          month: monthKey,
          monthLabel,
          deals,
          revenue,
          target,
          shortfall,
          achievementPct,
          incentiveEarned,
          rank: 0,
        });
      });

      // Sort by achievement % desc, then revenue desc
      results.sort((a, b) => {
        if (b.achievementPct !== a.achievementPct) return b.achievementPct - a.achievementPct;
        return b.revenue - a.revenue;
      });
      results.forEach((r, i) => (r.rank = i + 1));

      return results;
    },
    enabled: !!tenantId && !!selectedMonth,
  });

  return { records, isLoading };
};
