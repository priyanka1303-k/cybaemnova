import { useMutation } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';

export type ItsmAiMode = 'categorize' | 'resolve' | 'rca' | 'kb_suggest';

export const useItsmAiAssist = () => {
  return useMutation({
    mutationFn: async (input: { mode: ItsmAiMode; subject?: string; description?: string; context?: string }) => {
      const { data, error } = await supabase.functions.invoke('itsm-ai-assist', { body: input });
      if (error) throw error;
      if ((data as any)?.error) throw new Error((data as any).error);
      return data as { text: string; parsed: any };
    },
    onError: (e: Error) => toast.error(e.message),
  });
};
