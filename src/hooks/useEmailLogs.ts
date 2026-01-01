import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';

export interface EmailLog {
  id: string;
  closure_id: string | null;
  lead_id: string | null;
  sender_email: string;
  recipient_email: string;
  subject: string;
  body_preview: string | null;
  email_type: string;
  direction: string;
  status: string;
  attachments: any[];
  sent_at: string | null;
  created_at: string;
}

export const useEmailLogs = (entityId?: string, entityType?: 'closure' | 'lead') => {
  const queryClient = useQueryClient();
  const { toast } = useToast();

  const { data: emails = [], isLoading } = useQuery({
    queryKey: ['email_logs', entityId, entityType],
    queryFn: async () => {
      let query = supabase.from('email_logs').select('*').order('created_at', { ascending: false });
      
      if (entityId && entityType === 'closure') {
        query = query.eq('closure_id', entityId);
      } else if (entityId && entityType === 'lead') {
        query = query.eq('lead_id', entityId);
      }
      
      const { data, error } = await query;
      if (error) throw error;
      return data as EmailLog[];
    },
  });

  const logEmail = useMutation({
    mutationFn: async (emailData: {
      closure_id?: string;
      lead_id?: string;
      sender_email: string;
      recipient_email: string;
      subject: string;
      body_preview?: string;
      email_type?: string;
      direction?: string;
      status?: string;
      attachments?: any[];
    }) => {
      const { data, error } = await supabase
        .from('email_logs')
        .insert({
          ...emailData,
          email_type: emailData.email_type || 'manual',
          direction: emailData.direction || 'outgoing',
          status: emailData.status || 'sent',
          sent_at: new Date().toISOString(),
        })
        .select()
        .single();
      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['email_logs'] });
    },
    onError: (error: Error) => {
      toast({ title: 'Failed to log email', description: error.message, variant: 'destructive' });
    },
  });

  return { emails, isLoading, logEmail };
};
