import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';

export interface DeliveryKPIs {
  activeProjects: number;
  atRiskProjects: number;
  delayedProjects: number;
  completedProjects: number;
  totalTasks: number;
  overdueTasks: number;
  slaCompliancePercent: number;
  teamUtilizationPercent: number;
  upcomingDeadlines: { id: string; project_name: string; end_date: string }[];
  statusDistribution: { status: string; count: number }[];
}

export const useDeliveryDashboard = (filters?: {
  managerId?: string;
  clientId?: string;
  status?: string;
}) => {
  const { user } = useAuth();

  const { data, isLoading } = useQuery({
    queryKey: ['delivery_dashboard', filters],
    queryFn: async (): Promise<DeliveryKPIs> => {
      // Fetch all projects
      let projectQuery = supabase
        .from('projects')
        .select('id, project_name, status, end_date, project_manager_id, client_id, deal_id, budget');

      if (filters?.managerId) projectQuery = projectQuery.eq('project_manager_id', filters.managerId);
      if (filters?.clientId) projectQuery = projectQuery.eq('client_id', filters.clientId);
      if (filters?.status) projectQuery = projectQuery.eq('status', filters.status as any);

      const { data: projects = [] } = await projectQuery;

      const activeProjects = projects.filter((p: any) => p.status === 'active').length;
      const atRiskProjects = projects.filter((p: any) => p.status === 'at_risk').length;
      const delayedProjects = projects.filter((p: any) => p.status === 'delayed').length;
      const completedProjects = projects.filter((p: any) => p.status === 'completed').length;

      // Status distribution
      const statusMap = new Map<string, number>();
      projects.forEach((p: any) => {
        statusMap.set(p.status, (statusMap.get(p.status) || 0) + 1);
      });
      const statusDistribution = Array.from(statusMap.entries()).map(([status, count]) => ({ status, count }));

      // Upcoming deadlines
      const now = new Date();
      const twoWeeksLater = new Date(now.getTime() + 14 * 86400000);
      const upcomingDeadlines = projects
        .filter((p: any) => p.end_date && new Date(p.end_date) >= now && new Date(p.end_date) <= twoWeeksLater && p.status !== 'completed' && p.status !== 'cancelled')
        .map((p: any) => ({ id: p.id, project_name: p.project_name, end_date: p.end_date }))
        .sort((a: any, b: any) => new Date(a.end_date).getTime() - new Date(b.end_date).getTime());

      // Fetch tasks for all projects
      const projectIds = projects.map((p: any) => p.id);
      let totalTasks = 0;
      let overdueTasks = 0;

      if (projectIds.length > 0) {
        const { data: tasks = [] } = await supabase
          .from('tasks')
          .select('id, status, due_date')
          .in('project_id', projectIds)
          .is('parent_task_id', null);

        totalTasks = tasks.length;
        overdueTasks = tasks.filter((t: any) =>
          t.status === 'overdue' || (t.due_date && new Date(t.due_date) < now && t.status !== 'done' && t.status !== 'cancelled')
        ).length;
      }

      // SLA compliance
      const dealIds = projects.filter((p: any) => p.deal_id).map((p: any) => p.deal_id);
      let slaCompliancePercent = 100;
      if (dealIds.length > 0) {
        const { data: slas = [] } = await supabase
          .from('delivery_sla')
          .select('sla_status')
          .in('closure_id', dealIds);

        const totalSlas = slas.length;
        const breachedSlas = slas.filter((s: any) => s.sla_status === 'breached').length;
        slaCompliancePercent = totalSlas > 0 ? Math.round(((totalSlas - breachedSlas) / totalSlas) * 100) : 100;
      }

      // Time utilization
      let teamUtilizationPercent = 0;
      if (projectIds.length > 0) {
        const { data: timeEntries = [] } = await supabase
          .from('time_entries')
          .select('duration_minutes, is_billable')
          .in('project_id', projectIds)
          .not('end_time', 'is', null);

        const total = timeEntries.reduce((s: number, e: any) => s + (e.duration_minutes || 0), 0);
        const billable = timeEntries.filter((e: any) => e.is_billable).reduce((s: number, e: any) => s + (e.duration_minutes || 0), 0);
        teamUtilizationPercent = total > 0 ? Math.round((billable / total) * 100) : 0;
      }

      return {
        activeProjects,
        atRiskProjects,
        delayedProjects,
        completedProjects,
        totalTasks,
        overdueTasks,
        slaCompliancePercent,
        teamUtilizationPercent,
        upcomingDeadlines,
        statusDistribution,
      };
    },
    enabled: !!user,
    refetchInterval: 60000,
  });

  return { kpis: data, isLoading };
};
