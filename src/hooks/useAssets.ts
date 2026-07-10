import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useTenant } from '@/contexts/TenantContext';
import { useToast } from '@/hooks/use-toast';

export interface Asset {
  id: string;
  tenant_id: string;
  asset_tag: string;
  name: string;
  category: string;
  status: string;
  serial_number: string | null;
  vendor: string | null;
  model: string | null;
  manufacturer: string | null;
  purchase_date: string | null;
  purchase_cost: number | null;
  warranty_expiry: string | null;
  location: string | null;
  department: string | null;
  description: string | null;
  specifications: Record<string, any>;
  notes: string | null;
  created_by: string | null;
  created_at: string;
  updated_at: string;
  deleted_at: string | null;
}

export interface AssetAllocation {
  id: string;
  tenant_id: string;
  asset_id: string;
  allocation_type: string;
  allocated_to_client_id: string | null;
  allocated_to_employee_id: string | null;
  allocated_by: string | null;
  allocation_date: string;
  expected_return_date: string | null;
  actual_return_date: string | null;
  condition_at_allocation: string;
  condition_at_return: string | null;
  notes: string | null;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface MaintenanceLog {
  id: string;
  tenant_id: string;
  asset_id: string;
  maintenance_type: string;
  title: string;
  description: string | null;
  performed_by: string | null;
  vendor_name: string | null;
  start_date: string;
  end_date: string | null;
  cost: number;
  parts_used: string | null;
  resolution: string | null;
  is_warranty_claim: boolean;
  created_at: string;
  updated_at: string;
}

export const useAssets = () => {
  const { tenant } = useTenant();
  return useQuery({
    queryKey: ['assets', tenant?.id],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('assets')
        .select('*')
        .is('deleted_at', null)
        .order('created_at', { ascending: false });
      if (error) throw error;
      return data as Asset[];
    },
    enabled: !!tenant?.id,
  });
};

export const useAssetAllocations = (assetId?: string) => {
  return useQuery({
    queryKey: ['asset-allocations', assetId],
    queryFn: async () => {
      let query = supabase.from('asset_allocations').select('*').order('allocation_date', { ascending: false });
      if (assetId) query = query.eq('asset_id', assetId);
      const { data, error } = await query;
      if (error) throw error;
      return data as AssetAllocation[];
    },
  });
};

// Server-side filtered + sorted allocations query
export type AllocSortKey = 'allocation_date' | 'expected_return_date' | 'actual_return_date' | 'allocation_type' | 'is_active' | 'created_at';
export interface AllocQueryParams {
  status?: 'active' | 'returned' | 'all';
  allocationType?: 'employee' | 'client' | 'department' | 'project' | 'all';
  assetIds?: string[]; // pre-filtered from client-side search on asset names/tags
  sortKey?: AllocSortKey;
  sortDir?: 'asc' | 'desc';
  page?: number;
  pageSize?: number;
}

export interface AllocationActivity {
  id: string;
  tenant_id: string;
  allocation_id: string;
  asset_id: string;
  action: string;
  performed_by: string | null;
  notes: string | null;
  metadata: Record<string, any>;
  created_at: string;
}

export const useAllocationsQuery = (params: AllocQueryParams) => {
  const {
    status = 'active',
    allocationType = 'all',
    assetIds,
    sortKey = 'allocation_date',
    sortDir = 'desc',
    page = 0,
    pageSize = 50,
  } = params;

  return useQuery({
    queryKey: ['asset-allocations-query', status, allocationType, assetIds?.join(',') || 'all', sortKey, sortDir, page, pageSize],
    queryFn: async () => {
      let q = supabase.from('asset_allocations').select('*', { count: 'exact' });
      if (status === 'active') q = q.eq('is_active', true);
      else if (status === 'returned') q = q.eq('is_active', false);
      if (allocationType !== 'all') q = q.eq('allocation_type', allocationType as any);
      if (assetIds && assetIds.length > 0) q = q.in('asset_id', assetIds);
      else if (assetIds && assetIds.length === 0) return { rows: [] as AssetAllocation[], count: 0 };
      q = q.order(sortKey, { ascending: sortDir === 'asc', nullsFirst: false });
      q = q.range(page * pageSize, page * pageSize + pageSize - 1);
      const { data, error, count } = await q;
      if (error) throw error;
      return { rows: (data || []) as AssetAllocation[], count: count || 0 };
    },
  });
};

export const useAllocationActivity = (allocationId?: string) => {
  return useQuery({
    queryKey: ['allocation-activity', allocationId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('asset_allocation_activity' as any)
        .select('*')
        .eq('allocation_id', allocationId!)
        .order('created_at', { ascending: false });
      if (error) throw error;
      return (data || []) as unknown as AllocationActivity[];
    },
    enabled: !!allocationId,
  });
};

export const useMaintenanceLogs = (assetId?: string) => {
  return useQuery({
    queryKey: ['maintenance-logs', assetId],
    queryFn: async () => {
      let query = supabase.from('maintenance_logs').select('*').order('start_date', { ascending: false });
      if (assetId) query = query.eq('asset_id', assetId);
      const { data, error } = await query;
      if (error) throw error;
      return data as MaintenanceLog[];
    },
  });
};

export const useCreateAsset = () => {
  const qc = useQueryClient();
  const { toast } = useToast();
  const { tenant } = useTenant();
  return useMutation({
    mutationFn: async (asset: Partial<Asset>) => {
      const { tenant_id: _, ...rest } = asset;
      const { data, error } = await supabase.from('assets').insert({ ...rest, tenant_id: tenant!.id } as any).select().single();
      if (error) throw error;
      return data;
    },
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['assets'] }); toast({ title: 'Asset Created' }); },
    onError: (e) => { toast({ title: 'Error', description: e.message, variant: 'destructive' }); },
  });
};

export const useUpdateAsset = () => {
  const qc = useQueryClient();
  const { toast } = useToast();
  return useMutation({
    mutationFn: async ({ id, ...updates }: Partial<Asset> & { id: string }) => {
      const { error } = await supabase.from('assets').update(updates as any).eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['assets'] }); toast({ title: 'Asset Updated' }); },
    onError: (e) => { toast({ title: 'Error', description: e.message, variant: 'destructive' }); },
  });
};

export const useCreateAllocation = () => {
  const qc = useQueryClient();
  const { toast } = useToast();
  const { tenant } = useTenant();
  return useMutation({
    mutationFn: async (alloc: Partial<AssetAllocation>) => {
      const { data, error } = await supabase.from('asset_allocations').insert({ ...alloc, tenant_id: tenant!.id } as any).select().single();
      if (error) throw error;
      await supabase.from('assets').update({ status: 'allocated' } as any).eq('id', alloc.asset_id!);
      return data;
    },
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['assets'] }); qc.invalidateQueries({ queryKey: ['asset-allocations'] }); toast({ title: 'Asset Allocated' }); },
    onError: (e) => { toast({ title: 'Error', description: e.message, variant: 'destructive' }); },
  });
};

export const useCreateMaintenanceLog = () => {
  const qc = useQueryClient();
  const { toast } = useToast();
  const { tenant } = useTenant();
  return useMutation({
    mutationFn: async (log: Partial<MaintenanceLog>) => {
      const { data, error } = await supabase.from('maintenance_logs').insert({ ...log, tenant_id: tenant!.id } as any).select().single();
      if (error) throw error;
      return data;
    },
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['maintenance-logs'] }); toast({ title: 'Maintenance Log Created' }); },
    onError: (e) => { toast({ title: 'Error', description: e.message, variant: 'destructive' }); },
  });
};
