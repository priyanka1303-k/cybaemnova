import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';
import { useAuth } from '@/contexts/AuthContext';
import { fireCrmLeadUpdatedNotify } from '@/lib/crmNotify';

export interface EntityComment {
  id: string;
  entity_type: 'lead' | 'prospect';
  entity_id: string;
  user_id: string;
  content: string;
  is_edited?: boolean;
  edited_at?: string | null;
  tenant_id?: string | null;
  created_at: string;
  updated_at?: string;
  source_type?: 'comment' | 'call_log' | 'prospect_note' | 'lead_remark';
  badge_label?: string;
  user?: { full_name: string };
}

export const useEntityComments = (
  entityType: 'lead' | 'prospect',
  entityId: string,
  additionalEntityIds?: string | string[]
) => {
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const { user, role } = useAuth();
  const isAdmin = role === 'admin' || role === 'tenant_admin' || role === 'branch_manager' || role === 'sales_manager';

  const extraIds = (
    Array.isArray(additionalEntityIds)
      ? additionalEntityIds
      : additionalEntityIds
      ? [additionalEntityIds]
      : []
  ).filter(Boolean);

  const queryKey = ['entity_comments', entityType, entityId, ...extraIds.sort()];

  const { data: comments = [], isLoading } = useQuery({
    queryKey,
    queryFn: async () => {
      let idsToQuery = Array.from(new Set([entityId, ...extraIds].filter(Boolean)));

      if (idsToQuery.length === 1 && entityId) {
        try {
          if (entityType === 'lead') {
            const { data: leadData } = await supabase
              .from('leads')
              .select('id, prospect_id')
              .eq('id', entityId)
              .maybeSingle();
            if (leadData?.prospect_id) {
              idsToQuery.push(leadData.prospect_id);
            } else {
              const { data: prospectData } = await supabase
                .from('prospects')
                .select('id')
                .eq('converted_lead_id', entityId)
                .maybeSingle();
              if (prospectData?.id) {
                idsToQuery.push(prospectData.id);
              }
            }
          } else if (entityType === 'prospect') {
            const { data: prospectData } = await supabase
              .from('prospects')
              .select('id, converted_lead_id')
              .eq('id', entityId)
              .maybeSingle();
            if (prospectData?.converted_lead_id) {
              idsToQuery.push(prospectData.converted_lead_id);
            } else {
              const { data: leadData } = await supabase
                .from('leads')
                .select('id')
                .eq('prospect_id', entityId)
                .maybeSingle();
              if (leadData?.id) {
                idsToQuery.push(leadData.id);
              }
            }
          }
        } catch (e) {
          console.warn('Error resolving linked entity IDs for comments:', e);
        }
      }

      const uniqueIds = Array.from(new Set(idsToQuery.filter(Boolean)));
      if (uniqueIds.length === 0) return [] as EntityComment[];

      // Parallel fetch from conversation sources (comments and call logs)
      const [
        entityCommentsRes,
        dailyCallLogsByLeadRes,
        dailyCallLogsByProspectRes,
        prospectCallHistoryRes,
      ] = await Promise.all([
        supabase
          .from('entity_comments')
          .select('*')
          .in('entity_id', uniqueIds),
        supabase
          .from('daily_call_logs')
          .select('id, lead_id, prospect_id, sales_executive_id, notes, call_outcome, call_type, call_date, created_at')
          .in('lead_id', uniqueIds),
        supabase
          .from('daily_call_logs')
          .select('id, lead_id, prospect_id, sales_executive_id, notes, call_outcome, call_type, call_date, created_at')
          .in('prospect_id', uniqueIds),
        supabase
          .from('prospect_call_history')
          .select('id, prospect_id, called_by, notes, outcome, call_date, created_at')
          .in('prospect_id', uniqueIds),
      ]);

      const allComments: EntityComment[] = [];

      // 1. Process direct entity_comments
      if (entityCommentsRes.data) {
        entityCommentsRes.data.forEach(c => {
          allComments.push({
            id: c.id,
            entity_type: c.entity_type as 'lead' | 'prospect',
            entity_id: c.entity_id,
            user_id: c.user_id,
            content: c.content,
            is_edited: c.is_edited,
            edited_at: c.edited_at,
            tenant_id: c.tenant_id,
            created_at: c.created_at,
            updated_at: c.updated_at,
            source_type: 'comment',
          });
        });
      }

      // 2. Process daily_call_logs
      const combinedDailyLogs = [
        ...(dailyCallLogsByLeadRes.data || []),
        ...(dailyCallLogsByProspectRes.data || []),
      ];
      const seenDailyLogIds = new Set<string>();

      combinedDailyLogs.forEach(log => {
        if (!log.notes || !log.notes.trim() || seenDailyLogIds.has(log.id)) return;
        seenDailyLogIds.add(log.id);

        const outcomeText = log.call_outcome || log.call_type || 'Call Log';
        allComments.push({
          id: `dcl_${log.id}`,
          entity_type: entityType,
          entity_id: log.lead_id || log.prospect_id || entityId,
          user_id: log.sales_executive_id || 'system',
          content: log.notes.trim(),
          created_at: log.call_date || log.created_at,
          source_type: 'call_log',
          badge_label: `Call: ${outcomeText}`,
        });
      });

      // 3. Process prospect_call_history
      if (prospectCallHistoryRes.data) {
        prospectCallHistoryRes.data.forEach(pch => {
          if (!pch.notes || !pch.notes.trim()) return;
          const outcomeText = pch.outcome || 'Call';
          allComments.push({
            id: `pch_${pch.id}`,
            entity_type: entityType,
            entity_id: pch.prospect_id || entityId,
            user_id: pch.called_by || 'system',
            content: pch.notes.trim(),
            created_at: pch.call_date || pch.created_at,
            source_type: 'call_log',
            badge_label: `Call: ${outcomeText}`,
          });
        });
      }

      // Deduplicate comments by exact content + timestamp signature
      const uniqueComments: EntityComment[] = [];
      const seenSignatures = new Set<string>();

      allComments.forEach(c => {
        const signature = `${c.content.trim().toLowerCase()}_${new Date(c.created_at).getTime()}`;
        if (!seenSignatures.has(signature)) {
          seenSignatures.add(signature);
          uniqueComments.push(c);
        }
      });

      // Sort by created_at ascending
      uniqueComments.sort((a, b) => new Date(a.created_at).getTime() - new Date(b.created_at).getTime());

      // Fetch profile names for all user IDs
      const validUserIds = [...new Set(uniqueComments.map(c => c.user_id).filter(id => id && id !== 'system'))];
      let profileMap = new Map<string, { full_name: string }>();

      if (validUserIds.length > 0) {
        const { data: profiles } = await supabase
          .from('profiles')
          .select('id, full_name')
          .in('id', validUserIds);

        (profiles || []).forEach(p => {
          profileMap.set(p.id, { full_name: p.full_name || 'Team Member' });
        });
      }

      return uniqueComments.map(c => ({
        ...c,
        user: c.user_id === 'system'
          ? { full_name: 'System Log' }
          : profileMap.get(c.user_id) || { full_name: 'Team Member' },
      }));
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
    onSuccess: async (createdComment: any) => {
      queryClient.invalidateQueries({ queryKey });

      // Notify assigned users and admins about the new comment via CRM email
      try {
        if (entityType === 'lead') {
          const { data: lead } = await supabase.from('leads').select('id, business_name, contact_person, mobile, email, city, call_status, assigned_to, created_by_user_id, tenant_id').eq('id', entityId).maybeSingle();
          if (lead) {
            fireCrmLeadUpdatedNotify({
              lead_id: lead.id,
              business_name: lead.business_name,
              contact_person: lead.contact_person,
              mobile: lead.mobile,
              email: lead.email,
              city: lead.city,
              call_status: lead.call_status,
              remarks: `New comment added: "${createdComment?.content || ''}"`,
              actor_user_id: user?.id,
              assigned_to: lead.assigned_to,
              created_by_user_id: lead.created_by_user_id,
              tenant_id: lead.tenant_id,
            }).catch(err => console.error('[useEntityComments] Lead comment CRM email error:', err));
          }
        } else if (entityType === 'prospect') {
          const { data: prospect } = await supabase.from('prospects').select('id, business_name, contact_person, mobile, email, city, status, assigned_to, created_by_user_id, tenant_id').eq('id', entityId).maybeSingle();
          if (prospect) {
            fireCrmLeadUpdatedNotify({
              lead_id: prospect.id,
              business_name: prospect.business_name,
              contact_person: prospect.contact_person,
              mobile: prospect.mobile,
              email: prospect.email,
              city: prospect.city,
              call_status: prospect.status,
              remarks: `New comment added: "${createdComment?.content || ''}"`,
              actor_user_id: user?.id,
              assigned_to: prospect.assigned_to,
              created_by_user_id: prospect.created_by_user_id,
              tenant_id: prospect.tenant_id,
            }).catch(err => console.error('[useEntityComments] Prospect comment CRM email error:', err));
          }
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
    if (comment.source_type && comment.source_type !== 'comment') return false;
    return comment.user_id === user?.id || isAdmin;
  };

  const canDeleteComment = (comment: EntityComment) => {
    if (comment.source_type && comment.source_type !== 'comment') return false;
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
