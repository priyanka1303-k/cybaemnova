import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';
import { useAuth } from '@/contexts/AuthContext';

export type ModuleType = 'delivery' | 'sales' | 'hr' | 'general';

export interface TimeEntry {
  id: string;
  user_id: string;
  project_id: string | null;
  sprint_id?: string;
  story_id?: string;
  task_id?: string;
  start_time: string;
  end_time?: string;
  duration_minutes?: number;
  is_billable: boolean;
  hourly_rate?: number;
  cost_rate?: number;
  is_manual: boolean;
  manual_reason?: string;
  notes?: string;
  entry_date: string;
  approval_status: 'pending' | 'approved' | 'rejected';
  approved_by?: string;
  approved_at?: string;
  rejection_reason?: string;
  is_running: boolean;
  tenant_id?: string;
  module_type?: string;
  related_record_id?: string;
  related_record_name?: string;
  department?: string;
  created_at: string;
  updated_at: string;
  project?: { project_name: string };
  task?: { title: string };
  user?: { full_name: string };
  sprint?: { sprint_name: string };
  story?: { title: string };
}

export interface TimeEntryFilters {
  projectId?: string;
  userId?: string;
  dateFrom?: string;
  dateTo?: string;
  sprintId?: string;
  approvalStatus?: string;
  moduleType?: string;
  department?: string;
}

export const useTimeEntries = (filters?: TimeEntryFilters) => {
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
      if (filters?.dateFrom) query = query.gte('entry_date', filters.dateFrom);
      if (filters?.dateTo) query = query.lte('entry_date', filters.dateTo);
      if (filters?.sprintId) query = query.eq('sprint_id', filters.sprintId);
      if (filters?.approvalStatus) query = query.eq('approval_status', filters.approvalStatus as any);
      if (filters?.moduleType) query = query.eq('module_type', filters.moduleType);
      if (filters?.department) query = query.eq('department', filters.department);

      const { data, error } = await query;
      if (error) throw error;
      return data as unknown as TimeEntry[];
    },
    enabled: !!user,
  });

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
    refetchInterval: 30000,
  });

  const startTimer = useMutation({
    mutationFn: async (params: {
      project_id?: string;
      task_id?: string;
      sprint_id?: string;
      story_id?: string;
      is_billable?: boolean;
      notes?: string;
      hourly_rate?: number;
      cost_rate?: number;
      module_type?: string;
      related_record_id?: string;
      related_record_name?: string;
      department?: string;
    }) => {
      const { data, error } = await supabase
        .from('time_entries')
        .insert([{
          user_id: user!.id,
          project_id: params.project_id || null,
          task_id: params.task_id || null,
          sprint_id: params.sprint_id || null,
          story_id: params.story_id || null,
          start_time: new Date().toISOString(),
          is_billable: params.is_billable ?? true,
          is_running: true,
          notes: params.notes || null,
          entry_date: new Date().toISOString().split('T')[0],
          hourly_rate: params.hourly_rate || 0,
          cost_rate: params.cost_rate || 0,
          module_type: params.module_type || 'delivery',
          related_record_id: params.related_record_id || null,
          related_record_name: params.related_record_name || null,
          department: params.department || null,
        }] as any)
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

      // Fetch entry to detect runaway timers (forgotten/left running for many hours)
      const { data: existing } = await supabase
        .from('time_entries')
        .select('start_time, entry_date, user_id')
        .eq('id', id)
        .single();

      let endTime = now;
      let manualReason: string | null = null;
      let isManual = false;

      if (existing?.start_time) {
        const start = new Date(existing.start_time);
        const elapsedMs = now.getTime() - start.getTime();
        const EIGHT_HOURS_MS = 8 * 60 * 60 * 1000;

        // If timer was left running > 8h, cap at 8h and mark as manual with auto-reason
        if (elapsedMs > EIGHT_HOURS_MS) {
          endTime = new Date(start.getTime() + EIGHT_HOURS_MS);
          isManual = true;
          manualReason = `Auto-capped at 8h (timer left running for ${Math.round(elapsedMs / 3_600_000)}h)`;
        }

        // Also ensure end_time stays within the same calendar day as entry_date to avoid 24h-per-day guard
        if (existing.entry_date) {
          const dayEnd = new Date(`${existing.entry_date}T23:59:00`);
          if (endTime > dayEnd) endTime = dayEnd;
        }
      }

      const updates: Record<string, unknown> = {
        end_time: endTime.toISOString(),
        is_running: false,
      };
      if (isManual) {
        updates.is_manual = true;
        updates.manual_reason = manualReason;
      }

      const { data, error } = await supabase
        .from('time_entries')
        .update(updates)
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
      project_id?: string;
      task_id?: string;
      sprint_id?: string;
      story_id?: string;
      start_time: string;
      end_time: string;
      is_billable?: boolean;
      notes?: string;
      manual_reason?: string;
      hourly_rate?: number;
      cost_rate?: number;
      module_type?: string;
      related_record_id?: string;
      related_record_name?: string;
      department?: string;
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
          project_id: params.project_id || null,
          task_id: params.task_id || null,
          sprint_id: params.sprint_id || null,
          story_id: params.story_id || null,
          start_time: params.start_time,
          end_time: params.end_time,
          is_billable: params.is_billable ?? true,
          is_manual: true,
          manual_reason: params.manual_reason || null,
          notes: params.notes || null,
          is_running: false,
          entry_date: start.toISOString().split('T')[0],
          hourly_rate: params.hourly_rate || 0,
          cost_rate: params.cost_rate || 0,
          module_type: params.module_type || 'delivery',
          related_record_id: params.related_record_id || null,
          related_record_name: params.related_record_name || null,
          department: params.department || null,
        }] as any)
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

  const approveEntry = useMutation({
    mutationFn: async ({ id, action, reason }: { id: string; action: 'approved' | 'rejected'; reason?: string }) => {
      const { data, error } = await supabase
        .from('time_entries')
        .update({
          approval_status: action,
          approved_by: user!.id,
          approved_at: new Date().toISOString(),
          rejection_reason: action === 'rejected' ? reason : null,
        })
        .eq('id', id)
        .select()
        .single();
      if (error) throw error;
      return data;
    },
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ['time_entries'] });
      toast({ title: `Time entry ${variables.action}` });
    },
    onError: (error: Error) => {
      toast({ title: 'Failed to update approval', description: error.message, variant: 'destructive' });
    },
  });

  const totalMinutes = timeEntries.reduce((sum, e) => sum + (e.duration_minutes || 0), 0);
  const billableMinutes = timeEntries.filter(e => e.is_billable).reduce((sum, e) => sum + (e.duration_minutes || 0), 0);

  const stats = {
    totalHours: Math.round(totalMinutes / 60 * 10) / 10,
    billableHours: Math.round(billableMinutes / 60 * 10) / 10,
    nonBillableHours: Math.round((totalMinutes - billableMinutes) / 60 * 10) / 10,
    utilizationPercent: totalMinutes > 0 ? Math.round(billableMinutes / totalMinutes * 100) : 0,
  };

  return { timeEntries, isLoading, activeTimer, startTimer, stopTimer, createManualEntry, approveEntry, stats };
};
