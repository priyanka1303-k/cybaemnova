import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { useTenantFilter } from '@/hooks/useTenantFilter';
import { useDashboardFilter } from '@/contexts/DashboardFilterContext';
import { usePermissions } from '@/hooks/usePermissions';

export interface DashboardKPIs {
  // Sales
  totalLeads: number;
  newLeads: number;
  totalDeals: number;
  activeDeals: number;
  totalRevenue: number;
  hotProspects: number;
  // Delivery
  activeProjects: number;
  totalProjects: number;
  atRiskProjects: number;
  // Tasks
  totalTasks: number;
  pendingTasks: number;
  overdueTasks: number;
  completedTasks: number;
  // Time
  totalHoursLogged: number;
  billableHours: number;
  utilizationPercent: number;
}

export const useDashboardKPIs = () => {
  const { user, role } = useAuth();
  const { tenantId } = useTenantFilter();
  const { fromISO, toISO } = useDashboardFilter();
  const { isAdmin, dataScope, canAccessModule, isLoading: permissionsLoading } = usePermissions();

  // Pre-compute access flags so they're stable values in the query key
  const hasLeads = canAccessModule('leads');
  const hasDeals = canAccessModule('deals');
  const hasDelivery = canAccessModule('delivery');
  const hasTasks = canAccessModule('tasks');

  const { data: kpis, isLoading } = useQuery({
    queryKey: ['dashboard_kpis', tenantId, fromISO, toISO, role, dataScope, hasLeads, hasDeals, hasDelivery, hasTasks],
    enabled: !!user && !!tenantId && !permissionsLoading,
    refetchInterval: 60000,
    queryFn: async (): Promise<DashboardKPIs> => {
      const userId = user!.id;

      // ---- LEADS ----
      let totalLeads = 0;
      let newLeads = 0;
      if (hasLeads) {
        let q = supabase
          .from('leads')
          .select('id, call_status, created_at', { count: 'exact', head: false })
          .eq('tenant_id', tenantId!)
          .gte('created_at', fromISO)
          .lte('created_at', toISO);

        if (dataScope === 'own') {
          q = q.or(`created_by_user_id.eq.${userId},assigned_sales_executive_id.eq.${userId}`);
        }

        const { data: leads = [], count } = await q;
        totalLeads = count ?? leads.length;
        newLeads = leads.filter(l => l.call_status === 'new').length;
      }

      // ---- DEALS ----
      let totalDeals = 0;
      let activeDeals = 0;
      let totalRevenue = 0;
      if (hasDeals) {
        let q = supabase
          .from('closures')
          .select('id, payment_status, amount, created_at')
          .eq('tenant_id', tenantId!)
          .gte('created_at', fromISO)
          .lte('created_at', toISO);

        if (dataScope === 'own') {
          q = q.eq('sales_executive_id', userId);
        }

        const { data: deals = [] } = await q;
        totalDeals = deals.length;
        activeDeals = deals.filter(d => d.payment_status !== 'paid').length;
        totalRevenue = deals.reduce((sum, d) => sum + (d.amount || 0), 0);
      }

      // ---- PROSPECTS ----
      let hotProspects = 0;
      if (hasLeads) {
        const { data: prospects = [] } = await supabase
          .from('ai_prospects')
          .select('id, score')
          .eq('tenant_id', tenantId!)
          .gte('created_at', fromISO)
          .lte('created_at', toISO)
          .gte('score', 70);

        hotProspects = prospects.length;
      }

      // ---- PROJECTS ----
      let activeProjects = 0;
      let totalProjects = 0;
      let atRiskProjects = 0;
      if (hasDelivery) {
        let q = supabase
          .from('projects')
          .select('id, status')
          .eq('tenant_id', tenantId!);

        if (dataScope === 'own') {
          q = q.eq('project_manager_id', userId);
        }

        const { data: projects = [] } = await q;
        totalProjects = projects.length;
        activeProjects = projects.filter(p => p.status === 'active').length;
        atRiskProjects = projects.filter(p => p.status === 'at_risk' || p.status === 'delayed').length;
      }

      // ---- TASKS ----
      let totalTasks = 0;
      let pendingTasks = 0;
      let overdueTasks = 0;
      let completedTasks = 0;
      if (hasTasks) {
        let q = supabase
          .from('tasks')
          .select('id, status, due_date')
          .eq('tenant_id', tenantId!)
          .gte('created_at', fromISO)
          .lte('created_at', toISO);

        if (dataScope === 'own') {
          q = q.eq('owner_id', userId);
        }

        const { data: tasks = [] } = await q;
        totalTasks = tasks.length;
        pendingTasks = tasks.filter(t => t.status === 'open' || t.status === 'in_progress').length;
        completedTasks = tasks.filter(t => t.status === 'done').length;
        const now = new Date();
        overdueTasks = tasks.filter(t =>
          t.status === 'overdue' ||
          (t.due_date && new Date(t.due_date) < now && t.status !== 'done' && t.status !== 'cancelled')
        ).length;
      }

      // ---- TIME ENTRIES ----
      let totalHoursLogged = 0;
      let billableHours = 0;
      let utilizationPercent = 0;
      if (hasTasks || hasDelivery) {
        let q = supabase
          .from('time_entries')
          .select('duration_minutes, is_billable')
          .eq('tenant_id', tenantId!)
          .gte('start_time', fromISO)
          .lte('start_time', toISO)
          .not('end_time', 'is', null);

        if (dataScope === 'own') {
          q = q.eq('user_id', userId);
        }

        const { data: entries = [] } = await q;
        const totalMin = entries.reduce((s, e) => s + (e.duration_minutes || 0), 0);
        const billMin = entries.filter(e => e.is_billable).reduce((s, e) => s + (e.duration_minutes || 0), 0);
        totalHoursLogged = Math.round((totalMin / 60) * 10) / 10;
        billableHours = Math.round((billMin / 60) * 10) / 10;
        utilizationPercent = totalMin > 0 ? Math.round((billMin / totalMin) * 100) : 0;
      }

      return {
        totalLeads,
        newLeads,
        totalDeals,
        activeDeals,
        totalRevenue,
        hotProspects,
        activeProjects,
        totalProjects,
        atRiskProjects,
        totalTasks,
        pendingTasks,
        overdueTasks,
        completedTasks,
        totalHoursLogged,
        billableHours,
        utilizationPercent,
      };
    },
  });

  return { kpis, isLoading: isLoading || permissionsLoading };
};
