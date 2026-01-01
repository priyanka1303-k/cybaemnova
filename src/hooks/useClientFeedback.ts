import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';

export interface ClientFeedback {
  id: string;
  closure_id: string;
  csat_rating: number | null;
  nps_score: number | null;
  comment: string | null;
  feedback_token: string | null;
  submitted_at: string | null;
}

export const useClientFeedback = () => {
  const queryClient = useQueryClient();
  const { toast } = useToast();

  const { data: feedbackList = [], isLoading } = useQuery({
    queryKey: ['client-feedback'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('client_feedback')
        .select('*')
        .order('created_at', { ascending: false });
      if (error) throw error;
      return data as ClientFeedback[];
    },
  });

  const submitFeedback = useMutation({
    mutationFn: async ({ 
      closureId, 
      csatRating, 
      npsScore, 
      comment 
    }: { 
      closureId: string; 
      csatRating: number; 
      npsScore: number; 
      comment?: string;
    }) => {
      const { data, error } = await supabase
        .from('client_feedback')
        .upsert({
          closure_id: closureId,
          csat_rating: csatRating,
          nps_score: npsScore,
          comment,
          submitted_at: new Date().toISOString(),
        }, { onConflict: 'closure_id' })
        .select()
        .single();
      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['client-feedback'] });
      toast({ title: 'Feedback submitted successfully' });
    },
    onError: (error: Error) => {
      toast({ title: 'Failed to submit feedback', description: error.message, variant: 'destructive' });
    },
  });

  // Calculate analytics
  const analytics = {
    avgCsat: feedbackList.length > 0 
      ? feedbackList.filter(f => f.csat_rating).reduce((sum, f) => sum + (f.csat_rating || 0), 0) / feedbackList.filter(f => f.csat_rating).length
      : 0,
    avgNps: feedbackList.length > 0
      ? feedbackList.filter(f => f.nps_score !== null).reduce((sum, f) => sum + (f.nps_score || 0), 0) / feedbackList.filter(f => f.nps_score !== null).length
      : 0,
    totalFeedback: feedbackList.filter(f => f.submitted_at).length,
    lowRatedCount: feedbackList.filter(f => (f.csat_rating || 5) <= 2).length,
    promoters: feedbackList.filter(f => (f.nps_score || 0) >= 9).length,
    detractors: feedbackList.filter(f => f.nps_score !== null && f.nps_score <= 6).length,
  };

  // NPS Score calculation (-100 to 100)
  const npsScore = analytics.totalFeedback > 0
    ? Math.round(((analytics.promoters - analytics.detractors) / analytics.totalFeedback) * 100)
    : 0;

  return {
    feedbackList,
    isLoading,
    submitFeedback,
    analytics: {
      ...analytics,
      npsScore,
    },
  };
};
