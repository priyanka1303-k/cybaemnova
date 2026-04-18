import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useTenantFilter } from '@/hooks/useTenantFilter';
import { useToast } from '@/hooks/use-toast';

export interface AgreementAsset {
  id: string;
  tenant_id: string;
  agreement_id: string;
  asset_id: string | null;
  asset_name: string;
  asset_type: string | null;
  serial_number: string | null;
  configuration: string | null;
  location: string | null;
  assigned_user: string | null;
  quantity: number;
  coverage_type: string | null;
  coverage_scope: string[] | null;
  unit_price: number;
  notes: string | null;
  created_at: string;
  updated_at: string;
}

export const ASSET_TYPE_OPTIONS = [
  { value: 'desktop', label: 'Desktop' },
  { value: 'laptop', label: 'Laptop' },
  { value: 'server', label: 'Server' },
  { value: 'network_device', label: 'Network Device (Router/Switch/Firewall)' },
  { value: 'cloud_instance', label: 'Cloud Instance' },
  { value: 'printer', label: 'Printer / Peripheral' },
  { value: 'other', label: 'Other' },
] as const;

export const COVERAGE_TYPE_OPTIONS = [
  { value: 'onsite', label: 'Onsite' },
  { value: 'remote', label: 'Remote' },
  { value: 'hybrid', label: 'Hybrid' },
] as const;

export const COVERAGE_SCOPE_OPTIONS = ['hardware', 'software', 'network', 'security'] as const;

export const useAgreementAssets = (agreementId?: string) => {
  const qc = useQueryClient();
  const { tenantId } = useTenantFilter();
  const { toast } = useToast();

  const list = useQuery({
    queryKey: ['agreement-assets', agreementId, tenantId],
    queryFn: async () => {
      if (!agreementId) return [];
      const { data, error } = await (supabase as any)
        .from('agreement_assets')
        .select('*')
        .eq('agreement_id', agreementId)
        .order('created_at', { ascending: true });
      if (error) throw error;
      return (data || []) as AgreementAsset[];
    },
    enabled: !!agreementId && !!tenantId,
  });

  const addAsset = useMutation({
    mutationFn: async (row: Partial<AgreementAsset>) => {
      if (!tenantId || !agreementId) throw new Error('Missing context');
      const { data, error } = await (supabase as any)
        .from('agreement_assets')
        .insert({
          tenant_id: tenantId,
          agreement_id: agreementId,
          asset_name: row.asset_name || 'Untitled Asset',
          asset_type: row.asset_type ?? null,
          asset_id: row.asset_id ?? null,
          serial_number: row.serial_number ?? null,
          configuration: row.configuration ?? null,
          location: row.location ?? null,
          assigned_user: row.assigned_user ?? null,
          quantity: row.quantity ?? 1,
          coverage_type: row.coverage_type ?? null,
          coverage_scope: row.coverage_scope ?? null,
          unit_price: row.unit_price ?? 0,
          notes: row.notes ?? null,
        })
        .select()
        .single();
      if (error) throw error;
      return data as AgreementAsset;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['agreement-assets', agreementId] });
      toast({ title: 'Asset added' });
    },
    onError: (e: any) => toast({ title: 'Failed to add asset', description: e.message, variant: 'destructive' }),
  });

  const updateAsset = useMutation({
    mutationFn: async ({ id, ...updates }: Partial<AgreementAsset> & { id: string }) => {
      const { error } = await (supabase as any)
        .from('agreement_assets')
        .update(updates)
        .eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ['agreement-assets', agreementId] }),
    onError: (e: any) => toast({ title: 'Update failed', description: e.message, variant: 'destructive' }),
  });

  const removeAsset = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await (supabase as any)
        .from('agreement_assets')
        .delete()
        .eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['agreement-assets', agreementId] });
      toast({ title: 'Asset removed' });
    },
    onError: (e: any) => toast({ title: 'Remove failed', description: e.message, variant: 'destructive' }),
  });

  return { assets: list.data || [], isLoading: list.isLoading, addAsset, updateAsset, removeAsset };
};
