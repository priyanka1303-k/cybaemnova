import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';

export interface SprintVelocity {
  sprint_id: string;
  tenant_id: string;
  project_id: string;
  sprint_name: string;
  sprint_status: string;
  start_date: string;
  end_date: string;
  velocity: number;
  committed_points: number;
  total_stories: number;
  completed_stories: number;
  spillover_stories: number;
  spillover_points: number;
}

export const useSprintVelocity = (projectId?: string) => {
  const { user } = useAuth();

  const { data: velocityData = [], isLoading } = useQuery({
    queryKey: ['sprint_velocity', projectId],
    queryFn: async () => {
      let query = supabase
        .from('v_sprint_velocity')
        .select('*')
        .order('start_date', { ascending: true });

      if (projectId) query = query.eq('project_id', projectId);

      const { data, error } = await query;
      if (error) throw error;
      return data as unknown as SprintVelocity[];
    },
    enabled: !!user,
  });

  const avgVelocity = velocityData.length > 0
    ? Math.round(velocityData.reduce((s, v) => s + v.velocity, 0) / velocityData.length)
    : 0;

  // Last 5 sprints for trend
  const recentVelocity = velocityData.slice(-5);

  return { velocityData, recentVelocity, avgVelocity, isLoading };
};
