import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';
import { useTenantFilter } from '@/hooks/useTenantFilter';

export interface SalesOrderItem {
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
  tax_amount: number;
  total: number;
}

export interface SalesOrder {
  id: string;
  tenant_id: string;
  so_number: string;
  quotation_id: string | null;
  business_name: string;
  contact_person: string | null;
  contact_email: string | null;
  contact_phone: string | null;
  billing_address: string | null;
  shipping_address: string | null;
  client_gstin: string | null;
  client_state: string | null;
  place_of_supply: string | null;
  currency: string;
  subtotal: number;
  discount_amount: number;
  taxable_amount: number;
  cgst_amount: number;
  sgst_amount: number;
  igst_amount: number;
  total_amount: number;
  status: 'draft' | 'approved' | 'processing' | 'completed' | 'cancelled';
  expected_delivery: string | null;
  notes: string | null;
  terms_conditions: string | null;
  owner_id: string | null;
  created_by: string;
  created_at: string;
  updated_at: string;
}

export const useSalesOrders = () => {
  const { tenantId } = useTenantFilter();
  return useQuery({
    queryKey: ['sales_orders', tenantId],
    queryFn: async () => {
      if (!tenantId) return [];
      const { data, error } = await (supabase as any)
        .from('sales_orders')
        .select('*')
        .eq('tenant_id', tenantId)
        .order('created_at', { ascending: false });
      if (error) throw error;
      return (data || []) as SalesOrder[];
    },
    enabled: !!tenantId,
  });
};

export const useSalesOrder = (id?: string) => {
  return useQuery({
    queryKey: ['sales_order', id],
    queryFn: async () => {
      if (!id) return null;
      const [order, items] = await Promise.all([
        (supabase as any).from('sales_orders').select('*').eq('id', id).maybeSingle(),
        (supabase as any).from('sales_order_items').select('*').eq('sales_order_id', id).order('position'),
      ]);
      if (order.error) throw order.error;
      if (items.error) throw items.error;
      return { order: order.data as SalesOrder, items: (items.data || []) as SalesOrderItem[] };
    },
    enabled: !!id,
  });
};

export const useSaveSalesOrder = () => {
  const qc = useQueryClient();
  const { toast } = useToast();
  const { tenantId } = useTenantFilter();
  return useMutation({
    mutationFn: async ({ order, items, id }: { order: Partial<SalesOrder>; items: SalesOrderItem[]; id?: string }) => {
      if (!tenantId) throw new Error('No tenant context');
      const user = (await supabase.auth.getUser()).data.user;
      if (!user) throw new Error('Not authenticated');
      let soId = id;
      if (id) {
        const { error } = await (supabase as any).from('sales_orders').update(order).eq('id', id);
        if (error) throw error;
      } else {
        const so_number = order.so_number || `SO/${new Date().getFullYear()}/${Date.now().toString(36).toUpperCase()}`;
        const { data, error } = await (supabase as any)
          .from('sales_orders')
          .insert({ ...order, tenant_id: tenantId, created_by: user.id, so_number })
          .select()
          .single();
        if (error) throw error;
        soId = data.id;
      }
      // Replace items
      await (supabase as any).from('sales_order_items').delete().eq('sales_order_id', soId);
      if (items.length) {
        const rows = items.map((it, idx) => ({ ...it, position: idx + 1, sales_order_id: soId, id: undefined }));
        const { error: e2 } = await (supabase as any).from('sales_order_items').insert(rows);
        if (e2) throw e2;
      }
      return soId!;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['sales_orders'] });
      qc.invalidateQueries({ queryKey: ['sales_order'] });
      toast({ title: 'Sales order saved' });
    },
    onError: (e: Error) => toast({ title: 'Save failed', description: e.message, variant: 'destructive' }),
  });
};
