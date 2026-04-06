import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/hooks/use-toast';
import { useRealtimeSync } from '@/hooks/useRealtimeSync';

export interface InventoryItem {
  id: string;
  tenant_id: string;
  item_name: string;
  item_description: string | null;
  category: string;
  sku: string | null;
  quantity: number;
  unit: string;
  unit_cost: number;
  total_value: number;
  location: string | null;
  grn_id: string | null;
  purchase_order_id: string | null;
  vendor_id: string | null;
  assigned_to: string | null;
  assigned_type: string;
  assigned_entity_id: string | null;
  asset_linked: boolean;
  asset_id: string | null;
  status: string;
  warranty_expiry: string | null;
  notes: string | null;
  created_by: string | null;
  created_at: string;
  updated_at: string;
  vendor?: { vendor_name: string };
  assignee?: { full_name: string };
}

export const INVENTORY_STATUSES = ['in_stock', 'assigned', 'consumed', 'returned', 'damaged'] as const;
export const INVENTORY_STATUS_LABELS: Record<string, string> = {
  in_stock: 'In Stock',
  assigned: 'Assigned',
  consumed: 'Consumed',
  returned: 'Returned',
  damaged: 'Damaged',
};
export const INVENTORY_STATUS_COLORS: Record<string, string> = {
  in_stock: 'bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-300',
  assigned: 'bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-300',
  consumed: 'bg-gray-100 text-gray-800 dark:bg-gray-900/30 dark:text-gray-300',
  returned: 'bg-amber-100 text-amber-800 dark:bg-amber-900/30 dark:text-amber-300',
  damaged: 'bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-300',
};

export const INVENTORY_CATEGORIES = ['general', 'hardware', 'software', 'office_supplies', 'infrastructure', 'consumables'] as const;

export const useProcurementInventory = () => {
  const { user } = useAuth();
  const { toast } = useToast();
  const qc = useQueryClient();

  useRealtimeSync({ table: 'procurement_inventory', queryKeys: [['procurement_inventory']] });

  const query = useQuery({
    queryKey: ['procurement_inventory'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('procurement_inventory' as any)
        .select('*, vendor:vendors!procurement_inventory_vendor_id_fkey(vendor_name), assignee:profiles!procurement_inventory_assigned_to_fkey(full_name)')
        .order('created_at', { ascending: false });
      if (error) throw error;
      return (data as unknown as InventoryItem[]) || [];
    },
    enabled: !!user,
  });

  const createItem = useMutation({
    mutationFn: async (payload: Record<string, any>) => {
      const { data: profile } = await supabase.from('profiles').select('tenant_id').eq('id', user!.id).single();
      const { error } = await supabase.from('procurement_inventory' as any).insert([{
        ...payload,
        created_by: user!.id,
        tenant_id: profile?.tenant_id,
      }]);
      if (error) throw error;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['procurement_inventory'] });
      toast({ title: 'Inventory item added' });
    },
    onError: (e: Error) => toast({ title: 'Failed', description: e.message, variant: 'destructive' }),
  });

  const updateItem = useMutation({
    mutationFn: async ({ id, ...payload }: { id: string } & Record<string, any>) => {
      const { error } = await supabase.from('procurement_inventory' as any)
        .update({ ...payload, updated_at: new Date().toISOString() }).eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['procurement_inventory'] });
      toast({ title: 'Inventory updated' });
    },
    onError: (e: Error) => toast({ title: 'Failed', description: e.message, variant: 'destructive' }),
  });

  // Auto-add inventory from GRN
  const addFromGRN = useMutation({
    mutationFn: async (grn: { id: string; vendor_id: string; purchase_order_id: string | null; items: any[]; total_received_qty: number }) => {
      const { data: profile } = await supabase.from('profiles').select('tenant_id').eq('id', user!.id).single();
      
      // If GRN has detailed items, create per item; otherwise create a single entry
      const items = grn.items && grn.items.length > 0 ? grn.items : [{ 
        item_name: 'GRN Items', 
        quantity: grn.total_received_qty, 
        unit_cost: 0 
      }];

      const inventoryItems = items.map((item: any) => ({
        tenant_id: profile?.tenant_id,
        item_name: item.item_name || item.name || 'Unnamed Item',
        item_description: item.description || null,
        category: item.category || 'general',
        quantity: Number(item.quantity || item.received_qty || 0),
        unit: item.unit || 'pcs',
        unit_cost: Number(item.unit_cost || item.price || 0),
        grn_id: grn.id,
        purchase_order_id: grn.purchase_order_id,
        vendor_id: grn.vendor_id,
        status: 'in_stock',
        created_by: user!.id,
      }));

      const { error } = await supabase.from('procurement_inventory' as any).insert(inventoryItems);
      if (error) throw error;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['procurement_inventory'] });
      toast({ title: 'Inventory synced from GRN' });
    },
    onError: (e: Error) => toast({ title: 'Failed to sync inventory', description: e.message, variant: 'destructive' }),
  });

  const deleteItem = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from('procurement_inventory' as any).delete().eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['procurement_inventory'] });
      toast({ title: 'Inventory item deleted' });
    },
    onError: (e: Error) => toast({ title: 'Delete failed', description: e.message, variant: 'destructive' }),
  });

  const bulkDeleteItems = useMutation({
    mutationFn: async (ids: string[]) => {
      const { error } = await supabase.from('procurement_inventory' as any).delete().in('id', ids);
      if (error) throw error;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['procurement_inventory'] });
      toast({ title: 'Inventory items deleted' });
    },
    onError: (e: Error) => toast({ title: 'Bulk delete failed', description: e.message, variant: 'destructive' }),
  });

  return { ...query, inventory: query.data || [], createItem, updateItem, addFromGRN, deleteItem, bulkDeleteItems };
};
