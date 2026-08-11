import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { useTenantFilter } from '@/hooks/useTenantFilter';
import { useToast } from '@/hooks/use-toast';

export type DocTypeKey =
  | 'business_card' | 'invoice' | 'resume'
  | 'visitor_form' | 'customer_form' | 'other';

export interface DataCaptureSettings {
  tenant_id: string;
  is_enabled: boolean;
  monthly_quota: number;
  auto_approve_threshold: number;
  require_geo: boolean;
  enabled_doc_types: DocTypeKey[];
  updated_by: string | null;
  created_at: string;
  updated_at: string;
}

export const DEFAULT_SETTINGS = (tenantId: string): DataCaptureSettings => ({
  tenant_id: tenantId,
  is_enabled: true,
  monthly_quota: 500,
  auto_approve_threshold: 90,
  require_geo: false,
  enabled_doc_types: ['business_card','invoice','resume','visitor_form','customer_form','other'],
  updated_by: null,
  created_at: new Date().toISOString(),
  updated_at: new Date().toISOString(),
});

export const useDataCaptureSettings = () => {
  const { tenantId } = useTenantFilter();
  return useQuery({
    queryKey: ['data-capture-settings', tenantId],
    enabled: !!tenantId,
    queryFn: async () => {
      const { data, error } = await (supabase as any)
        .from('data_capture_settings')
        .select('*')
        .eq('tenant_id', tenantId)
        .maybeSingle();
      if (error) throw error;
      return (data as DataCaptureSettings | null) ?? DEFAULT_SETTINGS(tenantId!);
    },
  });
};

export const useUpsertDataCaptureSettings = () => {
  const { tenantId } = useTenantFilter();
  const { user } = useAuth();
  const { toast } = useToast();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (patch: Partial<DataCaptureSettings>) => {
      if (!tenantId || !user) throw new Error('No tenant context');
      const { error } = await (supabase as any)
        .from('data_capture_settings')
        .upsert({ tenant_id: tenantId, updated_by: user.id, ...patch }, { onConflict: 'tenant_id' });
      if (error) throw error;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['data-capture-settings'] });
      toast({ title: 'Settings saved' });
    },
    onError: (e: Error) =>
      toast({ title: 'Save failed', description: e.message, variant: 'destructive' }),
  });
};

export const useDataCaptureMonthUsage = () => {
  const { tenantId } = useTenantFilter();
  return useQuery({
    queryKey: ['data-capture-month-usage', tenantId],
    enabled: !!tenantId,
    queryFn: async () => {
      const start = new Date();
      start.setUTCDate(1); start.setUTCHours(0,0,0,0);
      const { count, error } = await (supabase as any)
        .from('data_capture_usage')
        .select('id', { count: 'exact', head: false })
        .eq('tenant_id', tenantId)
        .eq('success', true)
        .gte('created_at', start.toISOString());
      if (error) throw error;
      return count ?? 0;
    },
  });
};
