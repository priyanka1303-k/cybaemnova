import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';

export interface ProspectAdminSettings {
  id: string;
  tenant_id: string;
  keyword_mappings: Record<string, string>;
  scoring_rules: Record<string, number>;
  intent_thresholds: { hot: number; warm: number; cold: number };
  auto_conversion_enabled: boolean;
  auto_conversion_threshold: number;
  enabled_sources: string[];
  created_at: string;
  updated_at: string;
}

const DEFAULT_SETTINGS: Omit<ProspectAdminSettings, 'id' | 'tenant_id' | 'created_at' | 'updated_at'> = {
  keyword_mappings: {
    'seo,leads,marketing,advertising,social media,google ads,facebook ads': 'Digital Marketing',
    'server,it support,network,hardware,infrastructure': 'IT Infrastructure',
    'data breach,security audit,firewall,cybersecurity,compliance': 'Cybersecurity',
    'hiring,developer,recruitment,staffing,talent': 'Staffing',
    'software,crm,erp,automation,saas': 'ERP/CRM',
    'cloud,aws,azure,migration,hosting': 'Cloud Services',
    'web design,website,app development,mobile app': 'Web & App Development',
  },
  scoring_rules: {
    requirement_posted: 50,
    hiring_signal: 40,
    running_ads: 30,
    weak_online_presence: 20,
    website_visit: 10,
    social_engagement: 15,
    form_submission: 25,
  },
  intent_thresholds: { hot: 80, warm: 50, cold: 0 },
  auto_conversion_enabled: false,
  auto_conversion_threshold: 80,
  enabled_sources: ['indiamart', 'justdial', 'sulekha', 'linkedin', 'job_portals'],
};

export const useProspectAdminSettings = () => {
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const { data: settings, isLoading } = useQuery({
    queryKey: ['prospect-admin-settings'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('prospect_admin_settings')
        .select('*')
        .maybeSingle();
      if (error) throw error;
      return data as unknown as ProspectAdminSettings | null;
    },
  });

  const upsertSettings = useMutation({
    mutationFn: async (updates: Partial<ProspectAdminSettings>) => {
      const { data: userData } = await supabase.auth.getUser();
      if (!userData.user) throw new Error('Not authenticated');
      const { data: profile } = await supabase.from('profiles').select('tenant_id').eq('id', userData.user.id).single();
      if (!profile?.tenant_id) throw new Error('Tenant not found');

      if (settings?.id) {
        const { error } = await supabase
          .from('prospect_admin_settings')
          .update(updates as any)
          .eq('id', settings.id);
        if (error) throw error;
      } else {
        const { error } = await supabase
          .from('prospect_admin_settings')
          .insert({ ...DEFAULT_SETTINGS, ...updates, tenant_id: profile.tenant_id } as any);
        if (error) throw error;
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['prospect-admin-settings'] });
      toast({ title: 'Settings saved successfully' });
    },
    onError: (err: Error) => {
      toast({ title: 'Failed to save settings', description: err.message, variant: 'destructive' });
    },
  });

  return {
    settings: settings || (DEFAULT_SETTINGS as unknown as ProspectAdminSettings),
    isLoading,
    upsertSettings: upsertSettings.mutate,
    isSaving: upsertSettings.isPending,
  };
};
