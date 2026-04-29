import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { PerformanceData, DAILY_TARGET } from '@/types/crm';
import { startOfDay, startOfMonth, endOfDay, endOfMonth } from 'date-fns';
import { fetchMilestonesMap, getEligibleRevenue, isEligibleClosure } from '@/lib/dealEligibility';

export const usePerformance = () => {
  const { data: performanceData = [], isLoading, error } = useQuery({
    queryKey: ['performance'],
    queryFn: async () => {
      const today = new Date();
      const todayStart = startOfDay(today).toISOString();
      const todayEnd = endOfDay(today).toISOString();
      const monthStart = startOfMonth(today).toISOString();
      const monthEnd = endOfMonth(today).toISOString();

      const { data: profiles, error: profilesError } = await supabase
        .from('profiles')
        .select('id, full_name');

      if (profilesError) throw profilesError;

      const { data: userRoles, error: rolesError } = await supabase
        .from('user_roles')
        .select('user_id, role')
        .eq('role', 'sales_executive');

      if (rolesError) throw rolesError;

      const salesExecIds = userRoles?.map(r => r.user_id) || [];

      const { data: todayClosures, error: todayError } = await supabase
        .from('closures')
        .select('id, assigned_to, amount, payment_status, is_archived, created_at, payment_type, total_value')
        .eq('is_archived', false)
        .gte('created_at', todayStart)
        .lte('created_at', todayEnd);

      if (todayError) throw todayError;

      const { data: monthlyClosures, error: monthlyError } = await supabase
        .from('closures')
        .select('id, assigned_to, amount, payment_status, is_archived, created_at, payment_type, total_value')
        .eq('is_archived', false)
        .gte('created_at', monthStart)
        .lte('created_at', monthEnd);

      if (monthlyError) throw monthlyError;

      // Pre-fetch milestones for any partial-payment closures (today + month)
      const partialIds = [
        ...(todayClosures || []),
        ...(monthlyClosures || []),
      ].filter(c => c.payment_status === 'partial').map(c => c.id);
      const milestones = partialIds.length ? await fetchMilestonesMap(partialIds) : undefined;

      const performanceMap = new Map<string, PerformanceData>();

      salesExecIds.forEach(id => {
        const profile = profiles?.find(p => p.id === id);
        if (profile) {
          performanceMap.set(id, {
            salesExecutiveId: id,
            salesExecutiveName: profile.full_name,
            dealsToday: 0,
            revenueToday: 0,
            targetMet: false,
            monthlyDeals: 0,
            monthlyRevenue: 0,
            monthlyIncentive: 0,
          });
        }
      });

      todayClosures?.forEach(closure => {
        const data = performanceMap.get(closure.assigned_to);
        if (!data || !isEligibleClosure(closure)) return;
        data.dealsToday++;
        data.revenueToday += getEligibleRevenue(closure, milestones);
        data.targetMet = data.dealsToday >= DAILY_TARGET;
      });

      monthlyClosures?.forEach(closure => {
        const data = performanceMap.get(closure.assigned_to);
        if (!data || !isEligibleClosure(closure)) return;
        data.monthlyDeals++;
        data.monthlyRevenue += getEligibleRevenue(closure, milestones);
        // Incentives are now calculated by the enterprise engine
      });

      return Array.from(performanceMap.values());
    },
  });

  return {
    performanceData,
    isLoading,
    error,
  };
};

export const useMyPerformance = () => {
  const { data: myPerformance, isLoading, error } = useQuery({
    queryKey: ['my-performance'],
    queryFn: async () => {
      const { data: userData } = await supabase.auth.getUser();
      if (!userData.user) throw new Error('Not authenticated');

      const today = new Date();
      const todayStart = startOfDay(today).toISOString();
      const todayEnd = endOfDay(today).toISOString();
      const monthStart = startOfMonth(today).toISOString();
      const monthEnd = endOfMonth(today).toISOString();

      const { data: todayClosures, error: todayError } = await supabase
        .from('closures')
        .select('id, amount, payment_status, is_archived, created_at, payment_type, total_value')
        .eq('assigned_to', userData.user.id)
        .eq('is_archived', false)
        .gte('created_at', todayStart)
        .lte('created_at', todayEnd);

      if (todayError) throw todayError;

      const { data: monthlyClosures, error: monthlyError } = await supabase
        .from('closures')
        .select('id, amount, payment_status, is_archived, created_at, payment_type, total_value')
        .eq('assigned_to', userData.user.id)
        .eq('is_archived', false)
        .gte('created_at', monthStart)
        .lte('created_at', monthEnd);

      if (monthlyError) throw monthlyError;

      const partialIds = [
        ...(todayClosures || []),
        ...(monthlyClosures || []),
      ].filter(c => c.payment_status === 'partial').map(c => c.id);
      const milestones = partialIds.length ? await fetchMilestonesMap(partialIds) : undefined;

      const eligibleToday = (todayClosures || []).filter(isEligibleClosure);
      const eligibleMonthly = (monthlyClosures || []).filter(isEligibleClosure);

      const dealsToday = eligibleToday.length;
      const monthlyDeals = eligibleMonthly.length;
      const revenueToday = eligibleToday.reduce((s, c) => s + getEligibleRevenue(c, milestones), 0);
      const monthlyRevenue = eligibleMonthly.reduce((s, c) => s + getEligibleRevenue(c, milestones), 0);

      return {
        dealsToday,
        revenueToday,
        targetMet: dealsToday >= DAILY_TARGET,
        monthlyDeals,
        monthlyRevenue,
        // No more per-deal incentive — enterprise engine handles this
        monthlyIncentive: 0,
      };
    },
  });

  return {
    myPerformance,
    isLoading,
    error,
  };
};
