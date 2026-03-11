import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { useTenant } from '@/contexts/TenantContext';
import { useToast } from '@/hooks/use-toast';

export const HR_ACTIVITY_STATUSES = ['pending', 'in_progress', 'completed', 'on_hold'] as const;
export type HRActivityStatus = typeof HR_ACTIVITY_STATUSES[number];

export const HR_ACTIVITY_STATUS_LABELS: Record<HRActivityStatus, string> = {
  pending: 'Pending',
  in_progress: 'In Progress',
  completed: 'Completed',
  on_hold: 'On Hold',
};

export const HR_ACTIVITY_STATUS_COLORS: Record<HRActivityStatus, string> = {
  pending: 'bg-amber-100 text-amber-800 dark:bg-amber-900/30 dark:text-amber-300',
  in_progress: 'bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-300',
  completed: 'bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-300',
  on_hold: 'bg-gray-100 text-gray-800 dark:bg-gray-900/30 dark:text-gray-300',
};

export const HR_ACTIVITY_TYPES = [
  { value: 'general', label: 'General' },
  { value: 'schedule_interview', label: 'Schedule Interview' },
  { value: 'send_offer', label: 'Send Offer Letter' },
  { value: 'onboarding', label: 'Complete Onboarding' },
  { value: 'document_collection', label: 'Document Collection' },
  { value: 'background_check', label: 'Background Check' },
  { value: 'reference_check', label: 'Reference Check' },
  { value: 'exit_process', label: 'Exit Process' },
] as const;

export const HR_PRIORITY_OPTIONS = [
  { value: 'low', label: 'Low' },
  { value: 'medium', label: 'Medium' },
  { value: 'high', label: 'High' },
  { value: 'urgent', label: 'Urgent' },
] as const;

export interface HRActivity {
  id: string;
  tenant_id: string;
  title: string;
  description: string | null;
  activity_type: string;
  status: HRActivityStatus;
  priority: string;
  assigned_to: string | null;
  created_by: string | null;
  job_opening_id: string | null;
  candidate_id: string | null;
  due_date: string | null;
  started_at: string | null;
  completed_at: string | null;
  sla_hours: number;
  sla_breached: boolean;
  time_spent_minutes: number;
  is_timer_running: boolean;
  timer_started_at: string | null;
  remarks: string | null;
  created_at: string;
  updated_at: string;
  assigned_user?: { full_name: string } | null;
  creator?: { full_name: string } | null;
  job_opening?: { title: string } | null;
  candidate?: { full_name: string } | null;
}

export interface HRActivityTimeLog {
  id: string;
  activity_id: string;
  user_id: string;
  start_time: string;
  end_time: string | null;
  duration_minutes: number | null;
  notes: string | null;
  created_at: string;
  user?: { full_name: string } | null;
}

export const useHRActivities = (filters?: { status?: string; assignedTo?: string }) => {
  const { tenant } = useTenant();
  const tenantId = tenant?.id;
  const { user } = useAuth();
  const { toast } = useToast();
  const qc = useQueryClient();

  const query = useQuery({
    queryKey: ['hr_activities', tenantId, filters],
    queryFn: async () => {
      let q = supabase
        .from('hr_activities')
        .select('*, assigned_user:profiles!hr_activities_assigned_to_fkey(full_name), creator:profiles!hr_activities_created_by_fkey(full_name), job_opening:job_openings(title), candidate:hr_candidates(full_name)')
        .order('created_at', { ascending: false });
      if (filters?.status && filters.status !== 'all') q = q.eq('status', filters.status);
      if (filters?.assignedTo) q = q.eq('assigned_to', filters.assignedTo);
      const { data, error } = await q;
      if (error) throw error;
      return (data || []) as unknown as HRActivity[];
    },
    enabled: !!tenantId,
  });

  const create = useMutation({
    mutationFn: async (values: Record<string, any>) => {
      const { error } = await supabase.from('hr_activities').insert([{
        ...values,
        tenant_id: tenantId,
        created_by: user?.id,
      }] as any);
      if (error) throw error;
    },
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['hr_activities'] }); toast({ title: 'Activity created' }); },
    onError: (e: Error) => toast({ title: 'Error', description: e.message, variant: 'destructive' }),
  });

  const update = useMutation({
    mutationFn: async ({ id, ...values }: { id: string; [key: string]: any }) => {
      const updateData: any = { ...values, updated_at: new Date().toISOString() };
      if (values.status === 'in_progress' && !values.started_at) {
        updateData.started_at = new Date().toISOString();
      }
      if (values.status === 'completed') {
        updateData.completed_at = new Date().toISOString();
        updateData.is_timer_running = false;
        updateData.timer_started_at = null;
      }
      const { error } = await supabase.from('hr_activities').update(updateData as any).eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['hr_activities'] }); toast({ title: 'Activity updated' }); },
    onError: (e: Error) => toast({ title: 'Error', description: e.message, variant: 'destructive' }),
  });

  const startTimer = useMutation({
    mutationFn: async (activityId: string) => {
      const { error } = await supabase.from('hr_activities').update({
        is_timer_running: true,
        timer_started_at: new Date().toISOString(),
        status: 'in_progress',
        started_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      } as any).eq('id', activityId);
      if (error) throw error;
      // Create HR-specific time log entry
      await supabase.from('hr_activity_time_logs').insert([{
        tenant_id: tenantId,
        activity_id: activityId,
        user_id: user?.id,
        start_time: new Date().toISOString(),
      }] as any);
      // Also create master time_entries entry for cross-module tracking
      const { data: actData } = await supabase.from('hr_activities').select('title').eq('id', activityId).single();
      await supabase.from('time_entries').insert([{
        user_id: user?.id,
        start_time: new Date().toISOString(),
        is_billable: false,
        is_running: true,
        is_manual: false,
        entry_date: new Date().toISOString().split('T')[0],
        hourly_rate: 0,
        cost_rate: 0,
        module_type: 'hr',
        related_record_id: activityId,
        related_record_name: actData?.title || 'HR Task',
        notes: `[hr_task:${activityId}]`,
      }] as any);
    },
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['hr_activities'] }); qc.invalidateQueries({ queryKey: ['time_entries'] }); qc.invalidateQueries({ queryKey: ['active_timer'] }); toast({ title: 'Timer started' }); },
    onError: (e: Error) => toast({ title: 'Error', description: e.message, variant: 'destructive' }),
  });

  const stopTimer = useMutation({
    mutationFn: async (activity: HRActivity) => {
      const now = new Date();
      const started = activity.timer_started_at ? new Date(activity.timer_started_at) : now;
      const elapsed = Math.round((now.getTime() - started.getTime()) / 60000);
      const newTotal = (activity.time_spent_minutes || 0) + elapsed;

      const { error } = await supabase.from('hr_activities').update({
        is_timer_running: false,
        timer_started_at: null,
        time_spent_minutes: newTotal,
        updated_at: now.toISOString(),
      } as any).eq('id', activity.id);
      if (error) throw error;

      // Close open HR time log
      const { data: logs } = await supabase
        .from('hr_activity_time_logs')
        .select('id')
        .eq('activity_id', activity.id)
        .is('end_time', null)
        .order('start_time', { ascending: false })
        .limit(1);
      if (logs && logs.length > 0) {
        await supabase.from('hr_activity_time_logs').update({
          end_time: now.toISOString(),
          duration_minutes: elapsed,
        } as any).eq('id', logs[0].id);
      }

      // Close matching master time_entries entry
      const { data: masterEntries } = await supabase
        .from('time_entries')
        .select('id')
        .eq('related_record_id', activity.id)
        .eq('is_running', true)
        .eq('user_id', user!.id)
        .limit(1);
      if (masterEntries && masterEntries.length > 0) {
        await supabase.from('time_entries').update({
          end_time: now.toISOString(),
          is_running: false,
        } as any).eq('id', masterEntries[0].id);
      }
    },
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['hr_activities'] }); qc.invalidateQueries({ queryKey: ['time_entries'] }); qc.invalidateQueries({ queryKey: ['active_timer'] }); toast({ title: 'Timer stopped' }); },
    onError: (e: Error) => toast({ title: 'Error', description: e.message, variant: 'destructive' }),
  });

  const remove = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from('hr_activities').delete().eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['hr_activities'] }); toast({ title: 'Activity deleted' }); },
    onError: (e: Error) => toast({ title: 'Error', description: e.message, variant: 'destructive' }),
  });

  return { ...query, create, update, startTimer, stopTimer, remove };
};

export const useTeamMembers = () => {
  const { tenant } = useTenant();
  return useQuery({
    queryKey: ['team_members', tenant?.id],
    queryFn: async () => {
      const { data, error } = await supabase.from('profiles').select('id, full_name').eq('tenant_id', tenant!.id);
      if (error) throw error;
      return data || [];
    },
    enabled: !!tenant?.id,
  });
};
