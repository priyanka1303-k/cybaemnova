import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useTenantFilter } from '@/hooks/useTenantFilter';
import type { Agreement } from '@/hooks/useAgreements';

type LinkType = 'lead_id' | 'deal_id' | 'client_id';

/**
 * Read-only fetch of agreements linked to a Lead, Deal, or Client.
 * Used by the "Linked Agreements" reference panel inside other modules.
 */
export const useLinkedAgreements = (link: LinkType | null, entityId: string | null | undefined) => {
  const { tenantId } = useTenantFilter();

  return useQuery({
    queryKey: ['linked-agreements', link, entityId, tenantId],
    queryFn: async () => {
      if (!tenantId || !link || !entityId) return [];
      const { data, error } = await (supabase as any)
        .from('agreements')
        .select('id, agreement_number, agreement_type, title, status, contract_value, currency, end_date, created_at, pdf_url')
        .eq('tenant_id', tenantId)
        .eq(link, entityId)
        .is('deleted_at', null)
        .order('created_at', { ascending: false });
      if (error) throw error;
      return (data || []) as Partial<Agreement>[];
    },
    enabled: !!tenantId && !!link && !!entityId,
    staleTime: 60_000,
  });
};
