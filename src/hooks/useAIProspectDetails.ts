import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';

export interface DecisionMaker {
  id: string;
  prospect_id: string;
  full_name: string;
  role_title: string;
  role_category: 'founder' | 'cto' | 'it_head' | 'devops' | 'operations' | 'other';
  email: string | null;
  phone: string | null;
  linkedin_url: string | null;
  email_confidence: 'high' | 'medium' | 'low' | 'unverified' | null;
  is_decision_maker: boolean;
  source: string | null;
  created_at: string;
}

export interface ITSignal {
  id: string;
  prospect_id: string;
  signal_category: 'job_posting' | 'tech_adoption' | 'funding' | 'expansion' | 'migration' | 'security' | 'hiring_burst';
  signal_title: string;
  signal_detail: string | null;
  source_url: string | null;
  source_platform: string | null;
  job_title: string | null;
  tech_stack_detected: string[];
  points_awarded: number;
  detected_at: string;
  is_active: boolean;
}

export interface IntentSignal {
  id: string;
  prospect_id: string;
  signal_type: string;
  signal_title: string;
  signal_description: string | null;
  strength: number;
  confidence_score: number;
  is_active: boolean;
  created_at: string;
}

export const useAIProspectDetails = (prospectId: string | null) => {
  const { toast } = useToast();
  const queryClient = useQueryClient();

  // Fetch decision makers
  const { data: decisionMakers, isLoading: isLoadingDMs } = useQuery({
    queryKey: ['ai-prospect-decision-makers', prospectId],
    queryFn: async () => {
      if (!prospectId) return [];
      const { data, error } = await supabase
        .from('ai_prospect_decision_makers')
        .select('*')
        .eq('prospect_id', prospectId)
        .order('is_decision_maker', { ascending: false });
      
      if (error) throw error;
      return data as DecisionMaker[];
    },
    enabled: !!prospectId,
  });

  // Fetch IT signals
  const { data: itSignals, isLoading: isLoadingITSignals } = useQuery({
    queryKey: ['ai-prospect-it-signals', prospectId],
    queryFn: async () => {
      if (!prospectId) return [];
      const { data, error } = await supabase
        .from('ai_prospect_it_signals')
        .select('*')
        .eq('prospect_id', prospectId)
        .eq('is_active', true)
        .order('points_awarded', { ascending: false });
      
      if (error) throw error;
      return data as ITSignal[];
    },
    enabled: !!prospectId,
  });

  // Fetch intent signals
  const { data: intentSignals, isLoading: isLoadingIntentSignals } = useQuery({
    queryKey: ['ai-prospect-intent-signals', prospectId],
    queryFn: async () => {
      if (!prospectId) return [];
      const { data, error } = await supabase
        .from('ai_prospect_intent_signals')
        .select('*')
        .eq('prospect_id', prospectId)
        .eq('is_active', true)
        .order('strength', { ascending: false });
      
      if (error) throw error;
      return data as IntentSignal[];
    },
    enabled: !!prospectId,
  });

  // Add decision maker
  const addDecisionMaker = useMutation({
    mutationFn: async (dm: Omit<DecisionMaker, 'id' | 'created_at'>) => {
      const { data, error } = await supabase
        .from('ai_prospect_decision_makers')
        .insert(dm)
        .select()
        .single();
      
      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['ai-prospect-decision-makers', prospectId] });
      toast({ title: 'Decision maker added' });
    },
    onError: (error: Error) => {
      toast({ title: 'Failed to add decision maker', description: error.message, variant: 'destructive' });
    },
  });

  // Update decision maker
  const updateDecisionMaker = useMutation({
    mutationFn: async ({ id, ...updates }: Partial<DecisionMaker> & { id: string }) => {
      const { data, error } = await supabase
        .from('ai_prospect_decision_makers')
        .update(updates)
        .eq('id', id)
        .select()
        .single();
      
      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['ai-prospect-decision-makers', prospectId] });
      toast({ title: 'Decision maker updated' });
    },
    onError: (error: Error) => {
      toast({ title: 'Failed to update', description: error.message, variant: 'destructive' });
    },
  });

  // Delete decision maker
  const deleteDecisionMaker = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase
        .from('ai_prospect_decision_makers')
        .delete()
        .eq('id', id);
      
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['ai-prospect-decision-makers', prospectId] });
      toast({ title: 'Decision maker removed' });
    },
    onError: (error: Error) => {
      toast({ title: 'Failed to delete', description: error.message, variant: 'destructive' });
    },
  });

  // Add IT signal manually
  const addITSignal = useMutation({
    mutationFn: async (signal: { 
      prospect_id: string; 
      signal_category: string;
      signal_title: string;
      signal_detail?: string;
      points_awarded?: number;
    }) => {
      const { data, error } = await supabase
        .from('ai_prospect_it_signals')
        .insert({
          prospect_id: signal.prospect_id,
          signal_category: signal.signal_category,
          signal_title: signal.signal_title,
          signal_detail: signal.signal_detail,
          points_awarded: signal.points_awarded || 10,
        })
        .select()
        .single();
      
      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['ai-prospect-it-signals', prospectId] });
      toast({ title: 'IT signal added' });
    },
    onError: (error: Error) => {
      toast({ title: 'Failed to add signal', description: error.message, variant: 'destructive' });
    },
  });

  // Generate outreach templates
  const generateOutreach = useMutation({
    mutationFn: async () => {
      if (!prospectId) throw new Error('No prospect selected');
      
      const { data, error } = await supabase.functions.invoke('ai-prospect-enrichment', {
        body: { prospectIds: [prospectId], enrichmentType: 'generate_outreach' },
      });

      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['ai-prospects'] });
      queryClient.invalidateQueries({ queryKey: ['unified-intent', prospectId] });
      toast({ title: 'Outreach templates generated' });
    },
    onError: (error: Error) => {
      toast({ title: 'Failed to generate outreach', description: error.message, variant: 'destructive' });
    },
  });

  // Full IT needs analysis
  const analyzeITNeeds = useMutation({
    mutationFn: async () => {
      if (!prospectId) throw new Error('No prospect selected');
      
      const { data, error } = await supabase.functions.invoke('ai-prospect-enrichment', {
        body: { prospectIds: [prospectId], enrichmentType: 'it_needs_analysis' },
      });

      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['ai-prospects'] });
      queryClient.invalidateQueries({ queryKey: ['ai-prospect-it-signals', prospectId] });
      queryClient.invalidateQueries({ queryKey: ['ai-prospect-decision-makers', prospectId] });
      queryClient.invalidateQueries({ queryKey: ['ai-prospect-intent-signals', prospectId] });
      queryClient.invalidateQueries({ queryKey: ['unified-intent', prospectId] });
      toast({ title: 'IT needs analysis complete' });
    },
    onError: (error: Error) => {
      toast({ title: 'Analysis failed', description: error.message, variant: 'destructive' });
    },
  });

  return {
    decisionMakers,
    itSignals,
    intentSignals,
    isLoading: isLoadingDMs || isLoadingITSignals || isLoadingIntentSignals,
    addDecisionMaker: addDecisionMaker.mutate,
    updateDecisionMaker: updateDecisionMaker.mutate,
    deleteDecisionMaker: deleteDecisionMaker.mutate,
    addITSignal: addITSignal.mutate,
    generateOutreach: generateOutreach.mutate,
    isGeneratingOutreach: generateOutreach.isPending,
    analyzeITNeeds: analyzeITNeeds.mutate,
    isAnalyzing: analyzeITNeeds.isPending,
  };
};
