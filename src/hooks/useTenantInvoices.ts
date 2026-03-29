import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';

export interface TenantInvoice {
  id: string;
  tenant_id: string;
  invoice_number: string;
  country_code: string;
  currency: string;
  subtotal: number;
  tax_name: string | null;
  tax_rate: number;
  tax_amount: number;
  total_amount: number;
  tax_id: string | null;
  invoice_type: string;
  status: string;
  billing_period_start: string | null;
  billing_period_end: string | null;
  due_date: string | null;
  paid_at: string | null;
  line_items: any[];
  billing_address: Record<string, any>;
  notes: string | null;
  created_at: string;
}

export const useTenantInvoices = (tenantId?: string) => {
  const queryClient = useQueryClient();
  const { toast } = useToast();

  const { data: invoices = [], isLoading } = useQuery({
    queryKey: ['tenant-invoices', tenantId],
    queryFn: async () => {
      let query = (supabase as any)
        .from('tenant_invoices')
        .select('*')
        .order('created_at', { ascending: false });
      if (tenantId) query = query.eq('tenant_id', tenantId);
      const { data, error } = await query;
      if (error) throw error;
      return data as TenantInvoice[];
    },
  });

  const createInvoice = useMutation({
    mutationFn: async (data: Partial<TenantInvoice>) => {
      const { data: result, error } = await (supabase as any)
        .from('tenant_invoices')
        .insert(data)
        .select()
        .single();
      if (error) throw error;
      return result;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['tenant-invoices'] });
      toast({ title: 'Invoice created' });
    },
    onError: (e: Error) => {
      toast({ title: 'Failed to create invoice', description: e.message, variant: 'destructive' });
    },
  });

  const updateStatus = useMutation({
    mutationFn: async ({ id, status, paid_at }: { id: string; status: string; paid_at?: string }) => {
      const updates: any = { status, updated_at: new Date().toISOString() };
      if (paid_at) updates.paid_at = paid_at;
      const { error } = await (supabase as any)
        .from('tenant_invoices')
        .update(updates)
        .eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['tenant-invoices'] });
      toast({ title: 'Invoice updated' });
    },
  });

  return { invoices, isLoading, createInvoice, updateStatus };
};
