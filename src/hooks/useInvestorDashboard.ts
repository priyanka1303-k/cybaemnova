import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { startOfMonth, startOfDay, subDays, format } from 'date-fns';
import { useTenantFilter } from '@/hooks/useTenantFilter';

export interface InvestorMetrics {
  dailyRevenue: number;
  monthlyRevenue: number;
  avgRevenuePerExec: number;
  slaComplianceRate: number;
  conversionRate: number;
  totalDeals: number;
  totalLeads: number;
  onTimeDeliveries: number;
  delayedDeliveries: number;
  bestCity: { name: string; revenue: number };
  bestExec: { name: string; deals: number };
  avgClosureTime: number;
  avgDeliveryTime: number;
  revenueByDay: { date: string; revenue: number }[];
  dealsByExec: { name: string; deals: number }[];
  revenueByCity: { city: string; revenue: number }[];
  slaBreakdown: { onTime: number; delayed: number; pending: number };
}

export const useInvestorDashboard = (branchId?: string, dateRange?: { from: Date; to: Date }) => {
  const { tenantId } = useTenantFilter();

  return useQuery({
    queryKey: ['investor_dashboard', branchId, dateRange, tenantId],
    enabled: !!tenantId,
    queryFn: async (): Promise<InvestorMetrics> => {
      const today = new Date();
      const startOfToday = startOfDay(today);
      const startOfThisMonth = startOfMonth(today);
      const thirtyDaysAgo = subDays(today, 30);

      // Fetch closures
      let closuresQuery = supabase
        .from('closures')
        .select('*, profiles:sales_executive_id(full_name), branches(city)')
        .eq('tenant_id', tenantId!)
        .eq('is_archived', false);
      
      if (branchId) {
        closuresQuery = closuresQuery.eq('branch_id', branchId);
      }
      
      const { data: closures } = await closuresQuery;

      // Fetch leads
      let leadsQuery = supabase.from('leads').select('*').eq('tenant_id', tenantId!);
      if (branchId) {
        leadsQuery = leadsQuery.eq('branch_id', branchId);
      }
      const { data: leads } = await leadsQuery;

      // Fetch SLA data
      const { data: slaData } = await supabase
        .from('delivery_sla')
        .select('*, closures(branch_id)');

      // Fetch profiles for exec data
      const { data: profiles } = await supabase
        .from('profiles')
        .select('id, full_name');

      const allClosures = closures || [];
      const allLeads = leads || [];
      const allSla = slaData || [];

      // Calculate metrics
      const todayClosures = allClosures.filter(c => 
        new Date(c.created_at) >= startOfToday && (c.payment_status === 'paid' || c.payment_status === 'partial')
      );
      const monthClosures = allClosures.filter(c => 
        new Date(c.created_at) >= startOfThisMonth && (c.payment_status === 'paid' || c.payment_status === 'partial')
      );

      const dailyRevenue = todayClosures.reduce((sum, c) => sum + (c.amount || 0), 0);
      const monthlyRevenue = monthClosures.reduce((sum, c) => sum + (c.amount || 0), 0);

      // Get unique sales execs with deals
      const execDeals: Record<string, number> = {};
      allClosures.forEach(c => {
        if (c.payment_status === 'paid' || c.payment_status === 'partial') {
          execDeals[c.sales_executive_id] = (execDeals[c.sales_executive_id] || 0) + 1;
        }
      });
      const activeExecs = Object.keys(execDeals).length || 1;
      const avgRevenuePerExec = monthlyRevenue / activeExecs;

      // SLA compliance
      const completedSla = allSla.filter(s => s.website_live_time);
      const onTimeSla = completedSla.filter(s => s.sla_status === 'on_time');
      const slaComplianceRate = completedSla.length > 0 
        ? (onTimeSla.length / completedSla.length) * 100 
        : 100;

      // Conversion rate
      const closedLeads = allLeads.filter(l => l.call_status === 'won').length;
      const conversionRate = allLeads.length > 0 
        ? (closedLeads / allLeads.length) * 100 
        : 0;

      // Revenue by day (last 30 days)
      const revenueByDay: { date: string; revenue: number }[] = [];
      for (let i = 29; i >= 0; i--) {
        const date = subDays(today, i);
        const dateStr = format(date, 'yyyy-MM-dd');
        const dayClosures = allClosures.filter(c => 
          format(new Date(c.created_at), 'yyyy-MM-dd') === dateStr && 
          (c.payment_status === 'paid' || c.payment_status === 'partial')
        );
        revenueByDay.push({
          date: format(date, 'MMM dd'),
          revenue: dayClosures.reduce((sum, c) => sum + (c.amount || 0), 0),
        });
      }

      // Deals by exec
      const dealsByExec: { name: string; deals: number }[] = [];
      Object.entries(execDeals).forEach(([id, deals]) => {
        const profile = profiles?.find(p => p.id === id);
        dealsByExec.push({
          name: profile?.full_name || 'Unknown',
          deals,
        });
      });
      dealsByExec.sort((a, b) => b.deals - a.deals);

      // Revenue by city
      const cityRevenue: Record<string, number> = {};
      allClosures.forEach(c => {
        if (c.payment_status === 'paid' || c.payment_status === 'partial') {
          const city = (c.branches as any)?.city || 'Unknown';
          cityRevenue[city] = (cityRevenue[city] || 0) + (c.amount || 0);
        }
      });
      const revenueByCity = Object.entries(cityRevenue).map(([city, revenue]) => ({ city, revenue }));
      revenueByCity.sort((a, b) => b.revenue - a.revenue);

      // SLA breakdown
      const pendingSla = allSla.filter(s => !s.website_live_time && s.sla_status === 'pending').length;
      const delayedSla = allSla.filter(s => s.sla_status === 'delayed').length;

      // Best performers
      const bestCity = revenueByCity[0] || { city: 'N/A', revenue: 0 };
      const bestExec = dealsByExec[0] || { name: 'N/A', deals: 0 };

      return {
        dailyRevenue,
        monthlyRevenue,
        avgRevenuePerExec,
        slaComplianceRate,
        conversionRate,
        totalDeals: allClosures.filter(c => c.payment_status === 'paid' || c.payment_status === 'partial').length,
        totalLeads: allLeads.length,
        onTimeDeliveries: onTimeSla.length,
        delayedDeliveries: delayedSla,
        bestCity: { name: bestCity.city, revenue: bestCity.revenue },
        bestExec: { name: bestExec.name, deals: bestExec.deals },
        avgClosureTime: 0, // Would need timestamps to calculate
        avgDeliveryTime: 0,
        revenueByDay,
        dealsByExec: dealsByExec.slice(0, 10),
        revenueByCity: revenueByCity.slice(0, 10),
        slaBreakdown: { onTime: onTimeSla.length, delayed: delayedSla, pending: pendingSla },
      };
    },
  });
};

export const useBranches = () => {
  return useQuery({
    queryKey: ['branches'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('branches')
        .select('*, companies(name)')
        .order('city');
      if (error) throw error;
      return data;
    },
  });
};

export const useAuditLogs = (entityType?: string, limit = 50) => {
  return useQuery({
    queryKey: ['audit_logs', entityType, limit],
    queryFn: async () => {
      let query = supabase
        .from('audit_logs')
        .select('*, profiles:user_id(full_name)')
        .order('created_at', { ascending: false })
        .limit(limit);
      
      if (entityType) {
        query = query.eq('entity_type', entityType);
      }
      
      const { data, error } = await query;
      if (error) throw error;
      return data;
    },
  });
};
