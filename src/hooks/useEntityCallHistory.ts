import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useTenantFilter } from './useTenantFilter';

export interface EntityCall {
  id: string;
  call_date: string;
  business_name: string;
  contact_person: string | null;
  mobile: string;
  call_type: string;
  call_outcome: string;
  call_duration_minutes: number | null;
  call_duration_seconds: number | null;
  call_start_time: string | null;
  call_end_time: string | null;
  notes: string | null;
  conversion_status: string;
  created_at: string;
  caller_name?: string | null;
}

export const useEntityCallHistory = (
  entityType: 'prospect' | 'lead' | 'deal',
  entityId?: string
) => {
  const { tenantId } = useTenantFilter();

  const columnMap: Record<string, string> = {
    prospect: 'prospect_id',
    lead: 'lead_id',
    deal: 'closure_id',
  };

  const { data: calls = [], isLoading } = useQuery({
    queryKey: ['entity-call-history', entityType, entityId, tenantId],
    enabled: !!entityId && !!tenantId,
    queryFn: async () => {
      const col = columnMap[entityType] as 'prospect_id' | 'lead_id' | 'closure_id';
      const { data, error } = await supabase
        .from('daily_call_logs')
        .select('id, call_date, business_name, contact_person, mobile, call_type, call_outcome, call_duration_minutes, call_duration_seconds, call_start_time, call_end_time, notes, conversion_status, created_at, sales_executive_id')
        .eq(col, entityId!)
        .order('call_date', { ascending: false })
        .limit(50);
      if (error) throw error;

      // Fetch caller names
      const callerIds = [...new Set((data || []).map(c => c.sales_executive_id).filter(Boolean))];
      let callerMap: Record<string, string> = {};
      if (callerIds.length > 0) {
        const { data: profiles } = await supabase
          .from('profiles')
          .select('id, full_name')
          .in('id', callerIds);
        profiles?.forEach(p => { callerMap[p.id] = p.full_name || 'Unknown'; });
      }

      return (data || []).map(c => ({
        ...c,
        caller_name: c.sales_executive_id ? callerMap[c.sales_executive_id] || null : null,
      })) as EntityCall[];
    },
  });

  return { calls, isLoading };
};
