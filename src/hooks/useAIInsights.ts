import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';

export interface SalesPrediction {
  next7DaysDeals: number;
  next30DaysDeals: number;
  expectedRevenueMin: number;
  expectedRevenueMax: number;
  dailyTargetProbability: number;
  monthlyTargetProbability: number;
  confidencePercent: number;
  riskLevel: 'Low' | 'Medium' | 'High';
  insights: string[];
}

export interface CoachingSuggestion {
  title: string;
  description: string;
  priority: 'high' | 'medium' | 'low';
  category: 'conversion' | 'speed' | 'follow-up' | 'service-focus';
}

export interface CoachingData {
  suggestions: CoachingSuggestion[];
  topStrength: string;
  focusArea: string;
}

export const useAIInsights = (userId?: string) => {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [isGenerating, setIsGenerating] = useState(false);

  // Fetch cached predictions
  const { data: cachedPrediction, isLoading: predictionLoading } = useQuery({
    queryKey: ['ai-predictions', userId],
    queryFn: async () => {
      if (!userId) return null;
      const { data, error } = await supabase
        .from('ai_performance_predictions')
        .select('*')
        .eq('user_id', userId)
        .eq('prediction_type', 'sales')
        .single();
      
      if (error && error.code !== 'PGRST116') throw error;
      
      // Check if expired
      if (data && new Date(data.expires_at) < new Date()) {
        return null;
      }
      return data?.predictions as unknown as SalesPrediction | null;
    },
    enabled: !!userId,
  });

  // Fetch cached coaching
  const { data: cachedCoaching, isLoading: coachingLoading } = useQuery({
    queryKey: ['ai-coaching', userId],
    queryFn: async () => {
      if (!userId) return null;
      const { data, error } = await supabase
        .from('ai_coaching_suggestions')
        .select('*')
        .eq('user_id', userId)
        .single();
      
      if (error && error.code !== 'PGRST116') throw error;
      
      // Check if expired
      if (data && new Date(data.expires_at) < new Date()) {
        return null;
      }
      return data?.suggestions as unknown as CoachingData | null;
    },
    enabled: !!userId,
  });

  // Generate new predictions
  const generatePrediction = useMutation({
    mutationFn: async () => {
      if (!userId) throw new Error('User ID required');
      setIsGenerating(true);
      
      const { data, error } = await supabase.functions.invoke('ai-sales-coach', {
        body: { userId, action: 'predict' },
      });
      
      if (error) throw error;
      if (data.error) throw new Error(data.error);
      
      return data.data as SalesPrediction;
    },
    onSuccess: (data) => {
      queryClient.setQueryData(['ai-predictions', userId], data);
      queryClient.invalidateQueries({ queryKey: ['ai-predictions', userId] });
      toast({ title: 'Performance prediction generated' });
    },
    onError: (error: Error) => {
      toast({ title: 'Failed to generate prediction', description: error.message, variant: 'destructive' });
    },
    onSettled: () => {
      setIsGenerating(false);
    },
  });

  // Generate coaching suggestions
  const generateCoaching = useMutation({
    mutationFn: async () => {
      if (!userId) throw new Error('User ID required');
      setIsGenerating(true);
      
      const { data, error } = await supabase.functions.invoke('ai-sales-coach', {
        body: { userId, action: 'coach' },
      });
      
      if (error) throw error;
      if (data.error) throw new Error(data.error);
      
      return data.data as CoachingData;
    },
    onSuccess: (data) => {
      queryClient.setQueryData(['ai-coaching', userId], data);
      queryClient.invalidateQueries({ queryKey: ['ai-coaching', userId] });
      toast({ title: 'Coaching suggestions generated' });
    },
    onError: (error: Error) => {
      toast({ title: 'Failed to generate coaching', description: error.message, variant: 'destructive' });
    },
    onSettled: () => {
      setIsGenerating(false);
    },
  });

  return {
    prediction: cachedPrediction,
    coaching: cachedCoaching,
    isLoading: predictionLoading || coachingLoading,
    isGenerating,
    generatePrediction: generatePrediction.mutate,
    generateCoaching: generateCoaching.mutate,
  };
};
