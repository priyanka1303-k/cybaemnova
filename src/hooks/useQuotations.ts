import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';
import { Json } from '@/integrations/supabase/types';
import { useTenantFilter } from '@/hooks/useTenantFilter';
import { notifyByRoles } from '@/lib/moduleNotifications';

export type QuotationStatus = 'draft' | 'sent' | 'revised' | 'approved' | 'rejected' | 'expired' | 'pending_approval' | 'in_review' | 'sent_to_client';
export type ApprovalStatus = 'draft' | 'pending_approval' | 'approved' | 'rejected' | 'sent_to_client' | 'revised' | 'expired' | 'converted';

export interface QuotationLineItem {
  description: string;
  quantity: number;
  unit_price: number;
  total: number;
}

export interface Quotation {
  id: string;
  quotation_number: number;
  formatted_number: string | null;
  tenant_id: string | null;
  lead_id: string | null;
  closure_id: string | null;
  client_id: string | null;
  business_name: string;
  contact_person: string | null;
  contact_email: string | null;
  contact_phone: string | null;
  title: string | null;
  services: Json;
  line_items: Json;
  amount: number;
  discount_amount: number;
  discount_percent: number;
  discount_approved: boolean;
  discount_approved_by: string | null;
  discount_approved_at: string | null;
  tax_amount: number;
  total_amount: number;
  currency: string;
  status: QuotationStatus;
  approval_status: ApprovalStatus;
  current_version: number;
  requires_approval: boolean;
  approval_required_reason: string | null;
  quotation_owner_id: string | null;
  created_by: string;
  share_with_client: boolean;
  shared_at: string | null;
  shared_via: string | null;
  payment_link: string | null;
  payment_link_type: string | null;
  valid_from: string | null;
  valid_till: string | null;
  internal_notes: string | null;
  client_notes: string | null;
  terms_conditions: string | null;
  created_at: string;
  updated_at: string;
  // SLA fields
  sla_status: string | null;
  current_stage_entered_at: string | null;
  sla_deadline: string | null;
  sla_warning_sent: boolean | null;
  sla_breach_sent: boolean | null;
  // Joined data
  quotation_owner?: { id: string; full_name: string; email: string } | null;
  creator?: { id: string; full_name: string; email: string } | null;
}

export interface CreateQuotationData {
  lead_id?: string;
  closure_id?: string;
  client_id?: string;
  business_name: string;
  contact_person?: string;
  contact_email?: string;
  contact_phone?: string;
  title?: string;
  services?: string[];
  line_items?: QuotationLineItem[];
  amount: number;
  discount_amount?: number;
  discount_percent?: number;
  tax_amount?: number;
  tax_percent?: number;
  total_amount?: number;
  currency?: string;
  quotation_owner_id?: string;
  share_with_client?: boolean;
  valid_till?: string;
  internal_notes?: string;
  client_notes?: string;
  terms_conditions?: string;
  payment_link?: string;
  payment_link_type?: string;
}

export const useQuotations = (leadId?: string, closureId?: string, clientId?: string) => {
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const { tenantId } = useTenantFilter();

  const { data: quotations = [], isLoading } = useQuery({
    queryKey: ['quotations', leadId, closureId, clientId, tenantId],
    enabled: !!tenantId,
    queryFn: async () => {
      let query = supabase
        .from('quotations')
        .select(`
          *,
          quotation_owner:profiles!quotations_quotation_owner_id_fkey(id, full_name, email),
          creator:profiles!quotations_created_by_fkey(id, full_name, email)
        `)
        .eq('tenant_id', tenantId!)
        .order('created_at', { ascending: false });

      if (leadId) {
        query = query.eq('lead_id', leadId);
      }
      if (closureId) {
        query = query.eq('closure_id', closureId);
      }
      if (clientId) {
        query = query.eq('client_id', clientId);
      }

      const { data, error } = await query;
      if (error) throw error;
      return (data || []) as unknown as Quotation[];
    },
  });

  const createQuotation = useMutation({
    mutationFn: async (quotationData: CreateQuotationData) => {
      const { data: userData } = await supabase.auth.getUser();
      if (!userData.user) throw new Error('Not authenticated');

      // Strip tax_percent as it's not a DB column - it's only used for calculation
      const { tax_percent, ...restData } = quotationData;

      const { data: tenantProfile } = await supabase.from('profiles').select('tenant_id').eq('id', userData.user.id).single();

      const insertData = {
        ...restData,
        services: restData.services as unknown as Json,
        line_items: restData.line_items as unknown as Json,
        created_by: userData.user.id,
        quotation_owner_id: restData.quotation_owner_id || userData.user.id,
        tenant_id: tenantProfile?.tenant_id ?? '',
      };

      const { data, error } = await supabase
        .from('quotations')
        .insert(insertData)
        .select()
        .single();

      if (error) throw error;

      // Log audit
      await supabase.from('quotation_audit_log').insert({
        quotation_id: data.id,
        action_type: 'created',
        action_by: userData.user.id,
        new_values: data as unknown as Json,
      });

      return data;
    },
    onSuccess: (data: any) => {
      queryClient.invalidateQueries({ queryKey: ['quotations'] });
      toast({ title: 'Quotation created successfully' });
      notifyByRoles({
        roles: ['admin', 'sales_manager', 'branch_manager'],
        additionalUserIds: [data?.quotation_owner_id, data?.created_by],
        eventType: 'quotation_created',
        title: 'New Quotation Created',
        message: `Quotation #${data?.quotation_number} for "${data?.business_name}" has been created.`,
        module: 'sales',
        entityId: data?.id,
        entityType: 'quotation',
      });
    },
    onError: (error: Error) => {
      toast({ title: 'Failed to create quotation', description: error.message, variant: 'destructive' });
    },
  });

  const updateQuotation = useMutation({
    mutationFn: async ({ id, ...updateData }: { id: string } & Partial<CreateQuotationData>) => {
      const { data: userData } = await supabase.auth.getUser();
      if (!userData.user) throw new Error('Not authenticated');

      // Get old values for audit
      const { data: oldData } = await supabase
        .from('quotations')
        .select('*')
        .eq('id', id)
        .single();

      // Strip tax_percent as it's not a DB column
      const { tax_percent: _tp, ...restUpdate } = updateData;

      const updatePayload = {
        ...restUpdate,
        services: restUpdate.services as unknown as Json,
        line_items: restUpdate.line_items as unknown as Json,
      };

      const { data, error } = await supabase
        .from('quotations')
        .update(updatePayload)
        .eq('id', id)
        .select()
        .single();

      if (error) throw error;

      // Log audit
      await supabase.from('quotation_audit_log').insert({
        quotation_id: id,
        action_type: 'updated',
        action_by: userData.user.id,
        old_values: oldData as unknown as Json,
        new_values: data as unknown as Json,
      });

      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['quotations'] });
      toast({ title: 'Quotation updated successfully' });
    },
    onError: (error: Error) => {
      toast({ title: 'Failed to update quotation', description: error.message, variant: 'destructive' });
    },
  });

  const assignQuotation = useMutation({
    mutationFn: async ({ id, ownerId }: { id: string; ownerId: string }) => {
      const { data: userData } = await supabase.auth.getUser();
      if (!userData.user) throw new Error('Not authenticated');

      const { data, error } = await supabase
        .from('quotations')
        .update({ quotation_owner_id: ownerId })
        .eq('id', id)
        .select()
        .single();

      if (error) throw error;

      // Log audit
      await supabase.from('quotation_audit_log').insert({
        quotation_id: id,
        action_type: 'assigned',
        action_by: userData.user.id,
        new_values: { quotation_owner_id: ownerId } as unknown as Json,
        notes: `Quotation assigned to user ${ownerId}`,
      });

      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['quotations'] });
      toast({ title: 'Quotation assigned successfully' });
    },
  });

  const shareQuotation = useMutation({
    mutationFn: async ({ id, channel }: { id: string; channel: 'email' | 'portal' | 'whatsapp' }) => {
      const { data: userData } = await supabase.auth.getUser();
      if (!userData.user) throw new Error('Not authenticated');

      const { data, error } = await supabase
        .from('quotations')
        .update({
          share_with_client: true,
          shared_at: new Date().toISOString(),
          shared_via: channel,
          status: 'sent',
        })
        .eq('id', id)
        .select()
        .single();

      if (error) throw error;

      // Log audit
      await supabase.from('quotation_audit_log').insert({
        quotation_id: id,
        action_type: 'shared',
        action_by: userData.user.id,
        new_values: { share_with_client: true, shared_via: channel } as unknown as Json,
        notes: `Quotation shared via ${channel}`,
      });

      return data;
    },
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ['quotations'] });
      toast({ title: `Quotation shared via ${variables.channel}` });
    },
    onError: (error: Error) => {
      toast({ title: 'Failed to share quotation', description: error.message, variant: 'destructive' });
    },
  });

  const updateStatus = useMutation({
    mutationFn: async ({ id, status }: { id: string; status: QuotationStatus }) => {
      const { data: userData } = await supabase.auth.getUser();
      if (!userData.user) throw new Error('Not authenticated');

      const { data, error } = await supabase
        .from('quotations')
        .update({ status })
        .eq('id', id)
        .select()
        .single();

      if (error) throw error;

      // Log audit
      await supabase.from('quotation_audit_log').insert({
        quotation_id: id,
        action_type: 'status_changed',
        action_by: userData.user.id,
        new_values: { status } as unknown as Json,
        notes: `Status changed to ${status}`,
      });

      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['quotations'] });
      toast({ title: 'Status updated' });
    },
  });

  return {
    quotations,
    isLoading,
    createQuotation,
    updateQuotation,
    assignQuotation,
    shareQuotation,
    updateStatus,
  };
};

// Hook for quotation audit logs
export const useQuotationAudit = (quotationId?: string) => {
  const { data: auditLogs = [], isLoading } = useQuery({
    queryKey: ['quotation-audit', quotationId],
    queryFn: async () => {
      if (!quotationId) return [];
      
      const { data, error } = await supabase
        .from('quotation_audit_log')
        .select(`
          *,
          actor:profiles!quotation_audit_log_action_by_fkey(id, full_name, email)
        `)
        .eq('quotation_id', quotationId)
        .order('created_at', { ascending: false });

      if (error) throw error;
      return data;
    },
    enabled: !!quotationId,
  });

  return { auditLogs, isLoading };
};
