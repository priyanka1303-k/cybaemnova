import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';
import { useAuth } from '@/contexts/AuthContext';
import { fireCrmLeadAssignedNotify } from '@/lib/crmNotify';

export interface EntityAssignment {
  id: string;
  user_id: string;
  assigned_by: string | null;
  assigned_at: string;
  tenant_id: string | null;
  full_name?: string;
}

type EntityType = 'lead' | 'closure' | 'prospect' | 'purchase_request' | 'purchase_order' | 'vendor' | 'purchase_task';

const tableMap: Record<EntityType, string> = {
  lead: 'lead_assignments',
  closure: 'closure_assignments',
  prospect: 'prospect_assignments',
  purchase_request: 'purchase_request_assignments',
  purchase_order: 'purchase_order_assignments',
  vendor: 'vendor_assignments',
  purchase_task: 'purchase_task_assignments',
};

const idColMap: Record<EntityType, string> = {
  lead: 'lead_id',
  closure: 'closure_id',
  prospect: 'prospect_id',
  purchase_request: 'purchase_request_id',
  purchase_order: 'purchase_order_id',
  vendor: 'vendor_id',
  purchase_task: 'purchase_activity_id',
};

export const useEntityAssignments = (entityType: EntityType, entityId?: string) => {
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const { user } = useAuth();

  const table = tableMap[entityType];
  const idCol = idColMap[entityType];
  const queryKey = ['entity_assignments', entityType, entityId];

  const { data: assignments = [], isLoading } = useQuery({
    queryKey,
    queryFn: async () => {
      const { data: plain, error } = await supabase
        .from(table as any)
        .select('*')
        .eq(idCol, entityId!);
      if (error) throw error;
      if (!plain || plain.length === 0) return [];
      const userIds = plain.map((r: any) => r.user_id);
      const { data: profiles } = await supabase
        .from('profiles')
        .select('id, full_name')
        .in('id', userIds);
      const profileMap: Record<string, string> = {};
      (profiles || []).forEach((p: any) => { profileMap[p.id] = p.full_name; });
      return plain.map((r: any) => ({ ...r, full_name: profileMap[r.user_id] || 'Unknown' })) as EntityAssignment[];
    },
    enabled: !!entityId,
  });

  const assignUser = useMutation({
    mutationFn: async (userId: string) => {
      const { data: profile } = await supabase
        .from('profiles')
        .select('tenant_id')
        .eq('id', user!.id)
        .single();

      const row: any = {
        [idCol]: entityId!,
        user_id: userId,
        assigned_by: user!.id,
        tenant_id: profile?.tenant_id,
      };

      const { error } = await supabase.from(table as any).insert([row]);
      if (error) throw error;

      // If entity is a lead, also sync leads.assigned_to and fire assignment email
      if (entityType === 'lead' && entityId) {
        const { data: leadData } = await supabase
          .from('leads')
          .update({ assigned_to: userId, last_updated_by: user?.id || null })
          .eq('id', entityId)
          .select('*')
          .maybeSingle();

        if (leadData) {
          fireCrmLeadAssignedNotify({
            lead_id: leadData.id,
            business_name: leadData.business_name,
            contact_person: leadData.contact_person,
            mobile: leadData.mobile,
            email: leadData.email,
            city: leadData.city,
            call_status: leadData.call_status,
            expected_amount: leadData.expected_amount,
            expected_currency: leadData.expected_currency,
            assigned_to: userId,
            actor_user_id: user?.id,
            created_by_user_id: leadData.created_by_user_id,
            tenant_id: leadData.tenant_id,
          }).catch(err => console.error('Assignment email error:', err));
        }
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey });
      // Also refresh the parent entity list so assignment changes show in list/detail views
      queryClient.invalidateQueries({ queryKey: [entityType + 's'] });
      queryClient.invalidateQueries({ queryKey: ['prospects'] });
      queryClient.invalidateQueries({ queryKey: ['leads'] });
      queryClient.invalidateQueries({ queryKey: ['closures'] });
      toast({ title: 'User assigned' });
    },
    onError: (error: Error) => {
      toast({ title: 'Failed to assign user', description: error.message, variant: 'destructive' });
    },
  });

  const removeAssignment = useMutation({
    mutationFn: async (assignmentId: string) => {
      const { error } = await supabase.from(table as any).delete().eq('id', assignmentId);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey });
      queryClient.invalidateQueries({ queryKey: [entityType + 's'] });
      queryClient.invalidateQueries({ queryKey: ['prospects'] });
      queryClient.invalidateQueries({ queryKey: ['leads'] });
      queryClient.invalidateQueries({ queryKey: ['closures'] });
      toast({ title: 'User removed' });
    },
    onError: (error: Error) => {
      toast({ title: 'Failed to remove user', description: error.message, variant: 'destructive' });
    },
  });

  return { assignments, isLoading, assignUser, removeAssignment };
};
