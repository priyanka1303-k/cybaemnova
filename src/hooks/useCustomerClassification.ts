import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useTenant } from '@/contexts/TenantContext';
import { toast } from 'sonner';

export type EntityType = 'prospect' | 'lead' | 'deal' | 'client';

export interface CustomerClassification {
  id?: string;
  tenant_id?: string;
  entity_type: EntityType;
  entity_id: string;
  customer_size?: string | null;
  revenue_potential?: string | null;
  relationship_status?: string | null;
  industry_type?: string | null;
  support_priority?: string | null;
  engagement_score?: number;
  notes?: string | null;
}

export const CLASSIFICATION_OPTIONS = {
  customer_size: [
    { value: 'smb', label: 'SMB' },
    { value: 'mid_market', label: 'Mid-Market' },
    { value: 'enterprise', label: 'Enterprise' },
    { value: 'government', label: 'Government' },
  ],
  revenue_potential: [
    { value: 'high', label: 'High Value' },
    { value: 'medium', label: 'Medium Value' },
    { value: 'low', label: 'Low Value' },
  ],
  relationship_status: [
    { value: 'prospect', label: 'Prospect' },
    { value: 'warm', label: 'Warm' },
    { value: 'strategic', label: 'Strategic' },
    { value: 'key_account', label: 'Key Account' },
    { value: 'existing_customer', label: 'Existing Customer' },
    { value: 'lost', label: 'Lost' },
  ],
  industry_type: [
    { value: 'manufacturing', label: 'Manufacturing' },
    { value: 'healthcare', label: 'Healthcare' },
    { value: 'it', label: 'IT' },
    { value: 'education', label: 'Education' },
    { value: 'retail', label: 'Retail' },
  ],
  support_priority: [
    { value: 'platinum', label: 'Platinum' },
    { value: 'gold', label: 'Gold' },
    { value: 'silver', label: 'Silver' },
    { value: 'standard', label: 'Standard' },
  ],
};

export function useCustomerClassification(entityType: EntityType, entityId?: string) {
  const qc = useQueryClient();
  const { tenant } = useTenant();
  const tenantId = tenant?.id;

  const query = useQuery({
    queryKey: ['customer_classification', entityType, entityId],
    enabled: !!entityId && !!tenantId,
    queryFn: async () => {
      const { data, error } = await (supabase as any)
        .from('customer_classifications')
        .select('*')
        .eq('tenant_id', tenantId)
        .eq('entity_type', entityType)
        .eq('entity_id', entityId)
        .maybeSingle();
      if (error) throw error;
      return data as CustomerClassification | null;
    },
  });

  const upsert = useMutation({
    mutationFn: async (payload: Partial<CustomerClassification>) => {
      if (!tenantId || !entityId) throw new Error('Missing context');
      const row = {
        tenant_id: tenantId,
        entity_type: entityType,
        entity_id: entityId,
        ...payload,
      };
      const { data, error } = await (supabase as any)
        .from('customer_classifications')
        .upsert(row, { onConflict: 'tenant_id,entity_type,entity_id' })
        .select()
        .single();
      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['customer_classification', entityType, entityId] });
      toast.success('Classification saved');
    },
    onError: (e: any) => toast.error(e.message),
  });

  return { classification: query.data, isLoading: query.isLoading, save: upsert.mutate, isSaving: upsert.isPending };
}

export function useEngagementMetrics(entityType: EntityType, entityId?: string) {
  const { tenant } = useTenant();
  const tenantId = tenant?.id;
  return useQuery({
    queryKey: ['customer_engagement', entityType, entityId],
    enabled: !!entityId && !!tenantId,
    queryFn: async () => {
      const { data, error } = await (supabase as any)
        .from('v_customer_engagement')
        .select('*')
        .eq('tenant_id', tenantId)
        .eq('entity_type', entityType)
        .eq('entity_id', entityId)
        .maybeSingle();
      if (error) throw error;
      return data as any;
    },
  });
}
