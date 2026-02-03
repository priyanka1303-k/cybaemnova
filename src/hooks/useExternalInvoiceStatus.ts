import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';

export interface ExternalInvoiceStatus {
  id: string;
  tenant_id: string | null;
  closure_id: string;
  proforma_id: string | null;
  invoice_generated: boolean;
  external_system: string | null;
  external_invoice_number: string | null;
  external_invoice_date: string | null;
  invoice_amount: number | null;
  currency: string;
  payment_status: string;
  payment_received: number;
  last_payment_date: string | null;
  sync_status: string;
  last_sync_at: string | null;
  sync_error: string | null;
  notes: string | null;
  updated_by: string | null;
  created_at: string;
  updated_at: string;
  updater?: { id: string; full_name: string; email: string } | null;
}

export const EXTERNAL_SYSTEMS = [
  { value: 'zoho_books', label: 'Zoho Books' },
  { value: 'quickbooks', label: 'QuickBooks' },
  { value: 'tally', label: 'Tally' },
  { value: 'other', label: 'Other' },
];

export const PAYMENT_STATUSES = [
  { value: 'pending', label: 'Pending' },
  { value: 'partial', label: 'Partial' },
  { value: 'paid', label: 'Paid' },
];

export const useExternalInvoiceStatus = (closureId?: string) => {
  const queryClient = useQueryClient();
  const { toast } = useToast();

  const { data: invoiceStatus, isLoading } = useQuery({
    queryKey: ['external-invoice-status', closureId],
    queryFn: async () => {
      if (!closureId) return null;
      
      const { data, error } = await supabase
        .from('external_invoice_status')
        .select(`
          *,
          updater:profiles!external_invoice_status_updated_by_fkey(id, full_name, email)
        `)
        .eq('closure_id', closureId)
        .single();
      
      if (error && error.code !== 'PGRST116') throw error;
      return data as unknown as ExternalInvoiceStatus | null;
    },
    enabled: !!closureId,
  });

  const createOrUpdateStatus = useMutation({
    mutationFn: async (data: {
      closure_id: string;
      invoice_generated?: boolean;
      external_system?: string;
      external_invoice_number?: string;
      external_invoice_date?: string;
      invoice_amount?: number;
      currency?: string;
      payment_status?: string;
      payment_received?: number;
      last_payment_date?: string;
      notes?: string;
    }) => {
      const { data: userData } = await supabase.auth.getUser();
      if (!userData.user) throw new Error('Not authenticated');

      // Check if record exists
      const { data: existing } = await supabase
        .from('external_invoice_status')
        .select('id')
        .eq('closure_id', data.closure_id)
        .single();

      const payload = {
        ...data,
        updated_by: userData.user.id,
        updated_at: new Date().toISOString(),
      };

      if (existing) {
        const { data: result, error } = await supabase
          .from('external_invoice_status')
          .update(payload)
          .eq('id', existing.id)
          .select()
          .single();
        if (error) throw error;
        return result;
      } else {
        const { data: result, error } = await supabase
          .from('external_invoice_status')
          .insert(payload)
          .select()
          .single();
        if (error) throw error;
        return result;
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['external-invoice-status'] });
      toast({ title: 'Invoice status updated' });
    },
    onError: (error: Error) => {
      toast({ title: 'Failed to update', description: error.message, variant: 'destructive' });
    },
  });

  const updatePaymentStatus = useMutation({
    mutationFn: async ({ 
      closureId, 
      payment_status, 
      payment_received,
      last_payment_date,
    }: { 
      closureId: string;
      payment_status: 'pending' | 'partial' | 'paid';
      payment_received?: number;
      last_payment_date?: string;
    }) => {
      const { data: userData } = await supabase.auth.getUser();
      if (!userData.user) throw new Error('Not authenticated');

      // Check if record exists
      const { data: existing } = await supabase
        .from('external_invoice_status')
        .select('id')
        .eq('closure_id', closureId)
        .single();

      const payload = {
        closure_id: closureId,
        payment_status,
        payment_received: payment_received || 0,
        last_payment_date: last_payment_date || null,
        updated_by: userData.user.id,
        updated_at: new Date().toISOString(),
      };

      if (existing) {
        const { data, error } = await supabase
          .from('external_invoice_status')
          .update(payload)
          .eq('id', existing.id)
          .select()
          .single();
        if (error) throw error;
        return data;
      } else {
        const { data, error } = await supabase
          .from('external_invoice_status')
          .insert(payload)
          .select()
          .single();
        if (error) throw error;
        return data;
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['external-invoice-status'] });
      toast({ title: 'Payment status updated' });
    },
  });

  return {
    invoiceStatus,
    isLoading,
    createOrUpdateStatus,
    updatePaymentStatus,
  };
};

// Hook for listing all external invoice statuses (for admin/billing views)
export const useAllExternalInvoiceStatuses = () => {
  const { data: statuses = [], isLoading } = useQuery({
    queryKey: ['all-external-invoice-statuses'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('external_invoice_status')
        .select(`
          *,
          closure:closures(id, deal_number, business_name, amount),
          updater:profiles!external_invoice_status_updated_by_fkey(id, full_name, email)
        `)
        .order('updated_at', { ascending: false });
      if (error) throw error;
      return data;
    },
  });

  return { statuses, isLoading };
};
