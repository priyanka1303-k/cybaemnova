import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/hooks/use-toast';
import { useRealtimeSync } from '@/hooks/useRealtimeSync';

export interface GoodsReceivedNote {
  id: string;
  tenant_id: string;
  grn_number: number;
  purchase_order_id: string | null;
  vendor_id: string;
  received_date: string;
  received_by: string;
  items: any[];
  total_ordered_qty: number;
  total_received_qty: number;
  total_rejected_qty: number;
  quality_status: string;
  inspection_notes: string | null;
  status: string;
  attachments: any[];
  notes: string | null;
  created_at: string;
  updated_at: string;
  vendor?: { vendor_name: string };
  purchase_order?: { po_number: number };
  receiver?: { full_name: string };
}

export const GRN_STATUSES = ['draft', 'submitted', 'verified', 'closed'] as const;
export const GRN_STATUS_LABELS: Record<string, string> = {
  draft: 'Draft',
  submitted: 'Submitted',
  verified: 'Verified',
  closed: 'Closed',
};
export const GRN_STATUS_COLORS: Record<string, string> = {
  draft: 'bg-slate-100 text-slate-700 dark:bg-slate-800/40 dark:text-slate-300',
  submitted: 'bg-amber-100 text-amber-800 dark:bg-amber-900/30 dark:text-amber-300',
  verified: 'bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-300',
  closed: 'bg-gray-100 text-gray-800 dark:bg-gray-900/30 dark:text-gray-300',
};

export const QUALITY_STATUS_LABELS: Record<string, string> = {
  pending: 'Pending',
  accepted: 'Accepted',
  partial: 'Partial Accept',
  rejected: 'Rejected',
};
export const QUALITY_STATUS_COLORS: Record<string, string> = {
  pending: 'bg-amber-100 text-amber-800 dark:bg-amber-900/30 dark:text-amber-300',
  accepted: 'bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-300',
  partial: 'bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-300',
  rejected: 'bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-300',
};

export const useGoodsReceived = () => {
  const { user } = useAuth();
  const { toast } = useToast();
  const qc = useQueryClient();

  useRealtimeSync({ table: 'goods_received_notes', queryKeys: [['goods_received_notes']] });

  const query = useQuery({
    queryKey: ['goods_received_notes'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('goods_received_notes' as any)
        .select('*, vendor:vendors!goods_received_notes_vendor_id_fkey(vendor_name), purchase_order:purchase_orders!goods_received_notes_purchase_order_id_fkey(po_number), receiver:profiles!goods_received_notes_received_by_fkey(full_name)')
        .order('created_at', { ascending: false });
      if (error) throw error;
      return (data as unknown as GoodsReceivedNote[]) || [];
    },
    enabled: !!user,
  });

  const createGRN = useMutation({
    mutationFn: async (payload: Record<string, any>) => {
      const { data: profile } = await supabase.from('profiles').select('tenant_id').eq('id', user!.id).single();
      const { error } = await supabase.from('goods_received_notes' as any).insert([{
        ...payload,
        received_by: user!.id,
        tenant_id: profile?.tenant_id,
      }]);
      if (error) throw error;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['goods_received_notes'] });
      toast({ title: 'GRN created successfully' });
    },
    onError: (e: Error) => toast({ title: 'Failed', description: e.message, variant: 'destructive' }),
  });

  const updateGRN = useMutation({
    mutationFn: async ({ id, ...payload }: { id: string } & Record<string, any>) => {
      const { error } = await supabase.from('goods_received_notes' as any).update({ ...payload, updated_at: new Date().toISOString() }).eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['goods_received_notes'] });
      toast({ title: 'GRN updated' });
    },
    onError: (e: Error) => toast({ title: 'Failed', description: e.message, variant: 'destructive' }),
  });

  const deleteGRN = useMutation({
    mutationFn: async (id: string) => {
      // Check for linked payments
      const { count } = await supabase
        .from('purchase_payments' as any)
        .select('id', { count: 'exact', head: false })
        .eq('grn_id', id);
      if (count && count > 0) {
        throw new Error(`Cannot delete: GRN has ${count} linked payment(s).`);
      }
      const { error } = await supabase.from('goods_received_notes' as any).delete().eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['goods_received_notes'] });
      toast({ title: 'GRN deleted' });
    },
    onError: (e: Error) => toast({ title: 'Delete failed', description: e.message, variant: 'destructive' }),
  });

  const bulkDeleteGRNs = useMutation({
    mutationFn: async (ids: string[]) => {
      const { error } = await supabase.from('goods_received_notes' as any).delete().in('id', ids);
      if (error) throw error;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['goods_received_notes'] });
      toast({ title: 'GRNs deleted' });
    },
    onError: (e: Error) => toast({ title: 'Bulk delete failed', description: e.message, variant: 'destructive' }),
  });

  return { ...query, grns: query.data || [], createGRN, updateGRN, deleteGRN, bulkDeleteGRNs };
};
