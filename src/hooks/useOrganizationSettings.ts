import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';
import type { Json } from '@/integrations/supabase/types';

export interface OrganizationSetting {
  id: string;
  setting_key: string;
  setting_value: Record<string, unknown>;
  setting_type: string;
  description: string | null;
  created_at: string;
  updated_at: string;
}

export interface CompanyInfo {
  name: string;
  logo_url: string | null;
  email?: string;
  phone?: string;
  address?: string;
  website?: string;
  gst?: string;
}

export interface RegionalSettings {
  base_currency: string;
  timezone: string;
}

export interface WorkingHours {
  days: string[];
  start_time: string;
  end_time: string;
}

export interface SlaDefaults {
  default_hours: number;
  warning_threshold_hours: number;
}

export interface CallingConfig {
  daily_target: number;
  same_day_edit_only: boolean;
}

export const useOrganizationSettings = () => {
  const queryClient = useQueryClient();
  const { toast } = useToast();

  const { data: settings = [], isLoading, error } = useQuery({
    queryKey: ['organization-settings'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('organization_settings')
        .select('*')
        .order('setting_key');
      if (error) throw error;
      return data as OrganizationSetting[];
    },
  });

  const getSetting = <T>(key: string, defaultValue: T): T => {
    const setting = settings.find(s => s.setting_key === key);
    return setting ? (setting.setting_value as unknown as T) : defaultValue;
  };

  const companyInfo = getSetting<CompanyInfo>('company_info', { name: 'Company', logo_url: null });
  const regional = getSetting<RegionalSettings>('regional', { base_currency: 'INR', timezone: 'Asia/Kolkata' });
  const workingHours = getSetting<WorkingHours>('working_hours', { days: [], start_time: '09:00', end_time: '18:00' });
  const slaDefaults = getSetting<SlaDefaults>('sla_defaults', { default_hours: 48, warning_threshold_hours: 6 });
  const callingConfig = getSetting<CallingConfig>('calling_config', { daily_target: 50, same_day_edit_only: true });

  const updateSetting = useMutation({
    mutationFn: async ({ key, value }: { key: string; value: Json }) => {
      const { data, error } = await supabase
        .from('organization_settings')
        .update({ setting_value: value })
        .eq('setting_key', key)
        .select()
        .single();
      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['organization-settings'] });
      toast({ title: 'Settings updated successfully' });
    },
    onError: (error: Error) => {
      toast({ title: 'Failed to update settings', description: error.message, variant: 'destructive' });
    },
  });

  return {
    settings,
    isLoading,
    error,
    companyInfo,
    regional,
    workingHours,
    slaDefaults,
    callingConfig,
    updateSetting,
  };
};
