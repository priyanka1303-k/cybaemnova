import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { toast } from '@/hooks/use-toast';

export interface QuotationAcceptance {
  id: string;
  quotation_id: string;
  proposal_id: string | null;
  acceptance_token: string;
  token_expires_at: string;
  status: 'pending' | 'approved' | 'rejected' | 'expired' | 'superseded';
  client_action: 'approved' | 'rejected' | 'change_requested' | null;
  client_name: string | null;
  client_email: string | null;
  client_comments: string | null;
  rejection_reason: string | null;
  change_request_details: string | null;
  accepted_at: string | null;
  rejected_at: string | null;
  sent_at: string | null;
  sent_by: string | null;
  sent_via: 'email' | 'portal' | 'link' | null;
  reminder_count: number;
  created_at: string;
}

export const useQuotationAcceptance = (quotationId?: string) => {
  const { user, role } = useAuth();
  const queryClient = useQueryClient();

  const { data: acceptance, isLoading } = useQuery({
    queryKey: ['quotation-acceptance', quotationId],
    queryFn: async () => {
      if (!quotationId) return null;

      const { data, error } = await supabase
        .from('quotation_acceptances')
        .select('*')
        .eq('quotation_id', quotationId)
        .eq('status', 'pending')
        .order('created_at', { ascending: false })
        .limit(1)
        .maybeSingle();

      if (error) throw error;
      return data as QuotationAcceptance | null;
    },
    enabled: !!user && !!quotationId,
  });

  const { data: acceptanceHistory = [] } = useQuery({
    queryKey: ['quotation-acceptance-history', quotationId],
    queryFn: async () => {
      if (!quotationId) return [];

      const { data, error } = await supabase
        .from('quotation_acceptances')
        .select('*')
        .eq('quotation_id', quotationId)
        .order('created_at', { ascending: false });

      if (error) throw error;
      return data as QuotationAcceptance[];
    },
    enabled: !!user && !!quotationId,
  });

  const sendForAcceptance = useMutation({
    mutationFn: async (data: {
      quotation_id: string;
      proposal_id?: string;
      client_name: string;
      client_email: string;
      send_via: 'email' | 'portal' | 'link';
      validity_days?: number;
    }) => {
      // Supersede any existing pending acceptances
      await supabase
        .from('quotation_acceptances')
        .update({ status: 'superseded' })
        .eq('quotation_id', data.quotation_id)
        .eq('status', 'pending');

      const expiresAt = new Date();
      expiresAt.setDate(expiresAt.getDate() + (data.validity_days || 30));

      const { data: result, error } = await supabase
        .from('quotation_acceptances')
        .insert({
          quotation_id: data.quotation_id,
          proposal_id: data.proposal_id,
          client_name: data.client_name,
          client_email: data.client_email,
          sent_via: data.send_via,
          sent_by: user?.id,
          sent_at: new Date().toISOString(),
          token_expires_at: expiresAt.toISOString(),
        })
        .select()
        .single();

      if (error) throw error;

      // Update quotation acceptance status
      await supabase
        .from('quotations')
        .update({ acceptance_status: 'pending' })
        .eq('id', data.quotation_id);

      return result;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['quotation-acceptance'] });
      queryClient.invalidateQueries({ queryKey: ['quotations'] });
      toast({ title: 'Sent for client acceptance' });
    },
    onError: (error: Error) => {
      toast({ title: 'Failed to send', description: error.message, variant: 'destructive' });
    },
  });

  const processClientAction = useMutation({
    mutationFn: async (data: {
      acceptance_id: string;
      action: 'approved' | 'rejected' | 'change_requested';
      client_name?: string;
      rejection_reason?: string;
      change_request_details?: string;
      client_comments?: string;
    }) => {
      const updateData: any = {
        client_action: data.action,
        client_name: data.client_name,
        client_comments: data.client_comments,
        updated_at: new Date().toISOString(),
      };

      if (data.action === 'approved') {
        updateData.status = 'approved';
        updateData.accepted_at = new Date().toISOString();
      } else if (data.action === 'rejected') {
        updateData.status = 'rejected';
        updateData.rejected_at = new Date().toISOString();
        updateData.rejection_reason = data.rejection_reason;
      } else if (data.action === 'change_requested') {
        updateData.change_request_details = data.change_request_details;
      }

      const { data: result, error } = await supabase
        .from('quotation_acceptances')
        .update(updateData)
        .eq('id', data.acceptance_id)
        .select()
        .single();

      if (error) throw error;
      return result;
    },
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ['quotation-acceptance'] });
      queryClient.invalidateQueries({ queryKey: ['quotations'] });
      
      const message = variables.action === 'approved' 
        ? 'Quotation approved successfully' 
        : variables.action === 'rejected'
        ? 'Quotation rejected'
        : 'Change request submitted';
      
      toast({ title: message });
    },
    onError: (error: Error) => {
      toast({ title: 'Action failed', description: error.message, variant: 'destructive' });
    },
  });

  const adminOverride = useMutation({
    mutationFn: async (data: {
      quotation_id: string;
      new_status: 'approved' | 'rejected';
      reason: string;
    }) => {
      // Update quotation directly
      const { error } = await supabase
        .from('quotations')
        .update({
          acceptance_status: data.new_status,
          accepted_at: data.new_status === 'approved' ? new Date().toISOString() : null,
          rejection_reason: data.new_status === 'rejected' ? data.reason : null,
        })
        .eq('id', data.quotation_id);

      if (error) throw error;

      // Log the override
      await supabase
        .from('quotation_acceptance_audit')
        .insert({
          quotation_id: data.quotation_id,
          action_type: `admin_override_${data.new_status}`,
          actor_type: 'admin',
          actor_id: user?.id,
          details: { reason: data.reason },
        });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['quotation-acceptance'] });
      queryClient.invalidateQueries({ queryKey: ['quotations'] });
      toast({ title: 'Status overridden successfully' });
    },
    onError: (error: Error) => {
      toast({ title: 'Override failed', description: error.message, variant: 'destructive' });
    },
  });

  const getAcceptanceLink = (token: string) => {
    return `${window.location.origin}/client/accept/${token}`;
  };

  const canSendForAcceptance = role === 'admin' || role === 'branch_manager' || role === 'sales_executive' || role === 'sales_manager';
  const canOverride = role === 'admin' || role === 'branch_manager' || role === 'sales_manager';

  return {
    acceptance,
    acceptanceHistory,
    isLoading,
    sendForAcceptance,
    processClientAction,
    adminOverride,
    getAcceptanceLink,
    canSendForAcceptance,
    canOverride,
  };
};
