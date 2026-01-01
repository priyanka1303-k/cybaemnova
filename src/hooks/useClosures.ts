import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';
import { useAutomations } from '@/hooks/useAutomations';

export const useClosures = () => {
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const { sendWhatsAppMessage, triggerInternalAlert } = useAutomations();

  const { data: closures = [], isLoading, error } = useQuery({
    queryKey: ['closures'],
    queryFn: async () => {
      const { data, error } = await supabase.from('closures').select('*').order('created_at', { ascending: false });
      if (error) throw error;
      return data;
    },
  });

  const createClosure = useMutation({
    mutationFn: async (closureData: any) => {
      const { data: userData } = await supabase.auth.getUser();
      if (!userData.user) throw new Error('Not authenticated');

      const { data, error } = await supabase
        .from('closures')
        .insert({ ...closureData, sales_executive_id: userData.user.id, amount: 15000 })
        .select()
        .single();

      if (error) throw error;
      return { closure: data, userId: userData.user.id };
    },
    onSuccess: async ({ closure, userId }) => {
      queryClient.invalidateQueries({ queryKey: ['closures'] });
      queryClient.invalidateQueries({ queryKey: ['delivery_sla'] });
      toast({ title: 'Deal closed successfully' });

      // Trigger WhatsApp message
      await sendWhatsAppMessage('deal_closed', closure.id);
      
      // Check for target met
      await triggerInternalAlert('target_met', undefined, userId);

      // Check for wrong commitment
      if (closure.wrong_commitment) {
        await triggerInternalAlert('wrong_commitment', closure.id);
      }
    },
    onError: (error: Error) => {
      toast({ title: 'Failed to create closure', description: error.message, variant: 'destructive' });
    },
  });

  const updateClosure = useMutation({
    mutationFn: async ({ id, ...closureData }: any) => {
      const { data: oldClosure } = await supabase.from('closures').select('*').eq('id', id).single();
      const { data, error } = await supabase.from('closures').update(closureData).eq('id', id).select().single();
      if (error) throw error;
      return { closure: data, oldClosure };
    },
    onSuccess: async ({ closure, oldClosure }) => {
      queryClient.invalidateQueries({ queryKey: ['closures'] });
      queryClient.invalidateQueries({ queryKey: ['delivery_sla'] });
      toast({ title: 'Closure updated successfully' });

      // If payment status changed to received
      if (oldClosure?.payment_status !== 'received' && closure.payment_status === 'received') {
        await sendWhatsAppMessage('payment_received', closure.id);
      }

      // Check for wrong commitment flag change
      if (!oldClosure?.wrong_commitment && closure.wrong_commitment) {
        await triggerInternalAlert('wrong_commitment', closure.id);
      }
    },
    onError: (error: Error) => {
      toast({ title: 'Failed to update closure', description: error.message, variant: 'destructive' });
    },
  });

  return { closures, isLoading, error, createClosure, updateClosure };
};
