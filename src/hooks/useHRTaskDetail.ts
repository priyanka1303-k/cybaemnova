import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { useTenant } from '@/contexts/TenantContext';
import { useToast } from '@/hooks/use-toast';

export interface HRSubtask {
  id: string;
  activity_id: string;
  title: string;
  description?: string;
  status: string;
  priority: string;
  assigned_to?: string;
  due_date?: string;
  estimated_hours?: number;
  completed_at?: string;
  sort_order?: number;
  created_at: string;
  updated_at: string;
  assignee?: { full_name: string };
}

export interface HRComment {
  id: string;
  activity_id: string;
  subtask_id?: string;
  user_id: string;
  content: string;
  is_edited?: boolean;
  edited_at?: string;
  created_at: string;
  user?: { full_name: string };
}

export interface HRAttachment {
  id: string;
  activity_id: string;
  file_name: string;
  file_url: string;
  file_type?: string;
  file_size?: number;
  uploaded_by?: string;
  created_at: string;
  uploader?: { full_name: string };
}

export interface HRTimelineEntry {
  id: string;
  activity_id: string;
  user_id: string;
  action_type: string;
  field_name?: string;
  old_value?: string;
  new_value?: string;
  metadata?: Record<string, unknown>;
  created_at: string;
  user?: { full_name: string };
}

export interface HRAssignment {
  id: string;
  activity_id: string;
  user_id: string;
  assigned_by?: string;
  created_at: string;
  user?: { full_name: string };
  assigner?: { full_name: string };
}

export interface HRTimeLog {
  id: string;
  activity_id: string;
  user_id: string;
  start_time: string;
  end_time?: string;
  duration_minutes?: number;
  notes?: string;
  created_at: string;
  user?: { full_name: string };
}

export const useHRTaskDetail = (activityId: string) => {
  const qc = useQueryClient();
  const { toast } = useToast();
  const { user } = useAuth();
  const { tenant } = useTenant();
  const tenantId = tenant?.id;

  // Subtasks
  const { data: subtasks = [], isLoading: subtasksLoading } = useQuery({
    queryKey: ['hr_subtasks', activityId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('hr_activity_subtasks')
        .select('*, assignee:profiles!hr_activity_subtasks_assigned_to_fkey(full_name)')
        .eq('activity_id', activityId)
        .order('sort_order', { ascending: true });
      if (error) throw error;
      return data as unknown as HRSubtask[];
    },
    enabled: !!activityId,
  });

  // Comments
  const { data: comments = [], isLoading: commentsLoading } = useQuery({
    queryKey: ['hr_comments', activityId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('hr_activity_comments')
        .select('*, user:profiles!hr_activity_comments_user_id_fkey(full_name)')
        .eq('activity_id', activityId)
        .order('created_at', { ascending: true });
      if (error) throw error;
      return data as unknown as HRComment[];
    },
    enabled: !!activityId,
  });

  // Attachments
  const { data: attachments = [], isLoading: attachmentsLoading } = useQuery({
    queryKey: ['hr_attachments', activityId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('hr_activity_attachments')
        .select('*, uploader:profiles!hr_activity_attachments_uploaded_by_fkey(full_name)')
        .eq('activity_id', activityId)
        .order('created_at', { ascending: false });
      if (error) throw error;
      return data as unknown as HRAttachment[];
    },
    enabled: !!activityId,
  });

  // Timeline
  const { data: timeline = [], isLoading: timelineLoading } = useQuery({
    queryKey: ['hr_timeline', activityId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('hr_activity_timeline')
        .select('*, user:profiles!hr_activity_timeline_user_id_fkey(full_name)')
        .eq('activity_id', activityId)
        .order('created_at', { ascending: false })
        .limit(50);
      if (error) throw error;
      return data as unknown as HRTimelineEntry[];
    },
    enabled: !!activityId,
  });

  // Assignments
  const { data: assignments = [] } = useQuery({
    queryKey: ['hr_assignments', activityId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('hr_activity_assignments')
        .select('*, user:profiles!hr_activity_assignments_user_id_fkey(full_name), assigner:profiles!hr_activity_assignments_assigned_by_fkey(full_name)')
        .eq('activity_id', activityId);
      if (error) throw error;
      return data as unknown as HRAssignment[];
    },
    enabled: !!activityId,
  });

  // Time logs
  const { data: timeLogs = [] } = useQuery({
    queryKey: ['hr_time_logs', activityId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('hr_activity_time_logs')
        .select('*, user:profiles!hr_activity_time_logs_user_id_fkey(full_name)')
        .eq('activity_id', activityId)
        .order('start_time', { ascending: false });
      if (error) throw error;
      return data as unknown as HRTimeLog[];
    },
    enabled: !!activityId,
  });

  const invalidateAll = () => {
    qc.invalidateQueries({ queryKey: ['hr_subtasks', activityId] });
    qc.invalidateQueries({ queryKey: ['hr_comments', activityId] });
    qc.invalidateQueries({ queryKey: ['hr_attachments', activityId] });
    qc.invalidateQueries({ queryKey: ['hr_timeline', activityId] });
    qc.invalidateQueries({ queryKey: ['hr_assignments', activityId] });
    qc.invalidateQueries({ queryKey: ['hr_time_logs', activityId] });
  };

  // Log timeline entry helper
  const logTimeline = async (action_type: string, field_name?: string, old_value?: string, new_value?: string) => {
    await supabase.from('hr_activity_timeline').insert([{
      activity_id: activityId,
      tenant_id: tenantId,
      user_id: user?.id,
      action_type,
      field_name,
      old_value,
      new_value,
    }] as any);
  };

  // Subtask mutations
  const createSubtask = useMutation({
    mutationFn: async (sub: Partial<HRSubtask>) => {
      const { error } = await supabase.from('hr_activity_subtasks').insert([{
        activity_id: activityId,
        tenant_id: tenantId,
        title: sub.title || '',
        description: sub.description,
        assigned_to: sub.assigned_to || null,
        priority: sub.priority || 'medium',
        due_date: sub.due_date || null,
        estimated_hours: sub.estimated_hours || null,
        status: 'pending',
        created_by: user?.id,
      }] as any);
      if (error) throw error;
      await logTimeline('subtask_created', 'subtask', undefined, sub.title);
    },
    onSuccess: () => { invalidateAll(); toast({ title: 'Subtask created' }); },
    onError: (e: Error) => toast({ title: 'Error', description: e.message, variant: 'destructive' }),
  });

  const updateSubtask = useMutation({
    mutationFn: async ({ id, ...updates }: Partial<HRSubtask> & { id: string }) => {
      const updateData: Record<string, unknown> = { ...updates, updated_at: new Date().toISOString() };
      if (updates.status === 'completed') updateData.completed_at = new Date().toISOString();
      const { error } = await supabase.from('hr_activity_subtasks').update(updateData as any).eq('id', id);
      if (error) throw error;
      if (updates.status) await logTimeline('subtask_status_changed', 'status', undefined, updates.status);
    },
    onSuccess: () => { invalidateAll(); toast({ title: 'Subtask updated' }); },
    onError: (e: Error) => toast({ title: 'Error', description: e.message, variant: 'destructive' }),
  });

  const deleteSubtask = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from('hr_activity_subtasks').delete().eq('id', id);
      if (error) throw error;
      await logTimeline('subtask_deleted');
    },
    onSuccess: () => { invalidateAll(); toast({ title: 'Subtask deleted' }); },
  });

  // Comment mutations
  const addComment = useMutation({
    mutationFn: async (content: string) => {
      const { error } = await supabase.from('hr_activity_comments').insert([{
        activity_id: activityId,
        tenant_id: tenantId,
        user_id: user?.id,
        content,
      }] as any);
      if (error) throw error;
      await logTimeline('comment_added');
    },
    onSuccess: () => { invalidateAll(); },
    onError: (e: Error) => toast({ title: 'Error', description: e.message, variant: 'destructive' }),
  });

  const deleteComment = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from('hr_activity_comments').delete().eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['hr_comments', activityId] }); toast({ title: 'Comment deleted' }); },
  });

  // Attachment mutations
  const uploadAttachment = useMutation({
    mutationFn: async (file: File) => {
      const filePath = `${tenantId}/${activityId}/${Date.now()}_${file.name}`;
      const { error: uploadError } = await supabase.storage.from('hr-attachments').upload(filePath, file);
      if (uploadError) throw uploadError;
      const { data: urlData } = supabase.storage.from('hr-attachments').getPublicUrl(filePath);
      const { error } = await supabase.from('hr_activity_attachments').insert([{
        activity_id: activityId,
        tenant_id: tenantId,
        file_name: file.name,
        file_url: urlData.publicUrl,
        file_type: file.type,
        file_size: file.size,
        uploaded_by: user?.id,
      }] as any);
      if (error) throw error;
      await logTimeline('attachment_added', 'file', undefined, file.name);
    },
    onSuccess: () => { invalidateAll(); toast({ title: 'File uploaded' }); },
    onError: (e: Error) => toast({ title: 'Upload failed', description: e.message, variant: 'destructive' }),
  });

  const deleteAttachment = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from('hr_activity_attachments').delete().eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => { invalidateAll(); toast({ title: 'Attachment removed' }); },
  });

  // Assignment mutations
  const addAssignment = useMutation({
    mutationFn: async (userId: string) => {
      const { error } = await supabase.from('hr_activity_assignments').insert([{
        activity_id: activityId,
        user_id: userId,
        tenant_id: tenantId,
        assigned_by: user?.id,
      }] as any);
      if (error) throw error;
      await logTimeline('user_assigned', 'assigned_to', undefined, userId);
    },
    onSuccess: () => { invalidateAll(); toast({ title: 'User assigned' }); },
    onError: (e: Error) => toast({ title: 'Error', description: e.message, variant: 'destructive' }),
  });

  const removeAssignment = useMutation({
    mutationFn: async (assignmentId: string) => {
      const { error } = await supabase.from('hr_activity_assignments').delete().eq('id', assignmentId);
      if (error) throw error;
      await logTimeline('user_unassigned');
    },
    onSuccess: () => { invalidateAll(); toast({ title: 'Assignment removed' }); },
  });

  // Manual time log
  const addManualTimeLog = useMutation({
    mutationFn: async ({ duration_minutes, notes }: { duration_minutes: number; notes?: string }) => {
      const now = new Date();
      const start = new Date(now.getTime() - duration_minutes * 60000);
      const { error } = await supabase.from('hr_activity_time_logs').insert([{
        activity_id: activityId,
        tenant_id: tenantId,
        user_id: user?.id,
        start_time: start.toISOString(),
        end_time: now.toISOString(),
        duration_minutes,
        notes,
      }] as any);
      if (error) throw error;
      // Update total time
      const { data: activity } = await supabase.from('hr_activities').select('time_spent_minutes').eq('id', activityId).single();
      const newTotal = (activity?.time_spent_minutes || 0) + duration_minutes;
      await supabase.from('hr_activities').update({ time_spent_minutes: newTotal, updated_at: now.toISOString() } as any).eq('id', activityId);
      await logTimeline('time_logged', 'duration', undefined, `${duration_minutes}m`);
    },
    onSuccess: () => { invalidateAll(); qc.invalidateQueries({ queryKey: ['hr_activities'] }); toast({ title: 'Time logged' }); },
    onError: (e: Error) => toast({ title: 'Error', description: e.message, variant: 'destructive' }),
  });

  // Computed
  const subtaskProgress = subtasks.length > 0
    ? Math.round((subtasks.filter(s => s.status === 'completed').length / subtasks.length) * 100)
    : 0;

  const totalLoggedMinutes = timeLogs.reduce((sum, l) => sum + (l.duration_minutes || 0), 0);

  return {
    subtasks, subtasksLoading,
    comments, commentsLoading,
    attachments, attachmentsLoading,
    timeline, timelineLoading,
    assignments,
    timeLogs,
    subtaskProgress,
    totalLoggedMinutes,
    createSubtask, updateSubtask, deleteSubtask,
    addComment, deleteComment,
    uploadAttachment, deleteAttachment,
    addAssignment, removeAssignment,
    addManualTimeLog,
  };
};
