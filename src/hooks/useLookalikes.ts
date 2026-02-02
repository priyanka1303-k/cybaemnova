import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';

export interface LookalikeResult {
  prospect_id: string;
  company_name: string;
  similarity_score: number;
  similarity_reasons: Array<{ factor: string; weight: number }>;
}

export interface LookalikeProspect {
  id: string;
  company_name: string;
  industry: string | null;
  lead_score: number | null;
  city: string | null;
  employee_size_label: string | null;
  similarity_score: number;
  similarity_reasons: Array<{ factor: string; weight: number }>;
}

export const useLookalikes = (sourceProspectId?: string, sourceClientId?: string) => {
  const { toast } = useToast();
  const queryClient = useQueryClient();

  // Fetch lookalikes using the database function
  const { data: lookalikes, isLoading, refetch } = useQuery({
    queryKey: ['lookalikes', sourceProspectId, sourceClientId],
    queryFn: async () => {
      if (!sourceProspectId && !sourceClientId) return [];

      const { data, error } = await supabase.rpc('find_lookalike_prospects', {
        p_source_prospect_id: sourceProspectId || null,
        p_source_client_id: sourceClientId || null,
        p_limit: 20,
      });

      if (error) throw error;

      // Fetch full prospect details for each lookalike
      const prospectIds = (data || []).map((l: LookalikeResult) => l.prospect_id);
      if (prospectIds.length === 0) return [];

      const { data: prospects, error: prospectError } = await supabase
        .from('ai_prospects')
        .select('id, company_name, industry, lead_score, city, employee_size_label, lead_classification')
        .in('id', prospectIds);

      if (prospectError) throw prospectError;

      // Merge lookalike data with prospect details
      return (data || []).map((l: LookalikeResult) => {
        const prospect = prospects?.find(p => p.id === l.prospect_id);
        return {
          ...prospect,
          similarity_score: l.similarity_score,
          similarity_reasons: (l.similarity_reasons || []).filter(Boolean),
        };
      }) as LookalikeProspect[];
    },
    enabled: !!(sourceProspectId || sourceClientId),
  });

  // Save lookalike relationships
  const saveLookalikes = useMutation({
    mutationFn: async (lookalikeData: LookalikeProspect[]) => {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error('Not authenticated');

      const inserts = lookalikeData.map(l => ({
        source_prospect_id: sourceProspectId,
        source_client_id: sourceClientId,
        target_prospect_id: l.id,
        similarity_score: l.similarity_score,
        similarity_reasons: l.similarity_reasons,
        matching_factors: {},
      }));

      const { error } = await supabase
        .from('ai_prospect_lookalikes')
        .upsert(inserts, { onConflict: 'id' });

      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['lookalikes'] });
      toast({ title: 'Lookalikes saved' });
    },
  });

  // Get saved lookalikes for a prospect
  const getSavedLookalikes = useQuery({
    queryKey: ['saved-lookalikes', sourceProspectId],
    queryFn: async () => {
      if (!sourceProspectId) return [];

      const { data, error } = await supabase
        .from('ai_prospect_lookalikes')
        .select(`
          *,
          target_prospect:ai_prospects!ai_prospect_lookalikes_target_prospect_id_fkey(
            id, company_name, industry, lead_score, city, employee_size_label
          )
        `)
        .eq('source_prospect_id', sourceProspectId)
        .eq('is_active', true)
        .order('similarity_score', { ascending: false });

      if (error) throw error;
      return data;
    },
    enabled: !!sourceProspectId,
  });

  return {
    lookalikes: lookalikes || [],
    isLoading,
    refetch,
    saveLookalikes: saveLookalikes.mutate,
    savedLookalikes: getSavedLookalikes.data || [],
    isLoadingSaved: getSavedLookalikes.isLoading,
  };
};
