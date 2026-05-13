import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useTenantFilter } from '@/hooks/useTenantFilter';
import { useAuth } from '@/contexts/AuthContext';
import { toast } from 'sonner';

export type CostSheetStatus = 'draft' | 'pending_approval' | 'approved' | 'rejected' | 'converted';
export type CostSheetSource = 'lead' | 'prospect' | 'deal' | 'manual';

export interface CostSheet {
  id: string;
  tenant_id: string;
  sheet_number: string | null;
  title: string;
  source_type: CostSheetSource;
  source_id: string | null;
  client_id: string | null;
  service_category_id: string | null;
  industry: string | null;
  region: string | null;
  customer_size: string | null;
  currency: string;
  total_cost: number;
  total_markup: number;
  subtotal: number;
  discount_percent: number;
  discount_amount: number;
  tax_percent: number;
  tax_amount: number;
  recommended_price: number;
  final_price: number;
  margin_percent: number;
  status: CostSheetStatus;
  approval_required: boolean;
  approved_by: string | null;
  approved_at: string | null;
  rejection_reason: string | null;
  quotation_id: string | null;
  proposal_id: string | null;
  notes: string | null;
  created_by: string | null;
  created_at: string;
  updated_at: string;
}

export const useCostSheets = (filters?: { status?: CostSheetStatus; source_type?: CostSheetSource }) => {
  const { tenantId } = useTenantFilter();
  return useQuery({
    queryKey: ['cost-sheets', tenantId, filters],
    queryFn: async () => {
      let q = (supabase as any)
        .from('cost_sheets')
        .select('*')
        .eq('tenant_id', tenantId!)
        .is('deleted_at', null)
        .order('created_at', { ascending: false });
      if (filters?.status) q = q.eq('status', filters.status);
      if (filters?.source_type) q = q.eq('source_type', filters.source_type);
      const { data, error } = await q;
      if (error) throw error;
      return (data || []) as CostSheet[];
    },
    enabled: !!tenantId,
  });
};

export const useCostSheet = (id?: string) => {
  return useQuery({
    queryKey: ['cost-sheet', id],
    queryFn: async () => {
      if (!id) return null;
      const { data, error } = await (supabase as any)
        .from('cost_sheets').select('*').eq('id', id).maybeSingle();
      if (error) throw error;
      return data as CostSheet | null;
    },
    enabled: !!id,
  });
};

export const useSaveCostSheet = () => {
  const qc = useQueryClient();
  const { tenantId } = useTenantFilter();
  const { user } = useAuth();
  return useMutation({
    mutationFn: async ({ id, payload }: { id?: string; payload: Partial<CostSheet> }) => {
      if (id) {
        const { error } = await (supabase as any)
          .from('cost_sheets').update(payload).eq('id', id);
        if (error) throw error;
        return id;
      }
      const { data, error } = await (supabase as any)
        .from('cost_sheets')
        .insert({ ...payload, tenant_id: tenantId, created_by: user?.id })
        .select('id').single();
      if (error) throw error;
      return data.id as string;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['cost-sheets'] });
      qc.invalidateQueries({ queryKey: ['cost-sheet'] });
    },
    onError: (e: any) => toast.error(e.message),
  });
};

export const useDeleteCostSheet = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      const { error } = await (supabase as any)
        .from('cost_sheets').update({ deleted_at: new Date().toISOString() }).eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => {
      toast.success('Cost sheet archived');
      qc.invalidateQueries({ queryKey: ['cost-sheets'] });
    },
    onError: (e: any) => toast.error(e.message),
  });
};

export const useCostSheetStatusTransition = () => {
  const qc = useQueryClient();
  const { user } = useAuth();
  return useMutation({
    mutationFn: async ({ id, status, rejection_reason }: { id: string; status: CostSheetStatus; rejection_reason?: string }) => {
      const payload: any = { status };
      if (status === 'approved') {
        payload.approved_by = user?.id;
        payload.approved_at = new Date().toISOString();
        payload.rejection_reason = null;
      }
      if (status === 'rejected') {
        payload.rejection_reason = rejection_reason || 'Rejected';
      }
      const { error } = await (supabase as any).from('cost_sheets').update(payload).eq('id', id);
      if (error) throw error;
    },
    onSuccess: (_, vars) => {
      const labels: Record<CostSheetStatus, string> = {
        draft: 'Returned to draft',
        pending_approval: 'Submitted for approval',
        approved: 'Approved',
        rejected: 'Rejected',
        converted: 'Converted',
      };
      toast.success(labels[vars.status]);
      qc.invalidateQueries({ queryKey: ['cost-sheets'] });
      qc.invalidateQueries({ queryKey: ['cost-sheet'] });
    },
    onError: (e: any) => toast.error(e.message),
  });
};
