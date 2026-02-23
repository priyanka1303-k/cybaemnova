import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { toast } from '@/hooks/use-toast';
import type { Json } from '@/integrations/supabase/types';

export interface ClientDataUpdateRequest {
  id: string;
  tenant_id: string;
  client_id: string;
  requested_by: string | null;
  request_type: 'update' | 'create' | 'merge';
  source_entity_type: 'lead' | 'deal' | 'quotation' | 'manual';
  source_entity_id: string | null;
  old_values: Record<string, unknown>;
  new_values: Record<string, unknown>;
  update_scope: 'global' | 'local';
  status: 'pending' | 'approved' | 'rejected' | 'auto_applied';
  approved_by: string | null;
  approved_at: string | null;
  rejection_reason: string | null;
  created_at: string;
  updated_at: string;
  clients?: { business_name: string };
  profiles?: { full_name: string };
}

export interface ClientDataAuditLog {
  id: string;
  client_id: string;
  changed_by: string;
  change_type: 'create' | 'update' | 'merge' | 'delete';
  old_values: Record<string, unknown>;
  new_values: Record<string, unknown>;
  change_source: string;
  source_entity_id: string | null;
  change_reason: string | null;
  created_at: string;
  profiles?: { full_name: string };
}

export interface ClientSnapshot {
  business_name: string;
  contact_person: string | null;
  email: string | null;
  mobile: string | null;
  address: string | null;
  city: string | null;
  country: string | null;
  state_province: string | null;
  tax_type: string | null;
  tax_id: string | null;
  preferred_currency: string | null;
}

export const useClientDataContinuity = () => {
  const { user, role } = useAuth();
  const queryClient = useQueryClient();

  // Get pending update requests
  const { data: pendingRequests = [], isLoading: isLoadingRequests } = useQuery({
    queryKey: ['client-update-requests', 'pending'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('client_data_update_requests')
        .select(`
          *,
          clients(business_name),
          profiles:requested_by(full_name)
        `)
        .eq('status', 'pending')
        .order('created_at', { ascending: false });

      if (error) throw error;
      return data as unknown as ClientDataUpdateRequest[];
    },
    enabled: !!user,
  });

  // Get client audit history
  const useClientAuditLog = (clientId: string | undefined) => {
    return useQuery({
      queryKey: ['client-audit-log', clientId],
      queryFn: async () => {
        if (!clientId) return [];
        
        const { data, error } = await supabase
          .from('client_data_audit_log')
          .select(`
            *,
            profiles:changed_by(full_name)
          `)
          .eq('client_id', clientId)
          .order('created_at', { ascending: false })
          .limit(50);

        if (error) throw error;
        return data as unknown as ClientDataAuditLog[];
      },
      enabled: !!clientId && !!user,
    });
  };

  // Get client snapshot for quotation/lead/deal
  const getClientSnapshot = async (clientId: string): Promise<ClientSnapshot | null> => {
    const { data, error } = await supabase
      .from('clients')
      .select('business_name, contact_person, email, mobile, address, city, country, state_province, tax_type, tax_id, preferred_currency')
      .eq('id', clientId)
      .single();

    if (error) return null;
    return data as ClientSnapshot;
  };

  // Request client data update with confirmation
  const requestClientUpdate = useMutation({
    mutationFn: async (params: {
      clientId: string;
      oldValues: Json;
      newValues: Json;
      sourceType: 'lead' | 'deal' | 'quotation' | 'manual';
      sourceEntityId?: string;
      updateScope: 'global' | 'local';
    }) => {
      const { data, error } = await supabase
        .from('client_data_update_requests')
        .insert([{
          client_id: params.clientId,
          old_values: params.oldValues,
          new_values: params.newValues,
          source_entity_type: params.sourceType,
          source_entity_id: params.sourceEntityId,
          update_scope: params.updateScope,
          requested_by: user?.id,
        }])
        .select()
        .single();

      if (error) throw error;
      return data;
    },
    onSuccess: (_, params) => {
      queryClient.invalidateQueries({ queryKey: ['client-update-requests'] });
      if (params.updateScope === 'global') {
        toast({ title: 'Update request submitted', description: 'Waiting for approval to update client data everywhere.' });
      } else {
        toast({ title: 'Local update saved', description: 'Client data updated for this record only.' });
      }
    },
    onError: (error: Error) => {
      toast({ title: 'Failed to submit update', description: error.message, variant: 'destructive' });
    },
  });

  // Approve update request (Admin/Manager only)
  const approveUpdateRequest = useMutation({
    mutationFn: async (requestId: string) => {
      // Get the request first
      const { data: request, error: fetchError } = await supabase
        .from('client_data_update_requests')
        .select('*')
        .eq('id', requestId)
        .single();

      if (fetchError) throw fetchError;

      // Update the client with new values
      const { error: updateError } = await supabase
        .from('clients')
        .update(request.new_values as Record<string, unknown>)
        .eq('id', request.client_id);

      if (updateError) throw updateError;

      // Mark request as approved
      const { error: approvalError } = await supabase
        .from('client_data_update_requests')
        .update({
          status: 'approved',
          approved_by: user?.id,
          approved_at: new Date().toISOString(),
        })
        .eq('id', requestId);

      if (approvalError) throw approvalError;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['client-update-requests'] });
      queryClient.invalidateQueries({ queryKey: ['clients'] });
      toast({ title: 'Update approved', description: 'Client data updated everywhere.' });
    },
    onError: (error: Error) => {
      toast({ title: 'Failed to approve update', description: error.message, variant: 'destructive' });
    },
  });

  // Reject update request
  const rejectUpdateRequest = useMutation({
    mutationFn: async ({ requestId, reason }: { requestId: string; reason: string }) => {
      const { error } = await supabase
        .from('client_data_update_requests')
        .update({
          status: 'rejected',
          approved_by: user?.id,
          approved_at: new Date().toISOString(),
          rejection_reason: reason,
        })
        .eq('id', requestId);

      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['client-update-requests'] });
      toast({ title: 'Update rejected' });
    },
    onError: (error: Error) => {
      toast({ title: 'Failed to reject update', description: error.message, variant: 'destructive' });
    },
  });

  // Direct client update (for admins)
  const updateClientDirect = useMutation({
    mutationFn: async ({ clientId, data, reason }: { clientId: string; data: Json; reason?: string }) => {
      const { error } = await supabase
        .from('clients')
        .update({
          ...(data as Record<string, unknown>),
          updated_at: new Date().toISOString(),
        })
        .eq('id', clientId);

      if (error) throw error;

      // Log the change
      await supabase.from('client_data_audit_log').insert([{
        client_id: clientId,
        changed_by: user?.id!,
        change_type: 'update',
        old_values: {} as Json,
        new_values: data,
        change_source: 'manual',
        change_reason: reason,
      }]);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['clients'] });
      toast({ title: 'Client data updated' });
    },
    onError: (error: Error) => {
      toast({ title: 'Failed to update client', description: error.message, variant: 'destructive' });
    },
  });

  const canApproveUpdates = role === 'admin' || role === 'branch_manager' || role === 'sales_manager';

  return {
    pendingRequests,
    isLoadingRequests,
    useClientAuditLog,
    getClientSnapshot,
    requestClientUpdate,
    approveUpdateRequest,
    rejectUpdateRequest,
    updateClientDirect,
    canApproveUpdates,
  };
};
