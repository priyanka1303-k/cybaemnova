import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';
import { useTenantFilter } from '@/hooks/useTenantFilter';

export interface GstInvoiceItem {
  id?: string;
  position: number;
  item_name: string;
  description?: string;
  hsn_sac_code?: string;
  quantity: number;
  unit?: string;
  rate: number;
  discount_percent: number;
  tax_rate: number;
  taxable_amount: number;
  cgst_amount: number;
  sgst_amount: number;
  igst_amount: number;
  total: number;
}

export interface GstInvoice {
  id: string;
  tenant_id: string;
  invoice_number: string;
  invoice_type: string;
  sales_order_id: string | null;
  business_name: string;
  contact_person: string | null;
  contact_email: string | null;
  billing_address: string | null;
  client_gstin: string | null;
  client_state: string | null;
  place_of_supply: string | null;
  supplier_gstin: string | null;
  supplier_state: string | null;
  is_inter_state: boolean;
  currency: string;
  invoice_date: string;
  due_date: string | null;
  subtotal: number;
  discount_amount: number;
  taxable_amount: number;
  cgst_amount: number;
  sgst_amount: number;
  igst_amount: number;
  round_off: number;
  total_amount: number;
  amount_paid: number;
  amount_due: number;
  status: 'draft' | 'sent' | 'partial' | 'paid' | 'overdue' | 'cancelled';
  notes: string | null;
  terms_conditions: string | null;
  created_by: string;
  created_at: string;
  updated_at: string;
}

export const useGstInvoices = () => {
  const { tenantId } = useTenantFilter();
  return useQuery({
    queryKey: ['gst_invoices', tenantId],
    queryFn: async () => {
      if (!tenantId) return [];
      const { data, error } = await (supabase as any)
        .from('gst_invoices')
        .select('*')
        .eq('tenant_id', tenantId)
        .order('created_at', { ascending: false });
      if (error) throw error;
      return (data || []) as GstInvoice[];
    },
    enabled: !!tenantId,
  });
};

export const useGstInvoice = (id?: string) => {
  return useQuery({
    queryKey: ['gst_invoice', id],
    queryFn: async () => {
      if (!id) return null;
      const [inv, items, payments] = await Promise.all([
        (supabase as any).from('gst_invoices').select('*').eq('id', id).maybeSingle(),
        (supabase as any).from('gst_invoice_items').select('*').eq('invoice_id', id).order('position'),
        (supabase as any).from('gst_invoice_payments').select('*').eq('invoice_id', id).order('payment_date', { ascending: false }),
      ]);
      if (inv.error) throw inv.error;
      return {
        invoice: inv.data as GstInvoice,
        items: (items.data || []) as GstInvoiceItem[],
        payments: (payments.data || []) as any[],
      };
    },
    enabled: !!id,
  });
};

export const useSaveGstInvoice = () => {
  const qc = useQueryClient();
  const { toast } = useToast();
  const { tenantId } = useTenantFilter();
  return useMutation({
    mutationFn: async ({ invoice, items, id }: { invoice: Partial<GstInvoice>; items: GstInvoiceItem[]; id?: string }) => {
      if (!tenantId) throw new Error('No tenant context');
      const user = (await supabase.auth.getUser()).data.user;
      if (!user) throw new Error('Not authenticated');
      let invId = id;
      if (id) {
        const { error } = await (supabase as any).from('gst_invoices').update(invoice).eq('id', id);
        if (error) throw error;
      } else {
        const inv_num = invoice.invoice_number || `INV/${new Date().getFullYear()}/${Date.now().toString(36).toUpperCase()}`;
        const { data, error } = await (supabase as any)
          .from('gst_invoices')
          .insert({ ...invoice, tenant_id: tenantId, created_by: user.id, invoice_number: inv_num, amount_due: invoice.total_amount || 0 })
          .select()
          .single();
        if (error) throw error;
        invId = data.id;
      }
      await (supabase as any).from('gst_invoice_items').delete().eq('invoice_id', invId);
      if (items.length) {
        const rows = items.map((it, idx) => ({ ...it, position: idx + 1, invoice_id: invId, id: undefined }));
        const { error: e2 } = await (supabase as any).from('gst_invoice_items').insert(rows);
        if (e2) throw e2;
      }
      return invId!;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['gst_invoices'] });
      qc.invalidateQueries({ queryKey: ['gst_invoice'] });
      toast({ title: 'Invoice saved' });
    },
    onError: (e: Error) => toast({ title: 'Save failed', description: e.message, variant: 'destructive' }),
  });
};

export const useRecordPayment = () => {
  const qc = useQueryClient();
  const { toast } = useToast();
  const { tenantId } = useTenantFilter();
  return useMutation({
    mutationFn: async (payload: { invoice_id: string; amount: number; payment_date: string; method: string; reference_number?: string; bank_name?: string; notes?: string }) => {
      if (!tenantId) throw new Error('No tenant');
      const user = (await supabase.auth.getUser()).data.user;
      if (!user) throw new Error('Not authenticated');
      const { error } = await (supabase as any)
        .from('gst_invoice_payments')
        .insert({ ...payload, tenant_id: tenantId, recorded_by: user.id });
      if (error) throw error;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['gst_invoices'] });
      qc.invalidateQueries({ queryKey: ['gst_invoice'] });
      toast({ title: 'Payment recorded' });
    },
    onError: (e: Error) => toast({ title: 'Failed', description: e.message, variant: 'destructive' }),
  });
};
