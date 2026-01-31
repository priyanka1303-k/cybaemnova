import { useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';

export type AITask = 
  | 'research' 
  | 'pitch' 
  | 'email' 
  | 'whatsapp' 
  | 'analysis' 
  | 'summary' 
  | 'intent' 
  | 'decision_maker' 
  | 'service_match' 
  | 'general';

export type EntityType = 'prospect' | 'lead' | 'client' | 'deal' | 'delivery';

export interface AIRequest {
  task: AITask;
  prompt: string;
  context?: Record<string, unknown>;
  entityType?: EntityType;
  entityId?: string;
  forceModel?: string;
}

export interface AIResponse {
  success: boolean;
  response: unknown;
  model: string;
  task: string;
  usage: {
    daily_used: number;
    daily_limit: number;
  };
}

export const useAIRouter = () => {
  const queryClient = useQueryClient();

  const askAI = useMutation({
    mutationFn: async (request: AIRequest): Promise<AIResponse> => {
      const { data: session } = await supabase.auth.getSession();
      
      const response = await fetch(
        `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/ai-router`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${session.session?.access_token}`,
          },
          body: JSON.stringify(request),
        }
      );

      if (!response.ok) {
        const error = await response.json();
        if (response.status === 429) {
          throw new Error(error.error || 'Rate limit exceeded');
        }
        if (response.status === 402) {
          throw new Error(error.error || 'AI credits exhausted');
        }
        throw new Error(error.error || 'AI request failed');
      }

      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['usage-stats'] });
    },
    onError: (error) => {
      toast.error(error.message);
    },
  });

  // Convenience methods for common tasks
  const researchCompany = (prompt: string, prospectId?: string) =>
    askAI.mutateAsync({
      task: 'research',
      prompt,
      entityType: prospectId ? 'prospect' : undefined,
      entityId: prospectId,
    });

  const generatePitch = (prompt: string, entityType?: EntityType, entityId?: string) =>
    askAI.mutateAsync({
      task: 'pitch',
      prompt,
      entityType,
      entityId,
    });

  const generateEmail = (prompt: string, entityType?: EntityType, entityId?: string) =>
    askAI.mutateAsync({
      task: 'email',
      prompt,
      entityType,
      entityId,
    });

  const generateWhatsApp = (prompt: string, entityType?: EntityType, entityId?: string) =>
    askAI.mutateAsync({
      task: 'whatsapp',
      prompt,
      entityType,
      entityId,
    });

  const detectIntent = (prompt: string, prospectId?: string) =>
    askAI.mutateAsync({
      task: 'intent',
      prompt,
      entityType: 'prospect',
      entityId: prospectId,
    });

  const findDecisionMakers = (prompt: string, prospectId?: string) =>
    askAI.mutateAsync({
      task: 'decision_maker',
      prompt,
      entityType: 'prospect',
      entityId: prospectId,
    });

  const matchServices = (prompt: string, entityType?: EntityType, entityId?: string) =>
    askAI.mutateAsync({
      task: 'service_match',
      prompt,
      entityType,
      entityId,
    });

  const askGeneral = (prompt: string, context?: Record<string, unknown>) =>
    askAI.mutateAsync({
      task: 'general',
      prompt,
      context,
    });

  return {
    askAI,
    researchCompany,
    generatePitch,
    generateEmail,
    generateWhatsApp,
    detectIntent,
    findDecisionMakers,
    matchServices,
    askGeneral,
    isLoading: askAI.isPending,
  };
};

// Task labels for UI
export const AI_TASK_LABELS: Record<AITask, string> = {
  research: 'Company Research',
  pitch: 'Sales Pitch',
  email: 'Email Draft',
  whatsapp: 'WhatsApp Message',
  analysis: 'Data Analysis',
  summary: 'Summary',
  intent: 'Intent Detection',
  decision_maker: 'Decision Maker Search',
  service_match: 'Service Matching',
  general: 'Ask AI',
};
