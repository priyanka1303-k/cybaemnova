import { useMutation } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';

export interface CPQCostComponent {
  category: 'manpower' | 'hardware' | 'software' | 'cloud' | 'support' | 'amc' | 'licensing' | 'travel' | 'other';
  description: string;
  unit?: string;
  quantity: number;
  unit_cost: number;
  markup_percent: number;
}

export interface CPQAnalysisResult {
  analysis: {
    industry: string;
    project_type: string;
    complexity: 'low' | 'medium' | 'high';
    user_count?: number;
    support_model?: string;
    infra?: string;
    timeline_months?: number;
    summary: string;
  };
  cost_components: CPQCostComponent[];
  pricing: {
    market_average?: number;
    competitive: number;
    recommended: number;
    premium: number;
    recommended_margin_percent?: number;
    confidence_percent?: number;
    reasoning: string;
  };
  proposal_outline?: {
    scope?: string[];
    deliverables?: string[];
    sla?: string[];
    payment_milestones?: string[];
  };
}

export interface CPQAnalyzeParams {
  source_type?: 'lead' | 'prospect' | 'manual';
  source_id?: string;
  manual?: {
    title?: string;
    industry?: string;
    project_type?: string;
    user_count?: number;
    support_model?: string;
    notes?: string;
    budget?: number;
  };
  currency?: string;
}

export const useAICPQAnalyze = () => {
  return useMutation({
    mutationFn: async (params: CPQAnalyzeParams): Promise<CPQAnalysisResult> => {
      const { data: session } = await supabase.auth.getSession();
      const res = await fetch(
        `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/ai-cpq-analyze`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${session.session?.access_token}`,
          },
          body: JSON.stringify(params),
        },
      );
      if (!res.ok) {
        const e = await res.json().catch(() => ({}));
        throw new Error(e.error || `AI analyze failed (${res.status})`);
      }
      const data = await res.json();
      if (!data.success) throw new Error(data.error || 'Failed');
      return data as CPQAnalysisResult;
    },
    onError: (e: any) => toast.error(e.message),
  });
};
