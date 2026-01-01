import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';

export const useAutomations = () => {
  const { toast } = useToast();

  const sendWhatsAppMessage = async (type: 'deal_closed' | 'payment_received' | 'website_live', closureId: string) => {
    try {
      const { data, error } = await supabase.functions.invoke('send-whatsapp', {
        body: { type, closureId },
      });

      if (error) throw error;

      if (data.whatsappUrl) {
        window.open(data.whatsappUrl, '_blank');
        toast({ title: 'WhatsApp message ready', description: 'Opening WhatsApp...' });
      }

      return data;
    } catch (error: any) {
      toast({ title: 'WhatsApp error', description: error.message, variant: 'destructive' });
      throw error;
    }
  };

  const triggerInternalAlert = async (type: 'wrong_commitment' | 'target_met', closureId?: string, userId?: string) => {
    try {
      const { data, error } = await supabase.functions.invoke('internal-alerts', {
        body: { type, closureId, userId },
      });

      if (error) throw error;
      return data;
    } catch (error: any) {
      console.error('Internal alert error:', error);
    }
  };

  const checkSlaAlerts = async () => {
    try {
      const { data, error } = await supabase.functions.invoke('check-sla-alerts', {
        body: {},
      });

      if (error) throw error;
      return data;
    } catch (error: any) {
      console.error('SLA check error:', error);
    }
  };

  return { sendWhatsAppMessage, triggerInternalAlert, checkSlaAlerts };
};
