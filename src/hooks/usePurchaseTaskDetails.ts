import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/hooks/use-toast';

// ─── Comments ───
export interface PurchaseTaskComment {
  id: string;
  activity_id: string;
  user_id: string;
  content: string;
  is_edited: boolean;
  edited_at: string | null;
  created_at: string;
  user?: { full_name: string };
}

export const usePurchaseTaskComments = (activityId: string | null) => {
  const { user } = useAuth();
  const { toast } = useToast();
  const qc = useQueryClient();
  const key = ['purchase_task_comments', activityId];

  const query = useQuery({
    queryKey: key,
    queryFn: async () => {
      if (!activityId) return [];
      const { data, error } = await supabase
        .from('purchase_activity_comments')
        .select('*')
        .eq('activity_id', activityId)
        .order('created_at', { ascending: true });
      if (error) throw error;

      const userIds = [...new Set((data || []).map(c => c.user_id))];
      if (!userIds.length) return [] as PurchaseTaskComment[];
      const { data: profiles } = await supabase.from('profiles').select('id, full_name').in('id', userIds);
      const map = new Map((profiles || []).map(p => [p.id, p]));
      return (data || []).map(c => ({ ...c, user: map.get(c.user_id) || { full_name: 'Unknown' } })) as PurchaseTaskComment[];
    },
    enabled: !!activityId && !!user,
  });

  const addComment = useMutation({
    mutationFn: async (content: string) => {
      const { data: profile } = await supabase.from('profiles').select('tenant_id').eq('id', user!.id).single();
      const { error } = await supabase.from('purchase_activity_comments').insert({
        activity_id: activityId!,
        user_id: user!.id,
        content,
        tenant_id: profile?.tenant_id,
      } as any);
      if (error) throw error;
      // Log history
      await supabase.from('purchase_activity_history').insert({
        activity_id: activityId!, tenant_id: profile?.tenant_id,
        action: 'comment_added', new_value: content, performed_by: user!.id,
      } as any);
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: key }),
    onError: (e: Error) => toast({ title: 'Failed', description: e.message, variant: 'destructive' }),
  });

  const updateComment = useMutation({
    mutationFn: async ({ id, content }: { id: string; content: string }) => {
      const { error } = await supabase.from('purchase_activity_comments')
        .update({ content, is_edited: true, edited_at: new Date().toISOString() } as any).eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: key }),
    onError: (e: Error) => toast({ title: 'Failed', description: e.message, variant: 'destructive' }),
  });

  const deleteComment = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from('purchase_activity_comments').delete().eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => { qc.invalidateQueries({ queryKey: key }); toast({ title: 'Comment deleted' }); },
    onError: (e: Error) => toast({ title: 'Failed', description: e.message, variant: 'destructive' }),
  });

  return { comments: query.data || [], isLoading: query.isLoading, addComment, updateComment, deleteComment };
};

// ─── Subtasks ───
export interface PurchaseSubtask {
  id: string;
  activity_id: string;
  title: string;
  description: string | null;
  status: string;
  priority: string;
  assigned_to: string | null;
  due_date: string | null;
  completed_at: string | null;
  sort_order: number;
  created_at: string;
  assigned_user?: { full_name: string } | null;
}

export const usePurchaseSubtasks = (activityId: string | null) => {
  const { user } = useAuth();
  const { toast } = useToast();
  const qc = useQueryClient();
  const key = ['purchase_subtasks', activityId];

  const query = useQuery({
    queryKey: key,
    queryFn: async () => {
      if (!activityId) return [];
      const { data, error } = await supabase
        .from('purchase_activity_subtasks')
        .select('*, assigned_user:profiles!purchase_activity_subtasks_assigned_to_fkey(full_name)')
        .eq('activity_id', activityId)
        .order('sort_order', { ascending: true });
      if (error) throw error;
      return (data as unknown as PurchaseSubtask[]) || [];
    },
    enabled: !!activityId && !!user,
  });

  const create = useMutation({
    mutationFn: async (payload: Record<string, any>) => {
      const { data: profile } = await supabase.from('profiles').select('tenant_id').eq('id', user!.id).single();
      const { error } = await supabase.from('purchase_activity_subtasks').insert({
        ...payload, activity_id: activityId!, tenant_id: profile?.tenant_id, created_by: user!.id,
      } as any);
      if (error) throw error;
      await supabase.from('purchase_activity_history').insert({
        activity_id: activityId!, tenant_id: profile?.tenant_id,
        action: 'subtask_created', new_value: payload.title, performed_by: user!.id,
      } as any);
    },
    onSuccess: () => { qc.invalidateQueries({ queryKey: key }); toast({ title: 'Subtask created' }); },
    onError: (e: Error) => toast({ title: 'Failed', description: e.message, variant: 'destructive' }),
  });

  const update = useMutation({
    mutationFn: async ({ id, ...payload }: { id: string } & Record<string, any>) => {
      const { error } = await supabase.from('purchase_activity_subtasks')
        .update({ ...payload, updated_at: new Date().toISOString() } as any).eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: key }),
    onError: (e: Error) => toast({ title: 'Failed', description: e.message, variant: 'destructive' }),
  });

  const remove = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from('purchase_activity_subtasks').delete().eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => { qc.invalidateQueries({ queryKey: key }); toast({ title: 'Subtask deleted' }); },
    onError: (e: Error) => toast({ title: 'Failed', description: e.message, variant: 'destructive' }),
  });

  return { subtasks: query.data || [], isLoading: query.isLoading, create, update, remove };
};

// ─── Attachments ───
export interface PurchaseAttachment {
  id: string;
  activity_id: string;
  file_name: string;
  file_url: string;
  file_type: string | null;
  file_size: number;
  uploaded_by: string | null;
  created_at: string;
  uploader?: { full_name: string } | null;
}

export const usePurchaseAttachments = (activityId: string | null) => {
  const { user } = useAuth();
  const { toast } = useToast();
  const qc = useQueryClient();
  const key = ['purchase_attachments', activityId];

  const query = useQuery({
    queryKey: key,
    queryFn: async () => {
      if (!activityId) return [];
      const { data, error } = await supabase
        .from('purchase_activity_attachments')
        .select('*, uploader:profiles!purchase_activity_attachments_uploaded_by_fkey(full_name)')
        .eq('activity_id', activityId)
        .order('created_at', { ascending: false });
      if (error) throw error;
      return (data as unknown as PurchaseAttachment[]) || [];
    },
    enabled: !!activityId && !!user,
  });

  const upload = useMutation({
    mutationFn: async (file: File) => {
      const { data: profile } = await supabase.from('profiles').select('tenant_id').eq('id', user!.id).single();
      const filePath = `${profile?.tenant_id || 'global'}/${activityId}/${Date.now()}-${file.name}`;
      const { error: uploadErr } = await supabase.storage.from('purchase-attachments').upload(filePath, file);
      if (uploadErr) throw uploadErr;
      const { data: urlData } = supabase.storage.from('purchase-attachments').getPublicUrl(filePath);
      const { error } = await supabase.from('purchase_activity_attachments').insert({
        activity_id: activityId!, tenant_id: profile?.tenant_id,
        file_name: file.name, file_url: urlData.publicUrl,
        file_type: file.type, file_size: file.size, uploaded_by: user!.id,
      } as any);
      if (error) throw error;
      await supabase.from('purchase_activity_history').insert({
        activity_id: activityId!, tenant_id: profile?.tenant_id,
        action: 'attachment_uploaded', new_value: file.name, performed_by: user!.id,
      } as any);
    },
    onSuccess: () => { qc.invalidateQueries({ queryKey: key }); toast({ title: 'File uploaded' }); },
    onError: (e: Error) => toast({ title: 'Upload failed', description: e.message, variant: 'destructive' }),
  });

  const remove = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from('purchase_activity_attachments').delete().eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => { qc.invalidateQueries({ queryKey: key }); toast({ title: 'Attachment deleted' }); },
    onError: (e: Error) => toast({ title: 'Failed', description: e.message, variant: 'destructive' }),
  });

  return { attachments: query.data || [], isLoading: query.isLoading, upload, remove };
};

// ─── Activity History ───
export interface PurchaseActivityHistoryEntry {
  id: string;
  activity_id: string;
  action: string;
  field_changed: string | null;
  old_value: string | null;
  new_value: string | null;
  performed_by: string | null;
  created_at: string;
  performer?: { full_name: string } | null;
}

export const usePurchaseActivityHistory = (activityId: string | null) => {
  const { user } = useAuth();
  return useQuery({
    queryKey: ['purchase_activity_history', activityId],
    queryFn: async () => {
      if (!activityId) return [];
      const { data, error } = await supabase
        .from('purchase_activity_history')
        .select('*, performer:profiles!purchase_activity_history_performed_by_fkey(full_name)')
        .eq('activity_id', activityId)
        .order('created_at', { ascending: false });
      if (error) throw error;
      return (data as unknown as PurchaseActivityHistoryEntry[]) || [];
    },
    enabled: !!activityId && !!user,
  });
};
