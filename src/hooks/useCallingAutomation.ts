import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';
import { useOrganizationSettings } from './useOrganizationSettings';

export interface TelephonyConfig {
  enabled: boolean;
  provider: string;
  api_key: string | null;
  api_secret: string | null;
  caller_id: string | null;
  webhook_url: string | null;
}

export interface WhatsAppAutomationConfig {
  enabled: boolean;
  auto_followup_interested: boolean;
  followup_delay_seconds: number;
}

export interface AIPredictionConfig {
  enabled: boolean;
  show_before_save: boolean;
}

export interface CallPrediction {
  enabled: boolean;
  prediction: 'interested' | 'not_interested' | 'neutral';
  confidence: number;
  reasoning?: string;
  inputSignals?: Record<string, unknown>;
}

export const useCallingAutomation = () => {
  const queryClient = useQueryClient();
  const { settings, updateSetting } = useOrganizationSettings();

  // Get config from settings
  const getConfig = <T>(key: string, defaultValue: T): T => {
    const setting = settings.find(s => s.setting_key === key);
    return setting ? (setting.setting_value as unknown as T) : defaultValue;
  };

  const telephonyConfig = getConfig<TelephonyConfig>('telephony_config', {
    enabled: false,
    provider: 'generic',
    api_key: null,
    api_secret: null,
    caller_id: null,
    webhook_url: null,
  });

  const whatsappAutomation = getConfig<WhatsAppAutomationConfig>('whatsapp_automation', {
    enabled: false,
    auto_followup_interested: false,
    followup_delay_seconds: 30,
  });

  const aiPredictionConfig = getConfig<AIPredictionConfig>('ai_prediction_config', {
    enabled: false,
    show_before_save: true,
  });

  // Initiate telephony call
  const initiateCall = useMutation({
    mutationFn: async ({ callLogId, mobile, salesExecutiveId }: { 
      callLogId?: string; 
      mobile: string; 
      salesExecutiveId: string;
    }) => {
      const { data, error } = await supabase.functions.invoke('telephony-call', {
        body: { action: 'initiate', callLogId, mobile, salesExecutiveId },
      });

      if (error) throw error;
      return data;
    },
    onSuccess: (data) => {
      if (data.success) {
        toast.success('Call initiated', { description: 'Connecting you to the client...' });
      } else if (data.fallbackToManual) {
        toast.info('Using manual call', { description: data.error || 'Telephony unavailable' });
      }
    },
    onError: (error: Error) => {
      toast.error('Call failed', { description: error.message });
    },
  });

  // Get AI prediction
  const getPrediction = async (params: {
    salesExecutiveId: string;
    mobile: string;
    callType: string;
    callDurationSeconds?: number;
    businessName?: string;
  }): Promise<CallPrediction | null> => {
    try {
      const { data, error } = await supabase.functions.invoke('ai-call-prediction', {
        body: {
          ...params,
          timeOfCall: new Date().toISOString(),
        },
      });

      if (error) {
        console.error('Prediction error:', error);
        return null;
      }

      return data as CallPrediction;
    } catch (error) {
      console.error('Prediction error:', error);
      return null;
    }
  };

  // Send WhatsApp follow-up
  const sendWhatsAppFollowup = useMutation({
    mutationFn: async ({ callLogId, mobile, businessName }: {
      callLogId: string;
      mobile: string;
      businessName: string;
    }) => {
      const { data, error } = await supabase.functions.invoke('whatsapp-followup', {
        body: { callLogId, mobile, businessName },
      });

      if (error) throw error;
      return data;
    },
    onSuccess: (data) => {
      if (data.success && data.whatsappUrl) {
        window.open(data.whatsappUrl, '_blank');
        toast.success('WhatsApp follow-up ready', { description: 'Opening WhatsApp...' });
      } else if (data.reason) {
        toast.info('WhatsApp not sent', { description: data.reason });
      }
    },
    onError: (error: Error) => {
      toast.error('WhatsApp error', { description: error.message });
    },
  });

  // Update telephony config
  const updateTelephonyConfig = useMutation({
    mutationFn: async (config: Partial<TelephonyConfig>) => {
      return updateSetting.mutateAsync({
        key: 'telephony_config',
        value: { ...telephonyConfig, ...config },
      });
    },
  });

  // Update WhatsApp automation config
  const updateWhatsAppConfig = useMutation({
    mutationFn: async (config: Partial<WhatsAppAutomationConfig>) => {
      return updateSetting.mutateAsync({
        key: 'whatsapp_automation',
        value: { ...whatsappAutomation, ...config },
      });
    },
  });

  // Update AI prediction config
  const updateAIPredictionConfig = useMutation({
    mutationFn: async (config: Partial<AIPredictionConfig>) => {
      return updateSetting.mutateAsync({
        key: 'ai_prediction_config',
        value: { ...aiPredictionConfig, ...config },
      });
    },
  });

  return {
    telephonyConfig,
    whatsappAutomation,
    aiPredictionConfig,
    initiateCall,
    getPrediction,
    sendWhatsAppFollowup,
    updateTelephonyConfig,
    updateWhatsAppConfig,
    updateAIPredictionConfig,
  };
};