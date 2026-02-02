import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';

export interface ResearchJob {
  id: string;
  prospect_id: string;
  research_depth: 'quick' | 'deep';
  status: 'queued' | 'processing' | 'completed' | 'failed';
  progress_percent: number;
  started_at: string | null;
  completed_at: string | null;
  error_message: string | null;
  research_output: Record<string, unknown>;
  website_analysis: Record<string, unknown>;
  job_analysis: Record<string, unknown>;
  news_analysis: Record<string, unknown>;
  pain_points_detected: string[];
  service_recommendations: Array<{ service: string; reason: string; confidence: number }>;
  outreach_pitch: string | null;
  created_at: string;
}

export const useResearchAgent = (prospectId?: string) => {
  const { toast } = useToast();
  const queryClient = useQueryClient();

  // Get research jobs for a prospect
  const { data: researchJobs, isLoading } = useQuery({
    queryKey: ['research-jobs', prospectId],
    queryFn: async () => {
      if (!prospectId) return [];

      const { data, error } = await supabase
        .from('ai_research_jobs')
        .select('*')
        .eq('prospect_id', prospectId)
        .order('created_at', { ascending: false });

      if (error) throw error;
      return (data || []).map(job => ({
        ...job,
        research_depth: job.research_depth as 'quick' | 'deep',
        status: job.status as 'queued' | 'processing' | 'completed' | 'failed',
        research_output: job.research_output as Record<string, unknown>,
        website_analysis: job.website_analysis as Record<string, unknown>,
        job_analysis: job.job_analysis as Record<string, unknown>,
        news_analysis: job.news_analysis as Record<string, unknown>,
        pain_points_detected: (job.pain_points_detected || []) as string[],
        service_recommendations: (job.service_recommendations || []) as Array<{ service: string; reason: string; confidence: number }>,
      })) as ResearchJob[];
    },
    enabled: !!prospectId,
    refetchInterval: (query) => {
      // Poll every 3 seconds if there's a running job
      const jobs = query.state.data as ResearchJob[] | undefined;
      const hasRunningJob = jobs?.some(j => j.status === 'queued' || j.status === 'processing');
      return hasRunningJob ? 3000 : false;
    },
  });

  // Start a new research job
  const startResearch = useMutation({
    mutationFn: async ({ 
      prospectId, 
      depth = 'quick' 
    }: { 
      prospectId: string; 
      depth?: 'quick' | 'deep' 
    }) => {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error('Not authenticated');

      // Create the research job
      const { data: job, error } = await supabase
        .from('ai_research_jobs')
        .insert({
          prospect_id: prospectId,
          requested_by: user.id,
          research_depth: depth,
          status: 'queued',
        })
        .select()
        .single();

      if (error) throw error;

      // Trigger the edge function to process research
      const { error: fnError } = await supabase.functions.invoke('ai-prospect-enrichment', {
        body: { 
          jobId: job.id,
          prospectId,
          depth,
        },
      });

      if (fnError) {
        console.error('Research trigger error:', fnError);
        // Update job status to failed
        await supabase
          .from('ai_research_jobs')
          .update({ status: 'failed', error_message: fnError.message })
          .eq('id', job.id);
      }

      return job;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['research-jobs'] });
      toast({ title: 'Research started', description: 'AI is analyzing the company...' });
    },
    onError: (error: Error) => {
      toast({ title: 'Failed to start research', description: error.message, variant: 'destructive' });
    },
  });

  // Get the latest completed research
  const latestResearch = researchJobs?.find(j => j.status === 'completed');
  const hasRunningJob = researchJobs?.some(j => j.status === 'queued' || j.status === 'processing');

  return {
    researchJobs: researchJobs || [],
    latestResearch,
    hasRunningJob,
    isLoading,
    startResearch: startResearch.mutate,
    startResearchAsync: startResearch.mutateAsync,
    isStarting: startResearch.isPending,
  };
};
