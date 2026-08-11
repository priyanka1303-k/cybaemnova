import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/hooks/use-toast';
import { useRealtimeSync } from '@/hooks/useRealtimeSync';

export interface Vendor {
  id: string;
  tenant_id: string;
  vendor_name: string;
  contact_person: string | null;
  email: string | null;
  phone: string | null;
  address: string | null;
  city: string | null;
  country: string | null;
  gst_number: string | null;
  pan_number: string | null;
  bank_details: any;
  payment_terms: string | null;
  category: string;
  rating: number;
  is_active: boolean;
  notes: string | null;
  created_by: string | null;
  created_at: string;
  updated_at: string;
}

export const VENDOR_CATEGORIES = ['general', 'hardware', 'software', 'services', 'office_supplies', 'infrastructure'] as const;

export const VENDOR_CATEGORY_LABELS: Record<string, string> = {
  general: 'General',
  hardware: 'Hardware',
  software: 'Software',
  services: 'Services',
  office_supplies: 'Office Supplies',
  infrastructure: 'Infrastructure',
};

export const useVendors = () => {
  const { user } = useAuth();
  const { toast } = useToast();
  const qc = useQueryClient();

  useRealtimeSync({ table: 'vendors', queryKeys: [['vendors']] });

  const query = useQuery({
    queryKey: ['vendors'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('vendors')
        .select('*')
        .order('vendor_name');
      if (error) throw error;
      return (data as unknown as Vendor[]) || [];
    },
    enabled: !!user,
  });

  const createVendor = useMutation({
    mutationFn: async (payload: Record<string, any>) => {
      const { data: profile } = await supabase.from('profiles').select('tenant_id').eq('id', user!.id).single();
      const { error } = await supabase.from('vendors').insert([{
        ...payload,
        created_by: user!.id,
        tenant_id: profile?.tenant_id,
      }] as any);
      if (error) throw error;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['vendors'] });
      toast({ title: 'Vendor created' });
    },
    onError: (e: Error) => toast({ title: 'Failed', description: e.message, variant: 'destructive' }),
  });

  const updateVendor = useMutation({
    mutationFn: async ({ id, ...payload }: { id: string } & Record<string, any>) => {
      const { error } = await supabase.from('vendors').update({ ...payload, updated_at: new Date().toISOString() } as any).eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['vendors'] });
      toast({ title: 'Vendor updated' });
    },
    onError: (e: Error) => toast({ title: 'Failed', description: e.message, variant: 'destructive' }),
  });

  const deleteVendor = useMutation({
    mutationFn: async (id: string) => {
      // Check for active POs
      const { count: poCount } = await supabase
        .from('purchase_orders')
        .select('id', { count: 'exact', head: false })
        .eq('vendor_id', id)
        .not('status', 'in', '("closed","cancelled")');
      if (poCount && poCount > 0) {
        throw new Error(`Cannot delete: vendor has ${poCount} active purchase order(s).`);
      }
      const { error } = await supabase.from('vendors').delete().eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['vendors'] });
      toast({ title: 'Vendor deleted' });
    },
    onError: (e: Error) => toast({ title: 'Delete failed', description: e.message, variant: 'destructive' }),
  });

  const bulkDeleteVendors = useMutation({
    mutationFn: async (ids: string[]) => {
      const { error } = await supabase.from('vendors').delete().in('id', ids);
      if (error) throw error;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['vendors'] });
      toast({ title: 'Vendors deleted' });
    },
    onError: (e: Error) => toast({ title: 'Bulk delete failed', description: e.message, variant: 'destructive' }),
  });

  return { ...query, vendors: query.data || [], createVendor, updateVendor, deleteVendor, bulkDeleteVendors };
};
