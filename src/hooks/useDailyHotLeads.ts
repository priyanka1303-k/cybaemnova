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

  // Fetch today's HOT leads from the unified prospects table (ai_score >= 80)
  const { data: hotLeads, isLoading, refetch } = useQuery({
    queryKey: ['daily-hot-leads', userId],
    queryFn: async () => {
      let query = supabase
        .from('prospects')
        .select('*, industry:industries(name)')
        .gte('ai_score', 80)
        .neq('status', 'converted_to_lead')
        .is('deleted_at', null)
        .order('ai_score', { ascending: false })
        .limit(20);

      if (userId) {
        query = query.or(`assigned_sales_executive_id.eq.${userId},assigned_sales_executive_id.is.null`);
      }

      const { data: prospects, error } = await query;
      if (error) throw error;

      // For each prospect, generate service recommendations
      const enrichedLeads: HotLeadWithRecommendations[] = await Promise.all(
        (prospects || []).map(async (prospect) => {
          const allSignals: Array<{ signal_type: string; signal_title: string; signal_detail?: string | null }> = [];

          const serviceRecommendations = getServiceRecommendations(allSignals);

          const primarySignals = allSignals.slice(0, 3).map(s => ({
            type: s.signal_type || 'Unknown',
            title: s.signal_title || '',
          }));

          const aiPitch = serviceRecommendations.length > 0
            ? `Based on their signals, pitch ${serviceRecommendations[0].service}: "${serviceRecommendations[0].pitch}"`
            : '';

          const row = prospect as Record<string, unknown>;
          const industryObj = row.industry as { name: string } | undefined;
          const aiScore = (row.ai_score as number | null) ?? null;
          let lead_classification: string | null = null;
          if (aiScore !== null) {
            if (aiScore >= 70) lead_classification = 'hot';
            else if (aiScore >= 40) lead_classification = 'warm';
            else lead_classification = 'cold';
          }

          const mapped: AIProspect = {
            id: row.id as string,
            tenant_id: row.tenant_id as string | null,
            domain: null,
            company_name: row.business_name as string,
            industry: industryObj?.name ?? null,
            city: row.city as string | null,
            country: null,
            website: null,
            enrichment_status: null,
            primary_contact_name: row.contact_person as string | null,
            primary_contact_title: null,
            primary_contact_email: row.email as string | null,
            primary_contact_phone: row.mobile as string | null,
            primary_contact_linkedin: null,
            lead_score: aiScore,
            intent_level: row.intent_signal as string | null,
            lead_classification,
            status: row.status as string | null,
            ai_research_summary: row.notes as string | null,
            source_details: row.source_detail as string | null,
            source: row.source as string | null,
            assigned_to: row.assigned_sales_executive_id as string | null,
            assigned_at: null,
            created_at: row.created_at as string | null,
            updated_at: row.updated_at as string | null,
            created_by: row.created_by_user_id as string | null,
            deleted_at: row.deleted_at as string | null,
            ai_likely_service_needs: null,
            ai_sales_talking_points: null,
            ai_personalized_opener: null,
            ai_email_template: null,
            ai_whatsapp_template: null,
            ai_business_challenges: null,
            ai_growth_focus_areas: null,
            ai_recommended_services: null,
            ai_it_needs_summary: null,
            last_enriched_at: null,
            company_type: null,
            detected_cms: null,
            detected_cloud_platform: null,
            has_security_concern: null,
            tech_stack: null,
            employee_size_label: null,
            revenue_range_label: null,
            hot_reason: null,
            profiles: null,
          };

          return {
            ...mapped,
            serviceRecommendations,
            primarySignals,
            aiPitch,
          };
        })
      );

      return enrichedLeads;
    },
  });

  // Get daily stats from prospects table
  const { data: dailyStats } = useQuery({
    queryKey: ['daily-hot-lead-stats'],
    queryFn: async () => {
      const { data: allHot } = await supabase
        .from('prospects')
        .select('id, status')
        .gte('ai_score', 80)
        .is('deleted_at', null);

      return {
        totalHotLeads: allHot?.length || 0,
        actioned: 0,
        pending: allHot?.length || 0,
        converted: allHot?.filter(p => p.status === 'converted_to_lead').length || 0,
        skipped: 0,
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

      // Update prospect status in unified table
      let statusUpdate: Record<string, unknown> = {};

      if (outcome === 'connected_interested') {
        statusUpdate.status = 'interested';
        statusUpdate.intent_signal = 'high';
      } else if (outcome === 'connected_not_interested') {
        statusUpdate.status = 'not_interested';
        statusUpdate.intent_signal = 'low';
      } else if (outcome === 'callback_scheduled' && callbackDate) {
        statusUpdate.status = 'callback_scheduled';
        statusUpdate.next_callback_date = callbackDate.toISOString();

        // Create a task for callback
        const { data: prospectData } = await supabase
          .from('prospects')
          .select('business_name')
          .eq('id', prospectId)
          .single();

        await supabase.from('tasks').insert({
          title: `Callback: ${prospectData?.business_name || 'Prospect'}`,
          due_date: callbackDate.toISOString(),
          owner_id: userData.user.id,
          linked_entity_type: 'prospect',
          linked_entity_id: prospectId,
          priority: 'high',
          is_auto_created: true,
          auto_trigger_type: 'hot_lead_callback',
        });
      }

      if (Object.keys(statusUpdate).length > 0) {
        await supabase
          .from('prospects')
          .update(statusUpdate as any)
          .eq('id', prospectId);
      }

      // Record call history
      await supabase.from('prospect_call_history').insert({
        prospect_id: prospectId,
        outcome,
        notes: notes || `Channel: ${channel}`,
        called_by: userData.user.id,
      });

      return { success: true };
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['daily-hot-leads'] });
      queryClient.invalidateQueries({ queryKey: ['daily-hot-lead-stats'] });
      queryClient.invalidateQueries({ queryKey: ['ai-prospects'] });
      queryClient.invalidateQueries({ queryKey: ['prospects'] });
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
      // Just record a call history entry for skip
      const { data: userData } = await supabase.auth.getUser();
      if (!userData.user) throw new Error('Not authenticated');

      await supabase.from('prospect_call_history').insert({
        prospect_id: prospectId,
        outcome: 'skipped',
        notes: `Skipped: ${reason}`,
        called_by: userData.user.id,
      });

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
