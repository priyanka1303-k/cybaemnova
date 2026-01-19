import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';
import { useAuth } from '@/contexts/AuthContext';

export type AIInsightType = 'sales_performance' | 'service_profitability' | 'weekly_summary' | 'pipeline_risk' | 'exit_risk';

export interface AIConfiguration {
  id: string;
  feature_key: string;
  feature_name: string;
  description: string | null;
  is_enabled: boolean;
  confidence_threshold: number;
  visible_to_roles: string[];
  settings: Record<string, unknown>;
}

export interface AIInsight {
  id: string;
  insight_type: AIInsightType;
  title: string;
  summary: string;
  details: Record<string, unknown>;
  confidence_score: number;
  priority: string;
  status: string;
  recommendations: unknown[];
  created_at: string;
  expires_at: string | null;
}

export const useAIConfiguration = () => {
  const queryClient = useQueryClient();

  const { data: configurations = [], isLoading } = useQuery({
    queryKey: ['ai-configuration'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('ai_configuration')
        .select('*')
        .order('feature_name');

      if (error) throw error;
      return data as AIConfiguration[];
    },
  });

  const updateConfiguration = useMutation({
    mutationFn: async (data: { id: string; is_enabled?: boolean; confidence_threshold?: number; visible_to_roles?: string[] }) => {
      const { id, visible_to_roles, ...rest } = data;
      const updates: Record<string, unknown> = { ...rest };
      if (visible_to_roles) {
        updates.visible_to_roles = visible_to_roles;
      }
      const { error } = await supabase
        .from('ai_configuration')
        .update(updates)
        .eq('id', id);

      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['ai-configuration'] });
      toast.success('AI configuration updated');
    },
    onError: (error) => {
      toast.error('Failed to update: ' + error.message);
    },
  });

  return { configurations, isLoading, updateConfiguration };
};

export const useAIInsights = (type?: AIInsightType) => {
  const queryClient = useQueryClient();
  const { user } = useAuth();

  const { data: insights = [], isLoading } = useQuery({
    queryKey: ['ai-insights', type],
    queryFn: async () => {
      let query = supabase
        .from('ai_insights')
        .select('*')
        .order('created_at', { ascending: false })
        .limit(50);

      if (type) {
        query = query.eq('insight_type', type);
      }

      const { data, error } = await query;
      if (error) throw error;
      return data as AIInsight[];
    },
  });

  const generateInsight = useMutation({
    mutationFn: async (insightType: AIInsightType) => {
      const { data: session } = await supabase.auth.getSession();
      
      const response = await fetch(`${import.meta.env.VITE_SUPABASE_URL}/functions/v1/ai-business-insights`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${session.session?.access_token}`,
        },
        body: JSON.stringify({ type: insightType }),
      });

      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.error || 'Failed to generate insight');
      }

      return response.json();
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ['ai-insights'] });
      if (data.insight?.low_confidence_warning) {
        toast.warning('AI Insight generated with low confidence - review carefully');
      } else {
        toast.success('AI Insight generated successfully');
      }
    },
    onError: (error) => {
      toast.error(error.message);
    },
  });

  const markViewed = useMutation({
    mutationFn: async (insightId: string) => {
      const { error } = await supabase
        .from('ai_insights')
        .update({ 
          status: 'viewed', 
          viewed_at: new Date().toISOString(),
          viewed_by: user?.id,
        })
        .eq('id', insightId);

      if (error) throw error;

      // Log the action
      await supabase.from('ai_action_log').insert({
        insight_id: insightId,
        action_type: 'viewed',
        user_id: user?.id,
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['ai-insights'] });
    },
  });

  const dismissInsight = useMutation({
    mutationFn: async ({ insightId, reason }: { insightId: string; reason?: string }) => {
      const { data: insight } = await supabase
        .from('ai_insights')
        .select('recommendations')
        .eq('id', insightId)
        .single();

      const { error } = await supabase
        .from('ai_insights')
        .update({ status: 'dismissed' })
        .eq('id', insightId);

      if (error) throw error;

      // Log the override
      await supabase.from('ai_action_log').insert({
        insight_id: insightId,
        action_type: 'dismissed',
        user_id: user?.id,
        override_reason: reason,
        original_recommendation: insight?.recommendations,
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['ai-insights'] });
      toast.success('Insight dismissed');
    },
  });

  const actionInsight = useMutation({
    mutationFn: async ({ insightId, action }: { insightId: string; action: string }) => {
      const { error } = await supabase
        .from('ai_insights')
        .update({ 
          status: 'actioned',
          actioned_at: new Date().toISOString(),
          actioned_by: user?.id,
          action_taken: action,
        })
        .eq('id', insightId);

      if (error) throw error;

      await supabase.from('ai_action_log').insert({
        insight_id: insightId,
        action_type: 'actioned',
        user_id: user?.id,
        user_action: action,
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['ai-insights'] });
      toast.success('Action recorded');
    },
  });

  return {
    insights,
    isLoading,
    generateInsight,
    markViewed,
    dismissInsight,
    actionInsight,
  };
};

export const AI_INSIGHT_LABELS: Record<AIInsightType, string> = {
  sales_performance: 'Sales Performance',
  service_profitability: 'Service Profitability',
  weekly_summary: 'Weekly Summary',
  pipeline_risk: 'Pipeline Risk',
  exit_risk: 'Exit Risk',
};
