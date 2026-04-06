import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useRealtimeSync } from '@/hooks/useRealtimeSync';

export interface LeadBehaviorScore {
  id: string;
  tenant_id: string | null;
  lead_id: string;
  total_score: number;
  email_opens: number;
  link_clicks: number;
  replies_received: number;
  multiple_interactions: number;
  no_response_penalties: number;
  bounce_penalties: number;
  temperature: 'cold' | 'warm' | 'hot';
  last_engagement_at: string | null;
  auto_qualified: boolean;
  auto_qualified_at: string | null;
  created_at: string;
  updated_at: string;
}

const SCORING_RULES = {
  email_opened: 5,
  link_clicked: 10,
  reply_received: 20,
  multiple_interactions: 15,
  no_response_7days: -10,
  email_bounced: -20,
};

const getTemperature = (score: number): 'cold' | 'warm' | 'hot' => {
  if (score >= 71) return 'hot';
  if (score >= 31) return 'warm';
  return 'cold';
};

export const useLeadBehaviorScoring = (leadId?: string) => {
  const queryClient = useQueryClient();

  useRealtimeSync({
    table: 'lead_behavior_scores',
    queryKeys: [['lead-behavior-scores'], ['lead-behavior-score', leadId || '']],
    enabled: true,
  });

  const { data: score, isLoading } = useQuery({
    queryKey: ['lead-behavior-score', leadId],
    enabled: !!leadId,
    queryFn: async () => {
      const { data, error } = await (supabase
        .from('lead_behavior_scores') as any)
        .select('*')
        .eq('lead_id', leadId)
        .maybeSingle();
      if (error) throw error;
      return data as LeadBehaviorScore | null;
    },
  });

  const { data: allScores = [] } = useQuery({
    queryKey: ['lead-behavior-scores'],
    queryFn: async () => {
      const { data, error } = await (supabase
        .from('lead_behavior_scores') as any)
        .select('*')
        .order('total_score', { ascending: false });
      if (error) throw error;
      return data as LeadBehaviorScore[];
    },
  });

  const recordEngagement = useMutation({
    mutationFn: async ({
      leadId: lid,
      eventType,
      tenantId,
    }: {
      leadId: string;
      eventType: 'email_opened' | 'link_clicked' | 'reply_received' | 'multiple_interactions' | 'no_response_7days' | 'email_bounced';
      tenantId?: string;
    }) => {
      // Get or create the score record
      const { data: existing } = await (supabase
        .from('lead_behavior_scores') as any)
        .select('*')
        .eq('lead_id', lid)
        .maybeSingle();

      const points = SCORING_RULES[eventType] || 0;
      const isPositive = points > 0;

      if (existing) {
        const updates: Record<string, any> = {
          total_score: Math.max(0, Math.min(100, existing.total_score + points)),
          updated_at: new Date().toISOString(),
        };

        if (eventType === 'email_opened') updates.email_opens = (existing.email_opens || 0) + 1;
        if (eventType === 'link_clicked') updates.link_clicks = (existing.link_clicks || 0) + 1;
        if (eventType === 'reply_received') updates.replies_received = (existing.replies_received || 0) + 1;
        if (eventType === 'multiple_interactions') updates.multiple_interactions = (existing.multiple_interactions || 0) + 1;
        if (eventType === 'no_response_7days') updates.no_response_penalties = (existing.no_response_penalties || 0) + 1;
        if (eventType === 'email_bounced') updates.bounce_penalties = (existing.bounce_penalties || 0) + 1;

        if (isPositive) updates.last_engagement_at = new Date().toISOString();

        updates.temperature = getTemperature(updates.total_score);

        // Auto-qualify if hot
        if (updates.temperature === 'hot' && !existing.auto_qualified) {
          updates.auto_qualified = true;
          updates.auto_qualified_at = new Date().toISOString();
        }

        const { error } = await (supabase
          .from('lead_behavior_scores') as any)
          .update(updates)
          .eq('id', existing.id);
        if (error) throw error;
      } else {
        const newScore = Math.max(0, Math.min(100, points));
        const { error } = await (supabase
          .from('lead_behavior_scores') as any)
          .insert({
            lead_id: lid,
            tenant_id: tenantId || null,
            total_score: newScore,
            email_opens: eventType === 'email_opened' ? 1 : 0,
            link_clicks: eventType === 'link_clicked' ? 1 : 0,
            replies_received: eventType === 'reply_received' ? 1 : 0,
            multiple_interactions: eventType === 'multiple_interactions' ? 1 : 0,
            no_response_penalties: eventType === 'no_response_7days' ? 1 : 0,
            bounce_penalties: eventType === 'email_bounced' ? 1 : 0,
            temperature: getTemperature(newScore),
            last_engagement_at: isPositive ? new Date().toISOString() : null,
          });
        if (error) throw error;
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['lead-behavior-scores'] });
      queryClient.invalidateQueries({ queryKey: ['lead-behavior-score'] });
    },
  });

  const hotLeads = allScores.filter(s => s.temperature === 'hot');
  const warmLeads = allScores.filter(s => s.temperature === 'warm');

  return {
    score,
    allScores,
    hotLeads,
    warmLeads,
    isLoading,
    recordEngagement,
    SCORING_RULES,
  };
};
