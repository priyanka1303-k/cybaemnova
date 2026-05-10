import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useTenantFilter } from '@/hooks/useTenantFilter';
import { toast } from 'sonner';

export interface ConfigurationItem {
  id: string;
  tenant_id: string;
  name: string;
  ci_type: string;
  environment: string;
  criticality: string;
  lifecycle_status: string;
  description: string | null;
  ip_address: string | null;
  hostname: string | null;
  vendor: string | null;
  model: string | null;
  serial_number: string | null;
  location: string | null;
  asset_id: string | null;
  owner_id: string | null;
  metadata: Record<string, unknown>;
  created_at: string;
  updated_at: string;
}

export interface CmdbRelationship {
  id: string;
  tenant_id: string;
  parent_ci_id: string;
  child_ci_id: string;
  relationship_type: string;
  notes: string | null;
}

export interface CiHealth {
  ci_id: string;
  status: 'healthy' | 'degraded' | 'down' | 'unknown';
  health_score: number;
  last_check_at: string;
}

export const useCmdbItems = () => {
  const { tenantId } = useTenantFilter();
  return useQuery({
    queryKey: ['cmdb-items', tenantId],
    enabled: !!tenantId,
    queryFn: async () => {
      const { data, error } = await supabase
        .from('cmdb_configuration_items' as any)
        .select('*')
        .order('name', { ascending: true });
      if (error) throw error;
      return (data || []) as unknown as ConfigurationItem[];
    },
  });
};

export const useCmdbItem = (id?: string) => {
  return useQuery({
    queryKey: ['cmdb-item', id],
    enabled: !!id,
    queryFn: async () => {
      const { data, error } = await supabase
        .from('cmdb_configuration_items' as any)
        .select('*')
        .eq('id', id!)
        .maybeSingle();
      if (error) throw error;
      return data as unknown as ConfigurationItem | null;
    },
  });
};

export const useCmdbRelationships = (ciId?: string) => {
  const { tenantId } = useTenantFilter();
  return useQuery({
    queryKey: ['cmdb-rels', tenantId, ciId],
    enabled: !!tenantId,
    queryFn: async () => {
      let q = supabase.from('cmdb_relationships' as any).select('*');
      if (ciId) q = q.or(`parent_ci_id.eq.${ciId},child_ci_id.eq.${ciId}`);
      const { data, error } = await q;
      if (error) throw error;
      return (data || []) as unknown as CmdbRelationship[];
    },
  });
};

export const useCiHealth = () => {
  const { tenantId } = useTenantFilter();
  return useQuery({
    queryKey: ['cmdb-health', tenantId],
    enabled: !!tenantId,
    queryFn: async () => {
      const { data, error } = await supabase
        .from('cmdb_ci_health' as any)
        .select('*');
      if (error) throw error;
      return (data || []) as unknown as CiHealth[];
    },
  });
};

export const useSaveCi = () => {
  const qc = useQueryClient();
  const { tenantId } = useTenantFilter();
  return useMutation({
    mutationFn: async (payload: Partial<ConfigurationItem> & { id?: string }) => {
      const body: any = { ...payload, tenant_id: tenantId };
      if (payload.id) {
        const { error } = await supabase.from('cmdb_configuration_items' as any).update(body).eq('id', payload.id);
        if (error) throw error;
      } else {
        const { error } = await supabase.from('cmdb_configuration_items' as any).insert(body);
        if (error) throw error;
      }
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['cmdb-items'] });
      toast.success('Configuration item saved');
    },
    onError: (e: Error) => toast.error(e.message),
  });
};

export const useDeleteCi = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from('cmdb_configuration_items' as any).delete().eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['cmdb-items'] });
      toast.success('CI deleted');
    },
    onError: (e: Error) => toast.error(e.message),
  });
};

export const useSaveRelationship = () => {
  const qc = useQueryClient();
  const { tenantId } = useTenantFilter();
  return useMutation({
    mutationFn: async (payload: Partial<CmdbRelationship>) => {
      const { error } = await supabase
        .from('cmdb_relationships' as any)
        .insert({ ...payload, tenant_id: tenantId } as any);
      if (error) throw error;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['cmdb-rels'] });
      toast.success('Relationship added');
    },
    onError: (e: Error) => toast.error(e.message),
  });
};
