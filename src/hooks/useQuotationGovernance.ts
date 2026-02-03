import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';
import { Json } from '@/integrations/supabase/types';

// =====================================================
// QUOTATION NUMBER CONFIG
// =====================================================

export interface QuotationNumberConfig {
  id: string;
  tenant_id: string | null;
  prefix: string;
  company_code: string;
  include_year: boolean;
  year_format: string;
  separator: string;
  next_sequence: number;
  min_digits: number;
  is_active: boolean;
}

export const useQuotationNumberConfig = () => {
  const queryClient = useQueryClient();
  const { toast } = useToast();

  const { data: config, isLoading } = useQuery({
    queryKey: ['quotation-number-config'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('quotation_number_config')
        .select('*')
        .limit(1)
        .single();
      
      if (error && error.code !== 'PGRST116') throw error;
      return data as QuotationNumberConfig | null;
    },
  });

  const updateConfig = useMutation({
    mutationFn: async (updates: Partial<QuotationNumberConfig>) => {
      if (config?.id) {
        const { data, error } = await supabase
          .from('quotation_number_config')
          .update({ ...updates, updated_at: new Date().toISOString() })
          .eq('id', config.id)
          .select()
          .single();
        if (error) throw error;
        return data;
      } else {
        const { data, error } = await supabase
          .from('quotation_number_config')
          .insert(updates)
          .select()
          .single();
        if (error) throw error;
        return data;
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['quotation-number-config'] });
      toast({ title: 'Quotation numbering updated' });
    },
    onError: (error: Error) => {
      toast({ title: 'Failed to update', description: error.message, variant: 'destructive' });
    },
  });

  return { config, isLoading, updateConfig };
};

// =====================================================
// DISCOUNT APPROVAL MATRIX
// =====================================================

export interface DiscountRule {
  id: string;
  tenant_id: string | null;
  min_discount_percent: number;
  max_discount_percent: number;
  approver_role: string;
  auto_approve: boolean;
  requires_justification: boolean;
}

export const useDiscountMatrix = () => {
  const queryClient = useQueryClient();
  const { toast } = useToast();

  const { data: rules = [], isLoading } = useQuery({
    queryKey: ['discount-approval-matrix'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('discount_approval_matrix')
        .select('*')
        .order('min_discount_percent', { ascending: true });
      if (error) throw error;
      return data as DiscountRule[];
    },
  });

  const createRule = useMutation({
    mutationFn: async (rule: Omit<DiscountRule, 'id' | 'tenant_id'>) => {
      const { data, error } = await supabase
        .from('discount_approval_matrix')
        .insert(rule)
        .select()
        .single();
      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['discount-approval-matrix'] });
      toast({ title: 'Discount rule created' });
    },
  });

  const updateRule = useMutation({
    mutationFn: async ({ id, ...updates }: { id: string } & Partial<DiscountRule>) => {
      const { data, error } = await supabase
        .from('discount_approval_matrix')
        .update({ ...updates, updated_at: new Date().toISOString() })
        .eq('id', id)
        .select()
        .single();
      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['discount-approval-matrix'] });
      toast({ title: 'Discount rule updated' });
    },
  });

  const deleteRule = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase
        .from('discount_approval_matrix')
        .delete()
        .eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['discount-approval-matrix'] });
      toast({ title: 'Discount rule deleted' });
    },
  });

  const checkDiscountApproval = async (discountPercent: number) => {
    const rule = rules.find(
      r => discountPercent >= r.min_discount_percent && discountPercent <= r.max_discount_percent
    );
    return rule || { approver_role: 'admin', auto_approve: false, requires_justification: true };
  };

  return { rules, isLoading, createRule, updateRule, deleteRule, checkDiscountApproval };
};

// =====================================================
// QUOTATION VERSIONS
// =====================================================

export interface QuotationVersion {
  id: string;
  quotation_id: string;
  version_number: number;
  snapshot_data: Record<string, any>;
  change_summary: string | null;
  created_by: string | null;
  created_at: string;
  is_current: boolean;
  creator?: { id: string; full_name: string; email: string } | null;
}

export const useQuotationVersions = (quotationId?: string) => {
  const { data: versions = [], isLoading } = useQuery({
    queryKey: ['quotation-versions', quotationId],
    queryFn: async () => {
      if (!quotationId) return [];
      const { data, error } = await supabase
        .from('quotation_versions')
        .select(`
          *,
          creator:profiles!quotation_versions_created_by_fkey(id, full_name, email)
        `)
        .eq('quotation_id', quotationId)
        .order('version_number', { ascending: false });
      if (error) throw error;
      return data as unknown as QuotationVersion[];
    },
    enabled: !!quotationId,
  });

  return { versions, isLoading };
};

// =====================================================
// QUOTATION APPROVALS
// =====================================================

export interface QuotationApproval {
  id: string;
  quotation_id: string;
  version_number: number | null;
  approval_type: string;
  requested_by: string | null;
  requested_at: string;
  approver_id: string | null;
  approval_status: string;
  approved_at: string | null;
  rejection_reason: string | null;
  discount_percent: number | null;
  original_amount: number | null;
  discounted_amount: number | null;
  notes: string | null;
  requester?: { id: string; full_name: string; email: string } | null;
  approver?: { id: string; full_name: string; email: string } | null;
}

export const useQuotationApprovals = (quotationId?: string) => {
  const queryClient = useQueryClient();
  const { toast } = useToast();

  const { data: approvals = [], isLoading } = useQuery({
    queryKey: ['quotation-approvals', quotationId],
    queryFn: async () => {
      let query = supabase
        .from('quotation_approvals')
        .select(`
          *,
          requester:profiles!quotation_approvals_requested_by_fkey(id, full_name, email),
          approver:profiles!quotation_approvals_approver_id_fkey(id, full_name, email)
        `)
        .order('created_at', { ascending: false });

      if (quotationId) {
        query = query.eq('quotation_id', quotationId);
      }

      const { data, error } = await query;
      if (error) throw error;
      return data as unknown as QuotationApproval[];
    },
  });

  const { data: pendingApprovals = [] } = useQuery({
    queryKey: ['pending-quotation-approvals'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('quotation_approvals')
        .select(`
          *,
          requester:profiles!quotation_approvals_requested_by_fkey(id, full_name, email),
          quotation:quotations(id, formatted_number, business_name, total_amount)
        `)
        .eq('approval_status', 'pending')
        .order('requested_at', { ascending: true });
      if (error) throw error;
      return data;
    },
  });

  const requestApproval = useMutation({
    mutationFn: async (data: {
      quotation_id: string;
      approval_type: 'quotation' | 'discount';
      discount_percent?: number;
      original_amount?: number;
      discounted_amount?: number;
      notes?: string;
    }) => {
      const { data: userData } = await supabase.auth.getUser();
      if (!userData.user) throw new Error('Not authenticated');

      const { data: result, error } = await supabase
        .from('quotation_approvals')
        .insert({
          ...data,
          requested_by: userData.user.id,
        })
        .select()
        .single();
      if (error) throw error;

      // Update quotation status
      await supabase
        .from('quotations')
        .update({ 
          approval_status: 'pending_approval',
          requires_approval: true,
          approval_required_reason: data.approval_type === 'discount' 
            ? `Discount of ${data.discount_percent}% requires approval`
            : 'Quotation requires approval before sending'
        })
        .eq('id', data.quotation_id);

      return result;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['quotation-approvals'] });
      queryClient.invalidateQueries({ queryKey: ['pending-quotation-approvals'] });
      queryClient.invalidateQueries({ queryKey: ['quotations'] });
      toast({ title: 'Approval requested' });
    },
    onError: (error: Error) => {
      toast({ title: 'Failed to request approval', description: error.message, variant: 'destructive' });
    },
  });

  const processApproval = useMutation({
    mutationFn: async ({ 
      id, 
      action, 
      rejection_reason 
    }: { 
      id: string; 
      action: 'approve' | 'reject'; 
      rejection_reason?: string;
    }) => {
      const { data: userData } = await supabase.auth.getUser();
      if (!userData.user) throw new Error('Not authenticated');

      // Get approval record
      const { data: approval } = await supabase
        .from('quotation_approvals')
        .select('*')
        .eq('id', id)
        .single();

      if (!approval) throw new Error('Approval not found');

      const { data, error } = await supabase
        .from('quotation_approvals')
        .update({
          approval_status: action === 'approve' ? 'approved' : 'rejected',
          approver_id: userData.user.id,
          approved_at: new Date().toISOString(),
          rejection_reason: rejection_reason || null,
        })
        .eq('id', id)
        .select()
        .single();
      if (error) throw error;

      // Update quotation status
      const newStatus = action === 'approve' ? 'approved' : 'rejected';
      const updateData: Record<string, any> = { 
        approval_status: newStatus,
        requires_approval: false,
      };

      if (action === 'approve' && approval.discount_percent) {
        updateData.discount_approved = true;
        updateData.discount_approved_by = userData.user.id;
        updateData.discount_approved_at = new Date().toISOString();
      }

      await supabase
        .from('quotations')
        .update(updateData)
        .eq('id', approval.quotation_id);

      // Log audit
      await supabase.from('quotation_audit_log').insert({
        quotation_id: approval.quotation_id,
        action_type: action === 'approve' ? 'approval_granted' : 'approval_rejected',
        action_by: userData.user.id,
        new_values: { approval_status: newStatus, rejection_reason } as unknown as Json,
        notes: action === 'approve' 
          ? `Quotation approved` 
          : `Quotation rejected: ${rejection_reason}`,
      });

      return data;
    },
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ['quotation-approvals'] });
      queryClient.invalidateQueries({ queryKey: ['pending-quotation-approvals'] });
      queryClient.invalidateQueries({ queryKey: ['quotations'] });
      toast({ 
        title: variables.action === 'approve' ? 'Approved' : 'Rejected',
        description: variables.action === 'approve' 
          ? 'Quotation has been approved'
          : 'Quotation has been rejected'
      });
    },
    onError: (error: Error) => {
      toast({ title: 'Failed to process approval', description: error.message, variant: 'destructive' });
    },
  });

  return { 
    approvals, 
    pendingApprovals,
    isLoading, 
    requestApproval, 
    processApproval 
  };
};
