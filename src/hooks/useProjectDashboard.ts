import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';

export interface ProjectDashboardData {
  totalTasks: number;
  completedTasks: number;
  overdueTasks: number;
  inProgressTasks: number;
  openTasks: number;
  taskCompletionPercent: number;
  totalTimeMinutes: number;
  billableTimeMinutes: number;
  utilizationPercent: number;
  teamMembers: { id: string; full_name: string; taskCount: number }[];
  slaCompliance: number;
  hasSlaBreaches: boolean;
}

export const useProjectDashboard = (projectId?: string) => {
  const { user } = useAuth();

  const { data, isLoading } = useQuery({
    queryKey: ['project_dashboard', projectId],
    queryFn: async (): Promise<ProjectDashboardData> => {
      if (!projectId) throw new Error('No project ID');

      // Fetch tasks
      const { data: tasks = [] } = await supabase
        .from('tasks')
        .select('id, status, due_date, owner_id, owner:profiles!tasks_owner_id_fkey(full_name)')
        .eq('project_id', projectId)
        .is('parent_task_id', null);

      // Fetch time entries
      const { data: timeEntries = [] } = await supabase
        .from('time_entries')
        .select('duration_minutes, is_billable, user_id')
        .eq('project_id', projectId)
        .not('end_time', 'is', null);

      // Fetch SLA
      const { data: project } = await supabase
        .from('projects')
        .select('deal_id')
        .eq('id', projectId)
        .single();

      let slaCompliance = 100;
      let hasSlaBreaches = false;

      if (project?.deal_id) {
        const { data: sla } = await supabase
          .from('delivery_sla')
          .select('sla_status, deadline')
          .eq('closure_id', project.deal_id)
          .maybeSingle();

        if (sla) {
          const slaStatus = sla.sla_status as string;
          if (slaStatus === 'breached' || slaStatus === 'delayed') {
            slaCompliance = slaStatus === 'breached' ? 0 : 50;
            hasSlaBreaches = true;
          } else if (sla.deadline && new Date(sla.deadline) < new Date()) {
            slaCompliance = 50;
            hasSlaBreaches = true;
          }
        }
      }

      const now = new Date();
      const totalTasks = tasks.length;
      const completedTasks = tasks.filter((t: any) => t.status === 'done').length;
      const overdueTasks = tasks.filter((t: any) => t.status === 'overdue' || (t.due_date && new Date(t.due_date) < now && t.status !== 'done' && t.status !== 'cancelled')).length;
      const inProgressTasks = tasks.filter((t: any) => t.status === 'in_progress').length;
      const openTasks = tasks.filter((t: any) => t.status === 'open').length;
      const taskCompletionPercent = totalTasks > 0 ? Math.round((completedTasks / totalTasks) * 100) : 0;

      const totalTimeMinutes = timeEntries.reduce((sum: number, e: any) => sum + (e.duration_minutes || 0), 0);
      const billableTimeMinutes = timeEntries.filter((e: any) => e.is_billable).reduce((sum: number, e: any) => sum + (e.duration_minutes || 0), 0);
      const utilizationPercent = totalTimeMinutes > 0 ? Math.round((billableTimeMinutes / totalTimeMinutes) * 100) : 0;

      // Team members
      const memberMap = new Map<string, { id: string; full_name: string; taskCount: number }>();
      tasks.forEach((t: any) => {
        if (t.owner_id) {
          const existing = memberMap.get(t.owner_id);
          if (existing) {
            existing.taskCount++;
          } else {
            memberMap.set(t.owner_id, {
              id: t.owner_id,
              full_name: (t.owner as any)?.full_name || 'Unknown',
              taskCount: 1,
            });
          }
        }
      });

      return {
        totalTasks,
        completedTasks,
        overdueTasks,
        inProgressTasks,
        openTasks,
        taskCompletionPercent,
        totalTimeMinutes,
        billableTimeMinutes,
        utilizationPercent,
        teamMembers: Array.from(memberMap.values()),
        slaCompliance,
        hasSlaBreaches,
      };
    },
    enabled: !!projectId && !!user,
    refetchInterval: 60000,
  });

  return { dashboard: data, isLoading };
};
