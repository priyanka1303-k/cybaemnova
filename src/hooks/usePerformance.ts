import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { PerformanceData, INCENTIVE_PER_DEAL, DAILY_TARGET } from '@/types/crm';
import { startOfDay, startOfMonth, endOfDay, endOfMonth } from 'date-fns';

export const usePerformance = () => {
  const { data: performanceData = [], isLoading, error } = useQuery({
    queryKey: ['performance'],
    queryFn: async () => {
      const today = new Date();
      const todayStart = startOfDay(today).toISOString();
      const todayEnd = endOfDay(today).toISOString();
      const monthStart = startOfMonth(today).toISOString();
      const monthEnd = endOfMonth(today).toISOString();

      // Get all profiles
      const { data: profiles, error: profilesError } = await supabase
        .from('profiles')
        .select('id, full_name');

      if (profilesError) throw profilesError;

      // Get user roles to filter sales executives
      const { data: userRoles, error: rolesError } = await supabase
        .from('user_roles')
        .select('user_id, role')
        .eq('role', 'sales_executive');

      if (rolesError) throw rolesError;

      const salesExecIds = userRoles?.map(r => r.user_id) || [];

      // Get today's closures with received payment
      const { data: todayClosures, error: todayError } = await supabase
        .from('closures')
        .select('sales_executive_id, amount')
        .in('payment_status', ['paid', 'partial'])
        .gte('created_at', todayStart)
        .lte('created_at', todayEnd);

      if (todayError) throw todayError;

      // Get monthly closures
      const { data: monthlyClosures, error: monthlyError } = await supabase
        .from('closures')
        .select('sales_executive_id, amount')
        .in('payment_status', ['paid', 'partial'])
        .gte('created_at', monthStart)
        .lte('created_at', monthEnd);

      if (monthlyError) throw monthlyError;

      // Calculate performance per sales executive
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
        const data = performanceMap.get(closure.sales_executive_id);
        if (data) {
          data.dealsToday++;
          data.revenueToday += closure.amount;
          data.targetMet = data.dealsToday >= DAILY_TARGET;
        }
      });

      monthlyClosures?.forEach(closure => {
        const data = performanceMap.get(closure.sales_executive_id);
        if (data) {
          data.monthlyDeals++;
          data.monthlyRevenue += closure.amount;
          data.monthlyIncentive = data.monthlyDeals * INCENTIVE_PER_DEAL;
        }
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

      // Get today's closures
      const { data: todayClosures, error: todayError } = await supabase
        .from('closures')
        .select('amount')
        .eq('sales_executive_id', userData.user.id)
        .in('payment_status', ['paid', 'partial'])
        .gte('created_at', todayStart)
        .lte('created_at', todayEnd);

      if (todayError) throw todayError;

      // Get monthly closures
      const { data: monthlyClosures, error: monthlyError } = await supabase
        .from('closures')
        .select('amount')
        .eq('sales_executive_id', userData.user.id)
        .in('payment_status', ['paid', 'partial'])
        .gte('created_at', monthStart)
        .lte('created_at', monthEnd);

      if (monthlyError) throw monthlyError;

      const dealsToday = todayClosures?.length || 0;
      const monthlyDeals = monthlyClosures?.length || 0;
      // Calculate actual revenue from closure amounts instead of fixed price
      const revenueToday = todayClosures?.reduce((sum, c) => sum + (c.amount || 0), 0) || 0;
      const monthlyRevenue = monthlyClosures?.reduce((sum, c) => sum + (c.amount || 0), 0) || 0;

      return {
        dealsToday,
        revenueToday,
        targetMet: dealsToday >= DAILY_TARGET,
        monthlyDeals,
        monthlyRevenue,
        monthlyIncentive: monthlyDeals * INCENTIVE_PER_DEAL,
      };
    },
  });

  return {
    myPerformance,
    isLoading,
    error,
  };
};
