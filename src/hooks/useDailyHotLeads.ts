import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';
import { AIProspect } from './useAIProspects';
import { getServiceRecommendations, ServiceRecommendation } from '@/lib/serviceIntelligence';

export interface HotLeadWithRecommendations extends AIProspect {
  serviceRecommendations: ServiceRecommendation[];
  primarySignals: Array<{ type: string; title: string }>;
  aiPitch: string;
}

export interface DailyHotLeadStats {
  totalHotLeads: number;
  actioned: number;
  pending: number;
  converted: number;
  skipped: number;
}

export const useDailyHotLeads = (userId?: string) => {
  const { toast } = useToast();
  const queryClient = useQueryClient();

  // Fetch today's HOT leads (score >= 80, signal activity within 7 days, contact available)
  const { data: hotLeads, isLoading, refetch } = useQuery({
    queryKey: ['daily-hot-leads', userId],
    queryFn: async () => {
      const sevenDaysAgo = new Date();
      sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);

      // Get HOT prospects with recent activity
      let query = supabase
        .from('ai_prospects')
        .select('*')
        .gte('lead_score', 80)
        .neq('status', 'converted')
        .or('primary_contact_phone.neq.null,primary_contact_email.neq.null')
        .gte('last_activity_at', sevenDaysAgo.toISOString())
        .order('lead_score', { ascending: false })
        .order('priority_rank', { ascending: true })
        .limit(20); // Max 20 HOT leads per day

      if (userId) {
        query = query.or(`assigned_to.eq.${userId},assigned_to.is.null`);
      }

      const { data: prospects, error } = await query;
      if (error) throw error;

      // For each prospect, get signals and generate recommendations
      const enrichedLeads: HotLeadWithRecommendations[] = await Promise.all(
        (prospects || []).map(async (prospect) => {
          // Get IT signals
          const { data: itSignals } = await supabase
            .from('ai_prospect_it_signals')
            .select('signal_category, signal_title, signal_detail')
            .eq('prospect_id', prospect.id)
            .eq('is_active', true)
            .order('points_awarded', { ascending: false })
            .limit(5);

          // Get intent signals
          const { data: intentSignals } = await supabase
            .from('ai_prospect_intent_signals')
            .select('signal_type, signal_title')
            .eq('prospect_id', prospect.id)
            .eq('is_active', true)
            .order('strength', { ascending: false })
            .limit(5);

          // Combine signals for recommendation
          const allSignals = [
            ...(itSignals || []).map(s => ({
              signal_type: s.signal_category,
              signal_title: s.signal_title,
              signal_detail: s.signal_detail,
            })),
            ...(intentSignals || []).map(s => ({
              signal_type: s.signal_type,
              signal_title: s.signal_title,
            })),
          ];

          const serviceRecommendations = getServiceRecommendations(allSignals);

          // Primary signals for display
          const primarySignals = allSignals.slice(0, 3).map(s => ({
            type: s.signal_type || 'Unknown',
            title: s.signal_title || '',
          }));

          // Generate AI pitch
          let aiPitch = prospect.ai_personalized_opener || '';
          if (!aiPitch && serviceRecommendations.length > 0) {
            const topService = serviceRecommendations[0];
            aiPitch = `Based on their ${primarySignals[0]?.type || 'activity'} signals, pitch ${topService.service}: "${topService.pitch}"`;
          }

          return {
            ...prospect,
            serviceRecommendations,
            primarySignals,
            aiPitch,
          };
        })
      );

      return enrichedLeads;
    },
  });

  // Get daily stats
  const { data: dailyStats } = useQuery({
    queryKey: ['daily-hot-lead-stats'],
    queryFn: async () => {
      const today = new Date();
      today.setHours(0, 0, 0, 0);

      const { data: allHot } = await supabase
        .from('ai_prospects')
        .select('id, status')
        .gte('lead_score', 80);

      const { data: todayActions } = await supabase
        .from('ai_prospect_outreach')
        .select('prospect_id, status')
        .gte('created_at', today.toISOString());

      const actionedIds = new Set((todayActions || []).map(a => a.prospect_id));
      const convertedIds = new Set((allHot || []).filter(p => p.status === 'converted').map(p => p.id));

      return {
        totalHotLeads: allHot?.length || 0,
        actioned: actionedIds.size,
        pending: (allHot?.length || 0) - actionedIds.size - convertedIds.size,
        converted: convertedIds.size,
        skipped: 0, // Would need skip tracking table
      } as DailyHotLeadStats;
    },
  });

  // Record outcome action on a HOT lead
  const recordOutcome = useMutation({
    mutationFn: async ({
      prospectId,
      outcome,
      notes,
      channel,
      callbackDate,
    }: {
      prospectId: string;
      outcome: string;
      notes?: string;
      channel: 'call' | 'email' | 'whatsapp';
      callbackDate?: Date;
    }) => {
      const { data: userData } = await supabase.auth.getUser();
      if (!userData.user) throw new Error('Not authenticated');

      // Record the outreach
      const { error: outreachError } = await supabase
        .from('ai_prospect_outreach')
        .insert({
          prospect_id: prospectId,
          channel,
          outreach_type: 'hot_lead_action',
          message_content: notes || `Outcome: ${outcome}`,
          status: outcome,
          created_by: userData.user.id,
          sent_at: new Date().toISOString(),
        });

      if (outreachError) throw outreachError;

      // Update prospect status based on outcome
      let statusUpdate: Record<string, unknown> = { last_activity_at: new Date().toISOString() };
      
      if (outcome === 'connected_interested') {
        statusUpdate.status = 'qualified';
        statusUpdate.intent_level = 'high';
      } else if (outcome === 'connected_not_interested') {
        statusUpdate.intent_level = 'low';
        statusUpdate.lead_score = Math.max(0, 40); // Reduce score
      } else if (outcome === 'callback_scheduled' && callbackDate) {
        // Create a task for callback
        await supabase.from('tasks').insert({
          title: `Callback: ${(await supabase.from('ai_prospects').select('company_name').eq('id', prospectId).single()).data?.company_name}`,
          due_date: callbackDate.toISOString(),
          owner_id: userData.user.id,
          linked_entity_type: 'ai_prospect',
          linked_entity_id: prospectId,
          priority: 'high',
          is_auto_created: true,
          auto_trigger_type: 'hot_lead_callback',
        });
      }

      await supabase
        .from('ai_prospects')
        .update(statusUpdate)
        .eq('id', prospectId);

      return { success: true };
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['daily-hot-leads'] });
      queryClient.invalidateQueries({ queryKey: ['daily-hot-lead-stats'] });
      queryClient.invalidateQueries({ queryKey: ['ai-prospects'] });
      toast({ title: 'Outcome recorded' });
    },
    onError: (error: Error) => {
      toast({ title: 'Failed to record outcome', description: error.message, variant: 'destructive' });
    },
  });

  // Skip lead with reason
  const skipLead = useMutation({
    mutationFn: async ({
      prospectId,
      reason,
    }: {
      prospectId: string;
      reason: string;
    }) => {
      const { data: userData } = await supabase.auth.getUser();
      if (!userData.user) throw new Error('Not authenticated');

      await supabase
        .from('ai_prospect_outreach')
        .insert({
          prospect_id: prospectId,
          channel: 'other',
          outreach_type: 'skip',
          message_content: `Skipped: ${reason}`,
          status: 'skipped',
          created_by: userData.user.id,
        });

      // Lower priority for skipped leads
      await supabase
        .from('ai_prospects')
        .update({ priority_rank: 99 })
        .eq('id', prospectId);

      return { success: true };
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['daily-hot-leads'] });
      toast({ title: 'Lead skipped' });
    },
  });

  return {
    hotLeads,
    isLoading,
    dailyStats,
    refetch,
    recordOutcome: recordOutcome.mutate,
    recordOutcomeAsync: recordOutcome.mutateAsync,
    isRecording: recordOutcome.isPending,
    skipLead: skipLead.mutate,
    isSkipping: skipLead.isPending,
  };
};
