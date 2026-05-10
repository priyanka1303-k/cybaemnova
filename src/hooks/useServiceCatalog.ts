import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useTenantFilter } from '@/hooks/useTenantFilter';
import { toast } from 'sonner';

export interface ServiceCatalogItem {
  id: string;
  tenant_id: string;
  name: string;
  category: string;
  description: string | null;
  icon: string | null;
  sla_hours: number;
  requires_approval: boolean;
  approver_role: string | null;
  form_schema: Array<{ key: string; label: string; type: string; required?: boolean; options?: string[] }>;
  is_active: boolean;
  display_order: number;
  created_at: string;
  updated_at: string;
}

export const useServiceCatalog = (activeOnly = true) => {
  const { tenantId } = useTenantFilter();
  return useQuery({
    queryKey: ['service-catalog', tenantId, activeOnly],
    enabled: !!tenantId,
    queryFn: async () => {
      let q = supabase.from('service_catalog_items' as any).select('*').order('display_order', { ascending: true });
      if (activeOnly) q = q.eq('is_active', true);
      const { data, error } = await q;
      if (error) throw error;
      return (data || []) as unknown as ServiceCatalogItem[];
    },
  });
};

export const useSaveCatalogItem = () => {
  const qc = useQueryClient();
  const { tenantId } = useTenantFilter();
  return useMutation({
    mutationFn: async (payload: Partial<ServiceCatalogItem> & { id?: string }) => {
      const body: any = { ...payload, tenant_id: tenantId };
      if (payload.id) {
        const { error } = await supabase.from('service_catalog_items' as any).update(body).eq('id', payload.id);
        if (error) throw error;
      } else {
        const { error } = await supabase.from('service_catalog_items' as any).insert(body);
        if (error) throw error;
      }
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['service-catalog'] });
      toast.success('Catalog item saved');
    },
    onError: (e: Error) => toast.error(e.message),
  });
};
