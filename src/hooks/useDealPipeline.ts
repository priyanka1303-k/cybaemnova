import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useTenantFilter } from './useTenantFilter';
import { useToast } from '@/hooks/use-toast';

export interface PipelineStage {
  id: string;
  tenant_id: string;
  pipeline_id: string | null;
  stage_name: string;
  probability_percent: number | null;
  position: number | null;
}

export interface DealCard {
  id: string;
  business_name: string;
  amount: number;
  currency: string;
  payment_status: string;
  current_stage_id: string | null;
  sales_executive_id: string | null;
  created_at: string;
  deal_number: number | null;
  deal_probability: number | null;
  mobile: string;
  client_email: string | null;
  owner?: { full_name: string | null } | null;
}

const DEFAULT_STAGES = [
  { stage_name: 'New', probability_percent: 10, position: 1 },
  { stage_name: 'Contacted', probability_percent: 20, position: 2 },
  { stage_name: 'Qualified', probability_percent: 40, position: 3 },
  { stage_name: 'Proposal Sent', probability_percent: 60, position: 4 },
  { stage_name: 'Negotiation', probability_percent: 80, position: 5 },
  { stage_name: 'Won', probability_percent: 100, position: 6 },
  { stage_name: 'Lost', probability_percent: 0, position: 7 },
];

export const useDealPipeline = () => {
  const { tenantId } = useTenantFilter();
  const queryClient = useQueryClient();
  const { toast } = useToast();

  // Fetch or auto-seed pipeline stages
  const { data: stages = [], isLoading: stagesLoading } = useQuery({
    queryKey: ['pipeline-stages', tenantId],
    enabled: !!tenantId,
    queryFn: async () => {
      const { data, error } = await supabase
        .from('pipeline_stages')
        .select('*')
        .eq('tenant_id', tenantId!)
        .order('position', { ascending: true });
      if (error) throw error;

      // Auto-seed if empty
      if (!data || data.length === 0) {
        const rows = DEFAULT_STAGES.map(s => ({
          ...s,
          tenant_id: tenantId!,
        }));
        const { data: seeded, error: seedErr } = await supabase
          .from('pipeline_stages')
          .insert(rows)
          .select();
        if (seedErr) throw seedErr;
        return (seeded || []) as PipelineStage[];
      }
      return data as PipelineStage[];
    },
  });

  // Fetch deals with owner info
  const { data: deals = [], isLoading: dealsLoading } = useQuery({
    queryKey: ['pipeline-deals', tenantId],
    enabled: !!tenantId,
    queryFn: async () => {
      const { data, error } = await supabase
        .from('closures')
        .select('id, business_name, amount, currency, payment_status, current_stage_id, sales_executive_id, created_at, deal_number, deal_probability, mobile, client_email')
        .eq('tenant_id', tenantId!)
        .eq('is_archived', false)
        .is('deleted_at', null)
        .order('created_at', { ascending: false });
      if (error) throw error;

      // Fetch owner names
      const ownerIds = [...new Set((data || []).map(d => d.sales_executive_id).filter(Boolean))];
      let ownerMap: Record<string, { full_name: string | null }> = {};
      if (ownerIds.length > 0) {
        const { data: profiles } = await supabase
          .from('profiles')
          .select('id, full_name')
          .in('id', ownerIds);
        profiles?.forEach(p => { ownerMap[p.id] = { full_name: p.full_name }; });
      }

      return (data || []).map(d => ({
        ...d,
        owner: d.sales_executive_id ? ownerMap[d.sales_executive_id] || null : null,
      })) as DealCard[];
    },
  });

  // Move deal to a new stage
  const moveDeal = useMutation({
    mutationFn: async ({ dealId, stageId }: { dealId: string; stageId: string }) => {
      const deal = deals.find(d => d.id === dealId);
      const oldStageId = deal?.current_stage_id;

      const { error } = await supabase
        .from('closures')
        .update({ current_stage_id: stageId } as any)
        .eq('id', dealId);
      if (error) throw error;

      // Log stage change history
      const { data: userData } = await supabase.auth.getUser();
      if (userData.user && tenantId) {
        await supabase.from('deal_stage_history').insert({
          tenant_id: tenantId,
          deal_id: dealId,
          old_stage_id: oldStageId || null,
          new_stage_id: stageId,
          changed_by: userData.user.id,
        } as any);
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['pipeline-deals'] });
      queryClient.invalidateQueries({ queryKey: ['closures'] });
      toast({ title: 'Deal moved', description: 'Pipeline stage updated' });
    },
    onError: (err: Error) => {
      toast({ title: 'Failed to move deal', description: err.message, variant: 'destructive' });
    },
  });

  return {
    stages,
    deals,
    isLoading: stagesLoading || dealsLoading,
    moveDeal,
  };
};
