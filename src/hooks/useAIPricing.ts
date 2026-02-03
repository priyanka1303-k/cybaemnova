import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';

export interface PricingRecommendation {
  recommended_price: number;
  price_range: {
    min: number;
    ideal: number;
    max: number;
  };
  confidence_percent: number;
  reasoning: string;
  risk_level: 'low' | 'normal' | 'high';
  guardrails: {
    minimum: number;
    maximum: number;
    recommended_min: number;
    recommended_max: number;
  };
  historical_data: {
    similar_deals_count: number;
    average_price: number;
    win_rate: number;
  };
}

export interface AIPricingSuggestion {
  id: string;
  quotation_id: string | null;
  service_id: string;
  service_name: string;
  client_industry: string | null;
  client_country: string | null;
  currency: string;
  recommended_price: number;
  price_min: number;
  price_ideal: number;
  price_max: number;
  confidence_percent: number;
  reasoning: string | null;
  similar_deals_count: number;
  avg_historical_price: number | null;
  win_rate_at_price: number | null;
  user_entered_price: number | null;
  user_accepted_suggestion: boolean;
  pricing_risk_level: string;
  created_at: string;
}

export const useAIPricing = () => {
  const queryClient = useQueryClient();

  const getRecommendation = useMutation({
    mutationFn: async (params: {
      service_id: string;
      service_name: string;
      client_industry?: string;
      client_country?: string;
      deal_size?: string;
      currency: string;
      current_price?: number;
      quotation_id?: string;
    }): Promise<PricingRecommendation> => {
      const { data: session } = await supabase.auth.getSession();
      
      const response = await fetch(
        `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/ai-pricing-advisor`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${session.session?.access_token}`,
          },
          body: JSON.stringify(params),
        }
      );

      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.error || 'Failed to get pricing recommendation');
      }

      const data = await response.json();
      if (!data.success) {
        throw new Error(data.error || 'Failed to get pricing recommendation');
      }

      return data.recommendation;
    },
    onError: (error) => {
      toast.error(error.message);
    },
  });

  const acceptSuggestion = useMutation({
    mutationFn: async ({ suggestionId, acceptedPrice }: { suggestionId: string; acceptedPrice: number }) => {
      const { error } = await supabase
        .from('ai_pricing_suggestions')
        .update({ 
          user_accepted_suggestion: true,
          user_entered_price: acceptedPrice,
          updated_at: new Date().toISOString()
        })
        .eq('id', suggestionId);
      
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['ai-pricing-suggestions'] });
    },
  });

  const recordPricingHistory = useMutation({
    mutationFn: async (data: {
      service_id: string;
      service_name: string;
      client_industry?: string;
      client_country?: string;
      deal_size?: string;
      currency: string;
      quoted_price: number;
      final_deal_price?: number;
      deal_won?: boolean;
      discount_applied_percent?: number;
    }) => {
      const { error } = await supabase
        .from('ai_pricing_history')
        .insert(data);
      
      if (error) throw error;
    },
  });

  return {
    getRecommendation,
    acceptSuggestion,
    recordPricingHistory,
    isLoading: getRecommendation.isPending,
  };
};

// Hook for fetching AI suggestions for a quotation
export const useAIPricingSuggestions = (quotationId?: string) => {
  const { data: suggestions = [], isLoading } = useQuery({
    queryKey: ['ai-pricing-suggestions', quotationId],
    queryFn: async () => {
      if (!quotationId) return [];
      
      const { data, error } = await supabase
        .from('ai_pricing_suggestions')
        .select('*')
        .eq('quotation_id', quotationId)
        .order('created_at', { ascending: false });
      
      if (error) throw error;
      return data as AIPricingSuggestion[];
    },
    enabled: !!quotationId,
  });

  return { suggestions, isLoading };
};
