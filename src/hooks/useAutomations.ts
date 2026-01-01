import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';

// Non-hook utility functions for automations
export const sendWhatsAppMessage = async (type: 'deal_closed' | 'payment_received' | 'website_live', closureId: string) => {
  try {
    const { data, error } = await supabase.functions.invoke('send-whatsapp', {
      body: { type, closureId },
    });

    if (error) throw error;

    if (data?.whatsappUrl) {
      window.open(data.whatsappUrl, '_blank');
      toast.success('WhatsApp message ready', { description: 'Opening WhatsApp...' });
    }

    return data;
  } catch (error: any) {
    toast.error('WhatsApp error', { description: error.message });
    throw error;
  }
};

export const triggerInternalAlert = async (type: 'wrong_commitment' | 'target_met', closureId?: string, userId?: string) => {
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

export const checkSlaAlerts = async () => {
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

// Hook wrapper for backward compatibility
export const useAutomations = () => {
  return { sendWhatsAppMessage, triggerInternalAlert, checkSlaAlerts };
};
