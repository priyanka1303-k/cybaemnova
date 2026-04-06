import { useState } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';

export interface EmailSuggestion {
  type: 'short' | 'detailed' | 'followup';
  subject: string;
  body: string;
}

export const useAIEmailSuggestions = () => {
  const [suggestions, setSuggestions] = useState<EmailSuggestion[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const { toast } = useToast();

  const generateSuggestions = async (params: {
    lastEmail: { subject?: string; from?: string; body?: string };
    leadDetails?: Record<string, any>;
    conversationHistory?: string;
    tone?: 'professional' | 'friendly' | 'sales';
  }) => {
    setIsLoading(true);
    setSuggestions([]);

    try {
      const { data, error } = await supabase.functions.invoke('ai-email-suggest', {
        body: params,
      });

      if (error) throw new Error(error.message);
      if (!data?.success) throw new Error(data?.error || 'Failed to generate suggestions');

      setSuggestions(data.suggestions || []);
      return data.suggestions as EmailSuggestion[];
    } catch (err: any) {
      const message = err.message || 'Failed to generate AI suggestions';
      toast({ title: 'AI Suggestion Error', description: message, variant: 'destructive' });
      return [];
    } finally {
      setIsLoading(false);
    }
  };

  const clearSuggestions = () => setSuggestions([]);

  return { suggestions, isLoading, generateSuggestions, clearSuggestions };
};
