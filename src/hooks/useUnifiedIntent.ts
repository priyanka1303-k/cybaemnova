import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';

export interface UnifiedIntentScore {
  id: string;
  prospect_id: string;
  unified_score: number;
  intent_level: 'hot' | 'warm' | 'cold';
  confidence_percent: number;
  linkedin_score: number;
  job_portal_score: number;
  website_score: number;
  top_signals: unknown[];
  linkedin_signals: Record<string, unknown>;
  job_portal_signals: Record<string, unknown>;
  website_signals: Record<string, unknown>;
  last_signal_detected_at: string | null;
  signals_count: number;
  calculated_at: string;
}

export interface IntentScoringConfig {
  id: string;
  linkedin_weight: number;
  job_portal_weight: number;
  website_weight: number;
  hot_threshold: number;
  warm_threshold: number;
  linkedin_hiring_weight: number;
  linkedin_growth_weight: number;
  linkedin_role_change_weight: number;
  linkedin_activity_weight: number;
  job_it_manager_weight: number;
  job_devops_weight: number;
  job_cloud_weight: number;
  job_security_weight: number;
  website_service_page_weight: number;
  website_pricing_weight: number;
  website_frequency_weight: number;
  website_form_abandon_weight: number;
}

export const useUnifiedIntent = (prospectId?: string) => {
  const { toast } = useToast();
  const queryClient = useQueryClient();

  // Fetch unified intent score for a prospect
  const { data: intentScore, isLoading: isLoadingScore } = useQuery({
    queryKey: ['unified-intent', prospectId],
    queryFn: async () => {
      if (!prospectId) return null;
      
      const { data, error } = await supabase
        .from('prospect_unified_intent')
        .select('*')
        .eq('prospect_id', prospectId)
        .maybeSingle();

      if (error) throw error;
      if (data) return data as UnifiedIntentScore;

      // Fallback: derive a minimal intent view from ai_prospects when unified table is empty
      const { data: aiProspect } = await supabase
        .from('ai_prospects')
        .select('id, lead_score, intent_level, updated_at')
        .eq('id', prospectId)
        .maybeSingle();

      if (!aiProspect) return null;

      return {
        id: `fallback-${prospectId}`,
        prospect_id: prospectId,
        unified_score: aiProspect.lead_score ?? 0,
        intent_level: (aiProspect.intent_level === 'high'
          ? 'hot'
          : aiProspect.intent_level === 'medium'
            ? 'warm'
            : 'cold') as 'hot' | 'warm' | 'cold',
        confidence_percent: 65,
        linkedin_score: 0,
        job_portal_score: 0,
        website_score: 0,
        top_signals: [],
        linkedin_signals: {},
        job_portal_signals: {},
        website_signals: {},
        last_signal_detected_at: aiProspect.updated_at,
        signals_count: 0,
        calculated_at: aiProspect.updated_at || new Date().toISOString(),
      } satisfies UnifiedIntentScore;
    },
    enabled: !!prospectId,
  });

  // Fetch scoring configuration
  const { data: scoringConfig, isLoading: isLoadingConfig } = useQuery({
    queryKey: ['intent-scoring-config'],
    queryFn: async () => {
      const { data: profile } = await supabase.auth.getUser();
      if (!profile.user) return null;

      const { data: userProfile } = await supabase
        .from('profiles')
        .select('tenant_id')
        .eq('id', profile.user.id)
        .single();

      if (!userProfile?.tenant_id) return null;

      const { data, error } = await supabase
        .from('intent_scoring_config')
        .select('*')
        .eq('tenant_id', userProfile.tenant_id)
        .single();

      if (error && error.code !== 'PGRST116') throw error;
      return data as IntentScoringConfig | null;
    },
  });

  // Calculate/recalculate intent score
  const calculateScore = useMutation({
    mutationFn: async (pId: string) => {
      const { data, error } = await supabase.rpc('calculate_unified_intent_score', {
        p_prospect_id: pId,
      });

      if (error) {
        // Fallback path: trigger backend enrichment intent pass when RPC is unavailable
        const { data: fallbackData, error: fallbackError } = await supabase.functions.invoke('ai-prospect-enrichment', {
          body: { prospectIds: [pId], enrichmentType: 'intent_detection' },
        });

        if (fallbackError) throw fallbackError;
        return fallbackData;
      }

      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['unified-intent', prospectId] });
      queryClient.invalidateQueries({ queryKey: ['ai-prospects'] });
      toast({ title: 'Intent score calculated successfully' });
    },
    onError: (error: Error) => {
      toast({ 
        title: 'Failed to calculate intent score', 
        description: error.message, 
        variant: 'destructive' 
      });
    },
  });

  // Update scoring configuration
  const updateConfig = useMutation({
    mutationFn: async (config: Partial<IntentScoringConfig>) => {
      const { data: profile } = await supabase.auth.getUser();
      if (!profile.user) throw new Error('Not authenticated');

      const { data: userProfile } = await supabase
        .from('profiles')
        .select('tenant_id')
        .eq('id', profile.user.id)
        .single();

      if (!userProfile?.tenant_id) throw new Error('No tenant');

      const { data, error } = await supabase
        .from('intent_scoring_config')
        .upsert({
          tenant_id: userProfile.tenant_id,
          ...config,
          updated_at: new Date().toISOString(),
        })
        .select()
        .single();

      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['intent-scoring-config'] });
      toast({ title: 'Scoring configuration updated' });
    },
    onError: (error: Error) => {
      toast({ 
        title: 'Failed to update configuration', 
        description: error.message, 
        variant: 'destructive' 
      });
    },
  });

  // Batch calculate for multiple prospects
  const batchCalculate = useMutation({
    mutationFn: async (prospectIds: string[]) => {
      const results = await Promise.all(
        prospectIds.map(id => 
          supabase.rpc('calculate_unified_intent_score', { p_prospect_id: id })
        )
      );
      return results;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['unified-intent'] });
      queryClient.invalidateQueries({ queryKey: ['ai-prospects'] });
      toast({ title: 'Intent scores updated for all prospects' });
    },
  });

  return {
    intentScore,
    isLoadingScore,
    scoringConfig,
    isLoadingConfig,
    calculateScore: calculateScore.mutate,
    isCalculating: calculateScore.isPending,
    updateConfig: updateConfig.mutate,
    isUpdatingConfig: updateConfig.isPending,
    batchCalculate: batchCalculate.mutate,
    isBatchCalculating: batchCalculate.isPending,
  };
};
