import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';
import { useAuth } from '@/contexts/AuthContext';

export interface TimeEntry {
  id: string;
  user_id: string;
  project_id: string;
  task_id?: string;
  start_time: string;
  end_time?: string;
  duration_minutes?: number;
  is_billable: boolean;
  is_manual: boolean;
  manual_reason?: string;
  notes?: string;
  is_running: boolean;
  tenant_id?: string;
  created_at: string;
  updated_at: string;
  project?: { project_name: string };
  task?: { title: string };
  user?: { full_name: string };
}

export const useTimeEntries = (filters?: {
  projectId?: string;
  userId?: string;
  dateFrom?: string;
  dateTo?: string;
}) => {
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const { user } = useAuth();

  const { data: timeEntries = [], isLoading } = useQuery({
    queryKey: ['time_entries', filters],
    queryFn: async () => {
      let query = supabase
        .from('time_entries')
        .select('*, project:projects(project_name), task:tasks(title), user:profiles!time_entries_user_id_fkey(full_name)')
        .order('start_time', { ascending: false });

      if (filters?.projectId) query = query.eq('project_id', filters.projectId);
      if (filters?.userId) query = query.eq('user_id', filters.userId);
      if (filters?.dateFrom) query = query.gte('start_time', filters.dateFrom);
      if (filters?.dateTo) query = query.lte('start_time', filters.dateTo);

      const { data, error } = await query;
      if (error) throw error;
      return data as unknown as TimeEntry[];
    },
    enabled: !!user,
  });

  // Get active timer for current user
  const { data: activeTimer } = useQuery({
    queryKey: ['active_timer', user?.id],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('time_entries')
        .select('*, project:projects(project_name), task:tasks(title)')
        .eq('user_id', user!.id)
        .eq('is_running', true)
        .maybeSingle();
      if (error) throw error;
      return data as unknown as TimeEntry | null;
    },
    enabled: !!user,
    refetchInterval: 30000, // Refresh every 30s
  });

  const startTimer = useMutation({
    mutationFn: async (params: { project_id: string; task_id?: string; is_billable?: boolean; notes?: string }) => {
      const { data, error } = await supabase
        .from('time_entries')
        .insert([{
          user_id: user!.id,
          project_id: params.project_id,
          task_id: params.task_id || null,
          start_time: new Date().toISOString(),
          is_billable: params.is_billable ?? true,
          is_running: true,
          notes: params.notes || null,
        }])
        .select()
        .single();
      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['time_entries'] });
      queryClient.invalidateQueries({ queryKey: ['active_timer'] });
      toast({ title: 'Timer started' });
    },
    onError: (error: Error) => {
      toast({ title: 'Failed to start timer', description: error.message, variant: 'destructive' });
    },
  });

  const stopTimer = useMutation({
    mutationFn: async (id: string) => {
      const now = new Date();
      // Get the entry to calculate duration
      const { data: entry } = await supabase
        .from('time_entries')
        .select('start_time')
        .eq('id', id)
        .single();
      
      if (!entry) throw new Error('Time entry not found');
      
      const startTime = new Date(entry.start_time);
      const durationMinutes = Math.round((now.getTime() - startTime.getTime()) / 60000);

      const { data, error } = await supabase
        .from('time_entries')
        .update({
          end_time: now.toISOString(),
          duration_minutes: durationMinutes,
          is_running: false,
        })
        .eq('id', id)
        .select()
        .single();
      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['time_entries'] });
      queryClient.invalidateQueries({ queryKey: ['active_timer'] });
      toast({ title: 'Timer stopped' });
    },
    onError: (error: Error) => {
      toast({ title: 'Failed to stop timer', description: error.message, variant: 'destructive' });
    },
  });

  const createManualEntry = useMutation({
    mutationFn: async (params: {
      project_id: string;
      task_id?: string;
      start_time: string;
      end_time: string;
      is_billable?: boolean;
      notes?: string;
      manual_reason?: string;
    }) => {
      const start = new Date(params.start_time);
      const end = new Date(params.end_time);
      const durationMinutes = Math.round((end.getTime() - start.getTime()) / 60000);

      if (durationMinutes > 480 && !params.manual_reason) {
        throw new Error('Manual entries over 8 hours require a reason');
      }

      const { data, error } = await supabase
        .from('time_entries')
        .insert([{
          user_id: user!.id,
          project_id: params.project_id,
          task_id: params.task_id || null,
          start_time: params.start_time,
          end_time: params.end_time,
          duration_minutes: durationMinutes,
          is_billable: params.is_billable ?? true,
          is_manual: true,
          manual_reason: params.manual_reason || null,
          notes: params.notes || null,
          is_running: false,
        }])
        .select()
        .single();
      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['time_entries'] });
      toast({ title: 'Time entry added' });
    },
    onError: (error: Error) => {
      toast({ title: 'Failed to add time entry', description: error.message, variant: 'destructive' });
    },
  });

  // Compute stats
  const totalMinutes = timeEntries.reduce((sum, e) => sum + (e.duration_minutes || 0), 0);
  const billableMinutes = timeEntries.filter(e => e.is_billable).reduce((sum, e) => sum + (e.duration_minutes || 0), 0);

  const stats = {
    totalHours: Math.round(totalMinutes / 60 * 10) / 10,
    billableHours: Math.round(billableMinutes / 60 * 10) / 10,
    nonBillableHours: Math.round((totalMinutes - billableMinutes) / 60 * 10) / 10,
    utilizationPercent: totalMinutes > 0 ? Math.round(billableMinutes / totalMinutes * 100) : 0,
  };

  return { timeEntries, isLoading, activeTimer, startTimer, stopTimer, createManualEntry, stats };
};
