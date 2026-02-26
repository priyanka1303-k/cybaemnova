import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';

export interface SprintBurndownLive {
  sprint_id: string;
  tenant_id: string;
  project_id: string;
  sprint_name: string;
  start_date: string;
  end_date: string;
  sprint_status: string;
  total_points: number;
  completed_points: number;
  remaining_points: number;
  total_stories: number;
  completed_stories: number;
  in_progress_stories: number;
  review_stories: number;
  blocked_stories: number;
  completion_percent: number;
  total_days: number;
  elapsed_days: number;
  remaining_days: number;
}

export interface BurndownDaily {
  id: string;
  sprint_id: string;
  snapshot_date: string;
  total_points: number;
  completed_points: number;
  remaining_points: number;
  ideal_remaining: number;
  stories_total: number;
  stories_done: number;
  time_logged_minutes: number;
}

export const useSprintBurndown = (sprintId?: string, projectId?: string) => {
  const { user } = useAuth();

  // Live burndown from view
  const { data: liveBurndown, isLoading: liveLoading } = useQuery({
    queryKey: ['sprint_burndown_live', sprintId, projectId],
    queryFn: async () => {
      let query = supabase
        .from('v_sprint_burndown')
        .select('*');

      if (sprintId) query = query.eq('sprint_id', sprintId);
      if (projectId) query = query.eq('project_id', projectId);

      const { data, error } = await query;
      if (error) throw error;
      return data as unknown as SprintBurndownLive[];
    },
    enabled: !!user && !!(sprintId || projectId),
    refetchInterval: 60000,
  });

  // Historical daily snapshots
  const { data: dailySnapshots = [], isLoading: dailyLoading } = useQuery({
    queryKey: ['sprint_burndown_daily', sprintId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('sprint_burndown_daily')
        .select('*')
        .eq('sprint_id', sprintId!)
        .order('snapshot_date', { ascending: true });

      if (error) throw error;
      return data as unknown as BurndownDaily[];
    },
    enabled: !!user && !!sprintId,
  });

  // Generate ideal burndown line for charting
  const generateBurndownChart = (burndown?: SprintBurndownLive) => {
    if (!burndown) return [];

    const totalDays = burndown.total_days || 1;
    const totalPoints = burndown.total_points;
    const pointsPerDay = totalPoints / totalDays;
    const startDate = new Date(burndown.start_date);

    const chartData = [];
    for (let i = 0; i <= totalDays; i++) {
      const date = new Date(startDate);
      date.setDate(date.getDate() + i);
      const dateStr = date.toISOString().split('T')[0];

      const idealRemaining = Math.max(0, totalPoints - pointsPerDay * i);
      const snapshot = dailySnapshots.find(s => s.snapshot_date === dateStr);

      chartData.push({
        date: dateStr,
        day: i,
        ideal: Math.round(idealRemaining * 10) / 10,
        actual: snapshot ? Number(snapshot.remaining_points) : (i <= burndown.elapsed_days ? undefined : null),
        completed: snapshot ? Number(snapshot.completed_points) : undefined,
      });
    }

    // Add today's live data if no snapshot exists
    const todayStr = new Date().toISOString().split('T')[0];
    const todayIdx = chartData.findIndex(d => d.date === todayStr);
    if (todayIdx >= 0 && chartData[todayIdx].actual === undefined) {
      chartData[todayIdx].actual = burndown.remaining_points;
      chartData[todayIdx].completed = burndown.completed_points;
    }

    return chartData;
  };

  const current = liveBurndown?.[0];
  const isBehindSchedule = current
    ? current.remaining_points > (current.total_points * (current.remaining_days / Math.max(current.total_days, 1)))
    : false;

  return {
    liveBurndown: current,
    allBurndowns: liveBurndown || [],
    dailySnapshots,
    chartData: generateBurndownChart(current),
    isBehindSchedule,
    isLoading: liveLoading || dailyLoading,
  };
};
