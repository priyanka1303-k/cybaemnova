import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/hooks/use-toast';
import { useRealtimeSync } from '@/hooks/useRealtimeSync';

export interface PurchasePayment {
  id: string;
  tenant_id: string;
  payment_number: number;
  purchase_order_id: string | null;
  vendor_id: string;
  invoice_number: string | null;
  invoice_date: string | null;
  invoice_amount: number;
  paid_amount: number;
  balance_amount: number;
  currency: string;
  payment_date: string | null;
  payment_method: string;
  payment_reference: string | null;
  due_date: string | null;
  status: string;
  notes: string | null;
  created_by: string;
  created_at: string;
  updated_at: string;
  vendor?: { vendor_name: string };
  purchase_order?: { po_number: number };
  creator?: { full_name: string };
}

export const PAYMENT_STATUSES = ['pending', 'partial', 'paid', 'overdue', 'cancelled'] as const;
export const PAYMENT_STATUS_LABELS: Record<string, string> = {
  pending: 'Pending',
  partial: 'Partial',
  paid: 'Paid',
  overdue: 'Overdue',
  cancelled: 'Cancelled',
};
export const PAYMENT_STATUS_COLORS: Record<string, string> = {
  pending: 'bg-amber-100 text-amber-800 dark:bg-amber-900/30 dark:text-amber-300',
  partial: 'bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-300',
  paid: 'bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-300',
  overdue: 'bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-300',
  cancelled: 'bg-gray-100 text-gray-800 dark:bg-gray-900/30 dark:text-gray-300',
};

export const PAYMENT_METHODS = [
  { value: 'bank_transfer', label: 'Bank Transfer' },
  { value: 'cheque', label: 'Cheque' },
  { value: 'upi', label: 'UPI' },
  { value: 'cash', label: 'Cash' },
  { value: 'credit_card', label: 'Credit Card' },
  { value: 'demand_draft', label: 'Demand Draft' },
] as const;

export const usePurchasePayments = () => {
  const { user } = useAuth();
  const { toast } = useToast();
  const qc = useQueryClient();

  useRealtimeSync({ table: 'purchase_payments', queryKeys: [['purchase_payments']] });

  const query = useQuery({
    queryKey: ['purchase_payments'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('purchase_payments' as any)
        .select('*, vendor:vendors!purchase_payments_vendor_id_fkey(vendor_name), purchase_order:purchase_orders!purchase_payments_purchase_order_id_fkey(po_number), creator:profiles!purchase_payments_created_by_fkey(full_name)')
        .order('created_at', { ascending: false });
      if (error) throw error;
      return (data as unknown as PurchasePayment[]) || [];
    },
    enabled: !!user,
  });

  const createPayment = useMutation({
    mutationFn: async (payload: Record<string, any>) => {
      const { data: profile } = await supabase.from('profiles').select('tenant_id').eq('id', user!.id).single();
      const { error } = await supabase.from('purchase_payments' as any).insert([{
        ...payload,
        created_by: user!.id,
        tenant_id: profile?.tenant_id,
      }]);
      if (error) throw error;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['purchase_payments'] });
      toast({ title: 'Payment recorded successfully' });
    },
    onError: (e: Error) => toast({ title: 'Failed', description: e.message, variant: 'destructive' }),
  });

  const updatePayment = useMutation({
    mutationFn: async ({ id, ...payload }: { id: string } & Record<string, any>) => {
      const { error } = await supabase.from('purchase_payments' as any).update({ ...payload, updated_at: new Date().toISOString() }).eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['purchase_payments'] });
      toast({ title: 'Payment updated' });
    },
    onError: (e: Error) => toast({ title: 'Failed', description: e.message, variant: 'destructive' }),
  });

  const deletePayment = useMutation({
    mutationFn: async (id: string) => {
      const { data: payment } = await supabase.from('purchase_payments' as any).select('status').eq('id', id).single();
      if ((payment as any)?.status === 'paid') {
        throw new Error('Cannot delete a completed payment.');
      }
      const { error } = await supabase.from('purchase_payments' as any).delete().eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['purchase_payments'] });
      toast({ title: 'Payment deleted' });
    },
    onError: (e: Error) => toast({ title: 'Delete failed', description: e.message, variant: 'destructive' }),
  });

  const bulkDeletePayments = useMutation({
    mutationFn: async (ids: string[]) => {
      const { error } = await supabase.from('purchase_payments' as any).delete().in('id', ids);
      if (error) throw error;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['purchase_payments'] });
      toast({ title: 'Payments deleted' });
    },
    onError: (e: Error) => toast({ title: 'Bulk delete failed', description: e.message, variant: 'destructive' }),
  });

  return { ...query, payments: query.data || [], createPayment, updatePayment, deletePayment, bulkDeletePayments };
};
