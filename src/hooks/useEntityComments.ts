import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';
import { useAuth } from '@/contexts/AuthContext';
import { notifyByRoles } from '@/lib/moduleNotifications';
import { fireNotificationEmail } from '@/lib/notificationEmail';

export interface EntityComment {
  id: string;
  entity_type: 'lead' | 'prospect';
  entity_id: string;
  user_id: string;
  content: string;
  is_edited: boolean;
  edited_at: string | null;
  tenant_id: string | null;
  created_at: string;
  updated_at: string;
  user?: { full_name: string };
}

export const useEntityComments = (entityType: 'lead' | 'prospect', entityId: string) => {
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const { user, role } = useAuth();
  const isAdmin = role === 'admin' || role === 'tenant_admin' || role === 'branch_manager' || role === 'sales_manager';

  const queryKey = ['entity_comments', entityType, entityId];

  const { data: comments = [], isLoading } = useQuery({
    queryKey,
    queryFn: async () => {
      const { data, error } = await supabase
        .from('entity_comments')
        .select('*')
        .eq('entity_type', entityType)
        .eq('entity_id', entityId)
        .order('created_at', { ascending: true });

      if (error) throw error;

      // Fetch user names
      const userIds = [...new Set((data || []).map(c => c.user_id))];
      if (userIds.length === 0) return [] as EntityComment[];

      const { data: profiles } = await supabase
        .from('profiles')
        .select('id, full_name')
        .in('id', userIds);

      const profileMap = new Map((profiles || []).map(p => [p.id, p]));

      return (data || []).map(c => ({
        ...c,
        entity_type: c.entity_type as 'lead' | 'prospect',
        user: profileMap.get(c.user_id) || { full_name: 'Unknown' },
      })) as EntityComment[];
    },
    enabled: !!entityId,
  });

  const addComment = useMutation({
    mutationFn: async (content: string) => {
      const { data: profile } = await supabase
        .from('profiles')
        .select('tenant_id')
        .eq('id', user!.id)
        .single();

      const { data, error } = await supabase
        .from('entity_comments')
        .insert({
          entity_type: entityType,
          entity_id: entityId,
          user_id: user!.id,
          content,
          tenant_id: profile?.tenant_id || null,
        })
        .select()
        .single();

      if (error) throw error;
      return data;
    },
    onSuccess: async () => {
      queryClient.invalidateQueries({ queryKey });

      // Notify assigned users and admins about the new comment
      try {
        if (entityType === 'lead') {
          const { data: lead } = await supabase.from('leads').select('business_name, sales_executive_id, created_by_user_id, tenant_id').eq('id', entityId).single();
          const additionalIds = [lead?.sales_executive_id, lead?.created_by_user_id].filter(id => id && id !== user?.id);
          notifyByRoles({
            roles: ['admin', 'tenant_admin', 'sales_manager'],
            additionalUserIds: additionalIds,
            eventType: 'lead_comment_added',
            title: '💬 New Comment on Lead',
            message: `A comment was added to lead "${lead?.business_name || 'Unknown'}".`,
            module: 'leads',
            entityId,
            entityType: 'lead',
            tenantId: lead?.tenant_id || undefined,
          });
        } else if (entityType === 'prospect') {
          const { data: prospect } = await supabase.from('ai_prospects' as any).select('company_name, assigned_to, created_by, tenant_id').eq('id', entityId).single() as any;
          const additionalIds = [prospect?.assigned_to, prospect?.created_by].filter((id: string) => id && id !== user?.id);
          notifyByRoles({
            roles: ['admin', 'tenant_admin', 'sales_manager'],
            additionalUserIds: additionalIds,
            eventType: 'prospect_comment_added',
            title: '💬 New Comment on Prospect',
            message: `A comment was added to prospect "${prospect?.company_name || 'Unknown'}".`,
            module: 'prospects',
            entityId,
            entityType: 'prospect',
            tenantId: prospect?.tenant_id || undefined,
          });
        }
      } catch (err) {
        console.error('Comment notification error:', err);
      }
    },
    onError: (error: Error) => {
      toast({ title: 'Failed to add comment', description: error.message, variant: 'destructive' });
    },
  });

  const updateComment = useMutation({
    mutationFn: async ({ id, content }: { id: string; content: string }) => {
      const { data, error } = await supabase
        .from('entity_comments')
        .update({ content, is_edited: true, edited_at: new Date().toISOString() })
        .eq('id', id)
        .select()
        .single();

      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey });
    },
    onError: (error: Error) => {
      toast({ title: 'Failed to update comment', description: error.message, variant: 'destructive' });
    },
  });

  const deleteComment = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase
        .from('entity_comments')
        .delete()
        .eq('id', id);

      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey });
      toast({ title: 'Comment deleted' });
    },
    onError: (error: Error) => {
      toast({ title: 'Failed to delete comment', description: error.message, variant: 'destructive' });
    },
  });

  const canEditComment = (comment: EntityComment) => {
    return comment.user_id === user?.id || isAdmin;
  };

  const canDeleteComment = (comment: EntityComment) => {
    return comment.user_id === user?.id || isAdmin;
  };

  return {
    comments,
    isLoading,
    addComment,
    updateComment,
    deleteComment,
    canEditComment,
    canDeleteComment,
  };
};
