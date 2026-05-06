import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';

export interface ProspectAutomationSettings {
  id: string;
  tenant_id: string;
  is_enabled: boolean;
  auto_assign_enabled: boolean;
  default_assignee_id: string | null;
  auto_email_enabled: boolean;
  email_subject: string;
  email_body: string;
  notes_ai_email_enabled?: boolean;
  notes_ai_prompt_override?: string | null;
  created_at: string;
  updated_at: string;
}

const DEFAULT_SETTINGS: Partial<ProspectAutomationSettings> = {
  is_enabled: false,
  auto_assign_enabled: true,
  default_assignee_id: null,
  auto_email_enabled: true,
  notes_ai_email_enabled: false,
  notes_ai_prompt_override: null,
  email_subject: 'Introduction – {{company_name}}',
  email_body: `<p>Hi {{contact_name}},</p><p>Thanks for reaching out to {{company_name}}.</p><p>We specialize in IT services — digital marketing, cloud solutions, cybersecurity, and more — and have helped businesses similar to yours scale faster and operate more securely.</p><p>I'd love to understand your priorities and see how we can help. Let me know a time that works for you, and we can connect briefly.</p><p>Best,<br/>{{sender_name}}</p>`,
};

export const useProspectAutomation = () => {
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const { data: settings, isLoading } = useQuery({
    queryKey: ['prospect-automation-settings'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('prospect_automation_settings' as any)
        .select('*')
        .maybeSingle();
      if (error) throw error;
      return data as unknown as ProspectAutomationSettings | null;
    },
  });

  const upsertSettings = useMutation({
    mutationFn: async (updates: Partial<ProspectAutomationSettings>) => {
      const { data: userData } = await supabase.auth.getUser();
      if (!userData.user) throw new Error('Not authenticated');
      const { data: profile } = await supabase.from('profiles').select('tenant_id').eq('id', userData.user.id).single();
      if (!profile?.tenant_id) throw new Error('Tenant not found');

      if (settings?.id) {
        const { error } = await (supabase.from('prospect_automation_settings' as any) as any)
          .update(updates)
          .eq('id', settings.id);
        if (error) throw error;
      } else {
        const { error } = await (supabase.from('prospect_automation_settings' as any) as any)
          .insert({ ...DEFAULT_SETTINGS, ...updates, tenant_id: profile.tenant_id });
        if (error) throw error;
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['prospect-automation-settings'] });
      toast({ title: 'Automation settings saved' });
    },
    onError: (err: Error) => {
      toast({ title: 'Failed to save settings', description: err.message, variant: 'destructive' });
    },
  });

  const triggerAutomation = useMutation({
    mutationFn: async (prospectId: string) => {
      const { data, error } = await supabase.functions.invoke('prospect-automation', {
        body: { prospect_id: prospectId },
      });
      if (error) throw error;
      return data;
    },
    onSuccess: (data: any) => {
      if (data?.auto_assigned) {
        queryClient.invalidateQueries({ queryKey: ['prospects'] });
      }
      if (data?.email_sent) {
        queryClient.invalidateQueries({ queryKey: ['prospects'] });
      }
    },
    onError: (err: Error) => {
      console.error('Prospect automation failed (non-blocking):', err.message);
    },
  });

  return {
    settings: settings || (DEFAULT_SETTINGS as ProspectAutomationSettings),
    isLoading,
    upsertSettings: upsertSettings.mutate,
    isSaving: upsertSettings.isPending,
    triggerAutomation: triggerAutomation.mutate,
    isAutomationEnabled: settings?.is_enabled ?? false,
  };
};
