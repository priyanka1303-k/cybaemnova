import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/hooks/use-toast';
import { useRealtimeSync } from '@/hooks/useRealtimeSync';
import { notifyByRoles } from '@/lib/moduleNotifications';

export interface PurchaseOrder {
  id: string;
  tenant_id: string;
  po_number: number;
  purchase_request_id: string | null;
  vendor_id: string;
  items: any[];
  total_amount: number;
  currency: string;
  tax_amount: number;
  discount_amount: number;
  grand_total: number;
  status: string;
  payment_status: string;
  payment_terms: string | null;
  delivery_date: string | null;
  delivery_address: string | null;
  notes: string | null;
  created_by: string;
  approved_by: string | null;
  approved_at: string | null;
  created_at: string;
  updated_at: string;
  vendor?: { vendor_name: string };
  creator?: { full_name: string };
}

export const PO_STATUSES = ['draft', 'pending_approval', 'approved', 'rejected', 'sent', 'acknowledged', 'in_transit', 'delivered', 'closed', 'cancelled'] as const;

export const PO_STATUS_LABELS: Record<string, string> = {
  draft: 'Draft',
  pending_approval: 'Pending Approval',
  approved: 'Approved',
  rejected: 'Rejected',
  sent: 'Sent to Vendor',
  acknowledged: 'Acknowledged',
  in_transit: 'In Transit',
  delivered: 'Delivered',
  closed: 'Closed',
  cancelled: 'Cancelled',
};

export const usePurchaseOrders = () => {
  const { user } = useAuth();
  const { toast } = useToast();
  const qc = useQueryClient();

  useRealtimeSync({ table: 'purchase_orders', queryKeys: [['purchase_orders']] });

  const query = useQuery({
    queryKey: ['purchase_orders'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('purchase_orders')
        .select('*, vendor:vendors!purchase_orders_vendor_id_fkey(vendor_name), creator:profiles!purchase_orders_created_by_fkey(full_name)')
        .order('created_at', { ascending: false });
      if (error) throw error;
      return (data as unknown as PurchaseOrder[]) || [];
    },
    enabled: !!user,
  });

  const createOrder = useMutation({
    mutationFn: async (payload: Record<string, any>) => {
      const { data: profile } = await supabase.from('profiles').select('tenant_id').eq('id', user!.id).single();
      const { error } = await supabase.from('purchase_orders').insert([{
        ...payload,
        created_by: user!.id,
        tenant_id: profile?.tenant_id,
      }] as any);
      if (error) throw error;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['purchase_orders'] });
      toast({ title: 'Purchase order created' });
      notifyByRoles({
        roles: ['admin', 'tenant_admin', 'purchase_manager', 'purchase_executive'],
        additionalUserIds: [user?.id],
        eventType: 'purchase_order_created',
        title: 'New Purchase Order',
        message: 'A new purchase order has been created.',
        module: 'purchase',
        entityType: 'purchase_order',
      });
    },
    onError: (e: Error) => toast({ title: 'Failed', description: e.message, variant: 'destructive' }),
  });

  const updateOrder = useMutation({
    mutationFn: async ({ id, ...payload }: { id: string } & Record<string, any>) => {
      const { error } = await supabase.from('purchase_orders').update({ ...payload, updated_at: new Date().toISOString() } as any).eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['purchase_orders'] });
      toast({ title: 'Order updated' });
      notifyByRoles({
        roles: ['admin', 'purchase_manager'],
        additionalUserIds: [user?.id],
        eventType: 'purchase_order_updated',
        title: 'Purchase Order Updated',
        message: 'A purchase order has been updated.',
        module: 'purchase',
        entityType: 'purchase_order',
      });
    },
    onError: (e: Error) => toast({ title: 'Failed', description: e.message, variant: 'destructive' }),
  });

  const deleteOrder = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from('purchase_orders').delete().eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['purchase_orders'] });
      toast({ title: 'Purchase order deleted' });
    },
    onError: (e: Error) => toast({ title: 'Delete failed', description: e.message, variant: 'destructive' }),
  });

  const bulkDeleteOrders = useMutation({
    mutationFn: async (ids: string[]) => {
      const { error } = await supabase.from('purchase_orders').delete().in('id', ids);
      if (error) throw error;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['purchase_orders'] });
      toast({ title: 'Purchase orders deleted' });
    },
    onError: (e: Error) => toast({ title: 'Bulk delete failed', description: e.message, variant: 'destructive' }),
  });

  return { ...query, orders: query.data || [], createOrder, updateOrder, deleteOrder, bulkDeleteOrders };
};
