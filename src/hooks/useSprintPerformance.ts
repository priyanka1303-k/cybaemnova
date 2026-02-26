import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';

export interface SprintPerformance {
  sprint_id: string;
  tenant_id: string;
  project_id: string;
  sprint_name: string;
  sprint_status: string;
  start_date: string;
  end_date: string;
  project_name: string;
  remaining_points: number;
  completed_points: number;
  total_points: number;
  total_stories: number;
  completed_stories: number;
  in_progress_stories: number;
  total_time_minutes: number;
  billable_time_minutes: number;
}

export const useSprintPerformance = (projectId?: string, sprintId?: string) => {
  const { user } = useAuth();

  const { data: performance = [], isLoading } = useQuery({
    queryKey: ['sprint_performance', projectId, sprintId],
    queryFn: async () => {
      let query = supabase
        .from('v_sprint_performance')
        .select('*')
        .order('start_date', { ascending: false });

      if (projectId) query = query.eq('project_id', projectId);
      if (sprintId) query = query.eq('sprint_id', sprintId);

      const { data, error } = await query;
      if (error) throw error;
      return data as unknown as SprintPerformance[];
    },
    enabled: !!user,
  });

  return { performance, isLoading };
};
