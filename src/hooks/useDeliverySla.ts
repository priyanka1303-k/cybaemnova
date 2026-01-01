import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';
import { useAutomations } from '@/hooks/useAutomations';

export const useDeliverySla = () => {
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const { sendWhatsAppMessage } = useAutomations();

  const { data: slaItems = [], isLoading, error } = useQuery({
    queryKey: ['delivery_sla'],
    queryFn: async () => {
      const { data, error } = await supabase.from('delivery_sla').select('*, closures(*)').order('created_at', { ascending: false });
      if (error) throw error;
      return data;
    },
  });

  const markDetailsReceived = useMutation({
    mutationFn: async (id: string) => {
      const { data, error } = await supabase.from('delivery_sla').update({ details_received: true }).eq('id', id).select().single();
      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['delivery_sla'] });
      toast({ title: 'SLA timer started!' });
    },
    onError: (error: Error) => {
      toast({ title: 'Failed to update', description: error.message, variant: 'destructive' });
    },
  });

  const markWebsiteLive = useMutation({
    mutationFn: async (id: string) => {
      const { data, error } = await supabase.from('delivery_sla').update({ website_live_time: new Date().toISOString() }).eq('id', id).select('*, closures(*)').single();
      if (error) throw error;
      return data;
    },
    onSuccess: async (data) => {
      queryClient.invalidateQueries({ queryKey: ['delivery_sla'] });
      toast({ title: 'Website marked as live!' });

      // Trigger WhatsApp message
      if (data.closures) {
        await sendWhatsAppMessage('website_live', data.closure_id);
      }
    },
    onError: (error: Error) => {
      toast({ title: 'Failed to update', description: error.message, variant: 'destructive' });
    },
  });

  return { slaItems, isLoading, error, markDetailsReceived, markWebsiteLive };
};
