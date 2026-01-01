import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';

export interface BackgroundJob {
  id: string;
  job_type: string;
  payload: Record<string, any>;
  status: 'pending' | 'processing' | 'completed' | 'failed';
  priority: number;
  attempts: number;
  max_attempts: number;
  error_message?: string;
  scheduled_at: string;
  started_at?: string;
  completed_at?: string;
  created_at: string;
}

export const useBackgroundJobs = () => {
  const queryClient = useQueryClient();
  const { toast } = useToast();

  // Fetch all background jobs (admin only)
  const { data: jobs = [], isLoading } = useQuery({
    queryKey: ['background-jobs'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('background_jobs')
        .select('*')
        .order('created_at', { ascending: false })
        .limit(100);

      if (error) throw error;
      return data as BackgroundJob[];
    },
  });

  // Create a new background job
  const createJob = useMutation({
    mutationFn: async (jobData: {
      job_type: string;
      payload: Record<string, any>;
      priority?: number;
      scheduled_at?: string;
    }) => {
      const { data, error } = await supabase
        .from('background_jobs')
        .insert({
          job_type: jobData.job_type,
          payload: jobData.payload,
          priority: jobData.priority || 0,
          scheduled_at: jobData.scheduled_at || new Date().toISOString(),
        })
        .select()
        .single();

      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['background-jobs'] });
    },
    onError: (error: Error) => {
      console.error('Failed to create background job:', error);
    },
  });

  // Queue AI prediction job
  const queueAIPrediction = async (userId: string) => {
    return createJob.mutateAsync({
      job_type: 'ai_prediction',
      payload: { userId, action: 'predict' },
      priority: 1,
    });
  };

  // Queue AI coaching job
  const queueAICoaching = async (userId: string) => {
    return createJob.mutateAsync({
      job_type: 'ai_coaching',
      payload: { userId, action: 'coach' },
      priority: 1,
    });
  };

  // Queue report generation job
  const queueReportGeneration = async (reportType: string, filters: Record<string, any>) => {
    return createJob.mutateAsync({
      job_type: 'report_generation',
      payload: { reportType, filters },
      priority: 2,
    });
  };

  // Queue Zoho sync job
  const queueZohoSync = async (closureId: string, action: string) => {
    return createJob.mutateAsync({
      job_type: 'zoho_sync',
      payload: { closureId, action },
      priority: 0, // High priority for payment syncs
    });
  };

  // Queue email job
  const queueEmail = async (emailData: Record<string, any>) => {
    return createJob.mutateAsync({
      job_type: 'send_email',
      payload: emailData,
      priority: 1,
    });
  };

  // Queue WhatsApp job
  const queueWhatsApp = async (messageData: Record<string, any>) => {
    return createJob.mutateAsync({
      job_type: 'send_whatsapp',
      payload: messageData,
      priority: 1,
    });
  };

  return {
    jobs,
    isLoading,
    createJob,
    queueAIPrediction,
    queueAICoaching,
    queueReportGeneration,
    queueZohoSync,
    queueEmail,
    queueWhatsApp,
  };
};
