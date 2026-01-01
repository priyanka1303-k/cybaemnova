import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';

export interface DeliveryAssignmentRule {
  id: string;
  service_id: string;
  delivery_user_id: string;
  priority: number;
  is_active: boolean;
  created_at: string;
  updated_at: string;
  services?: { name: string };
  profiles?: { full_name: string; email: string };
}

export const useDeliveryAssignment = () => {
  const queryClient = useQueryClient();
  const { toast } = useToast();

  const { data: assignmentRules = [], isLoading, error } = useQuery({
    queryKey: ['delivery-assignment-rules'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('delivery_assignment_rules')
        .select('*')
        .order('priority', { ascending: true });
      if (error) throw error;
      return data;
    },
  });

  const { data: deliveryUsers = [] } = useQuery({
    queryKey: ['delivery-users'],
    queryFn: async () => {
      const { data: userRoles, error: rolesError } = await supabase
        .from('user_roles')
        .select('user_id')
        .eq('role', 'delivery');
      if (rolesError) throw rolesError;

      const userIds = userRoles.map(r => r.user_id);
      if (userIds.length === 0) return [];

      const { data: profiles, error: profilesError } = await supabase
        .from('profiles')
        .select('id, full_name, email')
        .in('id', userIds);
      if (profilesError) throw profilesError;

      return profiles;
    },
  });

  const createRule = useMutation({
    mutationFn: async (ruleData: { service_id: string; delivery_user_id: string; priority?: number }) => {
      const { data, error } = await supabase
        .from('delivery_assignment_rules')
        .insert([ruleData])
        .select()
        .single();
      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['delivery-assignment-rules'] });
      toast({ title: 'Assignment rule created' });
    },
    onError: (error: Error) => {
      toast({ title: 'Failed to create rule', description: error.message, variant: 'destructive' });
    },
  });

  const updateRule = useMutation({
    mutationFn: async ({ id, ...ruleData }: Partial<DeliveryAssignmentRule> & { id: string }) => {
      const { data, error } = await supabase
        .from('delivery_assignment_rules')
        .update(ruleData)
        .eq('id', id)
        .select()
        .single();
      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['delivery-assignment-rules'] });
      toast({ title: 'Assignment rule updated' });
    },
    onError: (error: Error) => {
      toast({ title: 'Failed to update rule', description: error.message, variant: 'destructive' });
    },
  });

  const deleteRule = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase
        .from('delivery_assignment_rules')
        .delete()
        .eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['delivery-assignment-rules'] });
      toast({ title: 'Assignment rule deleted' });
    },
    onError: (error: Error) => {
      toast({ title: 'Failed to delete rule', description: error.message, variant: 'destructive' });
    },
  });

  const assignDeliveryUser = useMutation({
    mutationFn: async ({ slaId, serviceIds }: { slaId: string; serviceIds: string[] }) => {
      // Call the auto-assign function
      const { data: assignedUserId, error: fnError } = await supabase
        .rpc('auto_assign_delivery_user', {
          closure_id_input: slaId,
          service_ids: serviceIds,
        });
      
      if (fnError) throw fnError;
      
      if (assignedUserId) {
        // Update the SLA with the assigned user
        const { error: updateError } = await supabase
          .from('delivery_sla')
          .update({
            assigned_delivery_user_id: assignedUserId,
            assignment_timestamp: new Date().toISOString(),
          })
          .eq('id', slaId);
        
        if (updateError) throw updateError;
      }
      
      return assignedUserId;
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ['delivery_sla'] });
      if (data) {
        toast({ title: 'Delivery user auto-assigned' });
      }
    },
    onError: (error: Error) => {
      toast({ title: 'Failed to assign user', description: error.message, variant: 'destructive' });
    },
  });

  return {
    assignmentRules,
    deliveryUsers,
    isLoading,
    error,
    createRule,
    updateRule,
    deleteRule,
    assignDeliveryUser,
  };
};
