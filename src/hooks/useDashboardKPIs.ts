import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { useDashboardFilter } from '@/contexts/DashboardFilterContext';
import { usePermissions } from '@/hooks/usePermissions';

export interface DashboardKPIs {
  totalLeads: number;
  newLeads: number;
  totalDeals: number;
  activeDeals: number;
  totalRevenue: number;
  hotProspects: number;
  activeProjects: number;
  totalProjects: number;
  atRiskProjects: number;
  totalTasks: number;
  pendingTasks: number;
  overdueTasks: number;
  completedTasks: number;
  totalHoursLogged: number;
  billableHours: number;
  utilizationPercent: number;
  // Trend data (vs previous period)
  leadsTrend: number;
  dealsTrend: number;
  revenueTrend: number;
  tasksTrend: number;
}

/**
 * Dashboard KPIs hook — relies entirely on RLS for tenant + role-based row
 * visibility.  NO manual tenant_id / dataScope filtering so we never conflict
 * with database policies.
 */
export const useDashboardKPIs = () => {
  const { user } = useAuth();
  const { fromISO, toISO, dateRange } = useDashboardFilter();
  const { isLoading: permLoading, canAccessModule, canSeeFinance } = usePermissions();

  // Pre-compute access booleans so they sit in the queryKey and trigger
  // refetches when permissions finish loading.
  const hasLeads = canAccessModule('leads');
  const hasDeals = canAccessModule('deals');
  const hasDelivery = canAccessModule('delivery');
  const hasTasks = canAccessModule('tasks');
  const showFinance = canSeeFinance;

  // Compute previous period for trend comparison
  const periodMs = dateRange.to.getTime() - dateRange.from.getTime();
  const prevFrom = new Date(dateRange.from.getTime() - periodMs).toISOString();
  const prevTo = dateRange.from.toISOString();

  const { data: kpis, isLoading: queryLoading } = useQuery({
    queryKey: ['dashboard_kpis', fromISO, toISO, hasLeads, hasDeals, hasDelivery, hasTasks, showFinance],
    enabled: !!user && !permLoading,
    refetchInterval: 60_000,
    staleTime: 30_000,
    queryFn: async (): Promise<DashboardKPIs> => {
      // ── LEADS ──────────────────────────────────────────────
      let totalLeads = 0, newLeads = 0, leadsTrend = 0;
      if (hasLeads) {
        const [current, prev] = await Promise.all([
          supabase.from('leads')
            .select('id, call_status', { count: 'exact', head: false })
            .gte('created_at', fromISO).lte('created_at', toISO),
          supabase.from('leads')
            .select('id', { count: 'exact', head: false })
            .gte('created_at', prevFrom).lt('created_at', prevTo),
        ]);
        totalLeads = current.count ?? current.data?.length ?? 0;
        newLeads = current.data?.filter(l => l.call_status === 'new').length ?? 0;
        const prevCount = prev.count ?? 0;
        leadsTrend = prevCount > 0 ? Math.round(((totalLeads - prevCount) / prevCount) * 100) : 0;
      }

      // ── DEALS / REVENUE ────────────────────────────────────
      let totalDeals = 0, activeDeals = 0, totalRevenue = 0, dealsTrend = 0, revenueTrend = 0;
      if (hasDeals) {
        const [current, prev] = await Promise.all([
          supabase.from('closures')
            .select('id, payment_status, amount')
            .eq('is_archived', false)
            .gte('created_at', fromISO).lte('created_at', toISO),
          supabase.from('closures')
            .select('id, amount')
            .eq('is_archived', false)
            .gte('created_at', prevFrom).lt('created_at', prevTo),
        ]);
        const deals = current.data ?? [];
        totalDeals = deals.length;
        activeDeals = deals.filter(d => d.payment_status !== 'paid').length;
        totalRevenue = deals.reduce((s, d) => s + (d.amount || 0), 0);

        const prevDeals = prev.data ?? [];
        dealsTrend = prevDeals.length > 0 ? Math.round(((totalDeals - prevDeals.length) / prevDeals.length) * 100) : 0;
        const prevRev = prevDeals.reduce((s, d) => s + ((d as any).amount || 0), 0);
        revenueTrend = prevRev > 0 ? Math.round(((totalRevenue - prevRev) / prevRev) * 100) : 0;
      }

      // ── PROSPECTS ──────────────────────────────────────────
      let hotProspects = 0;
      if (hasLeads) {
        const { data } = await supabase.from('ai_prospects')
          .select('id')
          .gte('created_at', fromISO).lte('created_at', toISO)
          .gte('lead_score', 70);
        hotProspects = data?.length ?? 0;
      }

      // ── PROJECTS ───────────────────────────────────────────
      let activeProjects = 0, totalProjects = 0, atRiskProjects = 0;
      if (hasDelivery) {
        const { data: projects = [] } = await supabase.from('projects')
          .select('id, status');
        totalProjects = projects.length;
        activeProjects = projects.filter(p => p.status === 'active').length;
        atRiskProjects = projects.filter(p => p.status === 'at_risk' || p.status === 'delayed').length;
      }

      // ── TASKS ──────────────────────────────────────────────
      let totalTasks = 0, pendingTasks = 0, overdueTasks = 0, completedTasks = 0, tasksTrend = 0;
      if (hasTasks) {
        const [current, prev] = await Promise.all([
          supabase.from('tasks')
            .select('id, status, due_date')
            .gte('created_at', fromISO).lte('created_at', toISO),
          supabase.from('tasks')
            .select('id', { count: 'exact', head: false })
            .gte('created_at', prevFrom).lt('created_at', prevTo),
        ]);
        const tasks = current.data ?? [];
        totalTasks = tasks.length;
        pendingTasks = tasks.filter(t => t.status === 'open' || t.status === 'in_progress').length;
        completedTasks = tasks.filter(t => t.status === 'done').length;
        const now = new Date();
        overdueTasks = tasks.filter(t =>
          t.status === 'overdue' ||
          (t.due_date && new Date(t.due_date) < now && t.status !== 'done' && t.status !== 'cancelled')
        ).length;
        const prevCount = prev.count ?? 0;
        tasksTrend = prevCount > 0 ? Math.round(((totalTasks - prevCount) / prevCount) * 100) : 0;
      }

      // ── TIME ENTRIES ───────────────────────────────────────
      let totalHoursLogged = 0, billableHours = 0, utilizationPercent = 0;
      if (hasTasks || hasDelivery) {
        const { data: entries = [] } = await supabase.from('time_entries')
          .select('duration_minutes, is_billable')
          .gte('start_time', fromISO).lte('start_time', toISO)
          .not('end_time', 'is', null);
        const totalMin = entries.reduce((s, e) => s + (e.duration_minutes || 0), 0);
        const billMin = entries.filter(e => e.is_billable).reduce((s, e) => s + (e.duration_minutes || 0), 0);
        totalHoursLogged = Math.round((totalMin / 60) * 10) / 10;
        billableHours = Math.round((billMin / 60) * 10) / 10;
        utilizationPercent = totalMin > 0 ? Math.round((billMin / totalMin) * 100) : 0;
      }

      return {
        totalLeads, newLeads, totalDeals, activeDeals, totalRevenue, hotProspects,
        activeProjects, totalProjects, atRiskProjects,
        totalTasks, pendingTasks, overdueTasks, completedTasks,
        totalHoursLogged, billableHours, utilizationPercent,
        leadsTrend, dealsTrend, revenueTrend, tasksTrend,
      };
    },
  });

  return { kpis, isLoading: queryLoading || permLoading };
};
