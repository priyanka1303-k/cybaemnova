import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';

export interface LinkedInPostAnalysis {
  id: string;
  post_url: string | null;
  post_content: string;
  author_name: string | null;
  author_headline: string | null;
  post_timestamp: string | null;
  is_lead: boolean;
  lead_score: number;
  requirement_type: string | null;
  intent_summary: string | null;
  urgency: string;
  suggested_action: string;
  ai_comment: string | null;
  ai_dm_message: string | null;
  prospect_id: string | null;
  prospect_name: string | null;
  status: string;
  analyzed_by: string | null;
  created_at: string;
}

export interface SearchQuery {
  query: string;
  category: string;
  intent_strength: string;
}

export const useLinkedInPostAnalysis = () => {
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const { data: analyses = [], isLoading } = useQuery({
    queryKey: ['linkedin_post_analyses'],
    queryFn: async () => {
      const { data, error } = await (supabase.from('linkedin_post_analyses' as any) as any)
        .select('*')
        .order('created_at', { ascending: false })
        .limit(100);
      if (error) throw error;
      return (data || []) as LinkedInPostAnalysis[];
    },
  });

  const analyzePost = useMutation({
    mutationFn: async (postData: {
      post_content: string;
      author_name?: string;
      author_headline?: string;
      post_timestamp?: string;
      post_url?: string;
    }) => {
      const { data, error } = await supabase.functions.invoke('analyze-linkedin-post', {
        body: { action: 'analyze', ...postData },
      });
      if (error) throw error;
      if (data?.error) throw new Error(data.error);
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['linkedin_post_analyses'] });
      toast({ title: 'Post analyzed successfully' });
    },
    onError: (err: Error) => {
      toast({ title: 'Analysis failed', description: err.message, variant: 'destructive' });
    },
  });

  const generateQueries = useMutation({
    mutationFn: async () => {
      const { data, error } = await supabase.functions.invoke('analyze-linkedin-post', {
        body: { action: 'generate_queries' },
      });
      if (error) throw error;
      if (data?.error) throw new Error(data.error);
      return data.queries as SearchQuery[];
    },
    onError: (err: Error) => {
      toast({ title: 'Failed to generate queries', description: err.message, variant: 'destructive' });
    },
  });

  const updateStatus = useMutation({
    mutationFn: async ({ id, status }: { id: string; status: string }) => {
      const { error } = await (supabase.from('linkedin_post_analyses' as any) as any)
        .update({ status })
        .eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['linkedin_post_analyses'] });
    },
  });

  return {
    analyses,
    isLoading,
    analyzePost,
    generateQueries,
    updateStatus,
  };
};
