import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { useTenantFilter } from './useTenantFilter';

export interface EntityActivity {
  id: string;
  entity_type: string;
  entity_id: string;
  action_type: string;
  field_name: string | null;
  old_value: string | null;
  new_value: string | null;
  performed_by: string | null;
  metadata: Record<string, any>;
  created_at: string;
  performer?: { full_name: string | null; avatar_url: string | null };
}

export const useEntityActivity = (entityType: string, entityId?: string) => {
  const { tenantId } = useTenantFilter();

  const { data: activities = [], isLoading } = useQuery({
    queryKey: ['entity-activity', entityType, entityId, tenantId],
    queryFn: async () => {
      if (!entityId || !tenantId) return [];
      const { data, error } = await supabase
        .from('entity_activity_logs')
        .select('*')
        .eq('entity_type', entityType)
        .eq('entity_id', entityId)
        .eq('tenant_id', tenantId)
        .order('created_at', { ascending: false })
        .limit(50);

      if (error) throw error;

      // Fetch performer names
      const userIds = [...new Set((data || []).map(a => a.performed_by).filter(Boolean))];
      let profileMap: Record<string, { full_name: string | null; avatar_url: string | null }> = {};
      if (userIds.length > 0) {
        const { data: profiles } = await supabase
          .from('profiles')
          .select('id, full_name, avatar_url')
          .in('id', userIds);
        profiles?.forEach(p => { profileMap[p.id] = p; });
      }

      return (data || []).map(a => ({
        ...a,
        metadata: (a.metadata as Record<string, any>) || {},
        performer: a.performed_by ? profileMap[a.performed_by] || null : null,
      })) as EntityActivity[];
    },
    enabled: !!entityId && !!tenantId,
  });

  return { activities, isLoading };
};

export const useLogEntityActivity = () => {
  const { user } = useAuth();
  const { tenantId } = useTenantFilter();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (params: {
      entityType: string;
      entityId: string;
      actionType: string;
      fieldName?: string;
      oldValue?: string;
      newValue?: string;
      metadata?: Record<string, any>;
    }) => {
      if (!tenantId) throw new Error('No tenant');
      const { error } = await supabase.from('entity_activity_logs').insert({
        tenant_id: tenantId,
        entity_type: params.entityType,
        entity_id: params.entityId,
        action_type: params.actionType,
        field_name: params.fieldName || null,
        old_value: params.oldValue || null,
        new_value: params.newValue || null,
        performed_by: user?.id || null,
        metadata: params.metadata || {},
      } as any);
      if (error) throw error;
    },
    onSuccess: (_, params) => {
      queryClient.invalidateQueries({ queryKey: ['entity-activity', params.entityType, params.entityId] });
    },
  });
};
