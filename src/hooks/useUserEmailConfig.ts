import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/hooks/use-toast';
import { verifySmtpConnection } from '@/lib/sendEmail';

export interface UserEmailConfig {
  id: string;
  user_id: string;
  config_type: 'smtp' | 'google_oauth' | 'microsoft_oauth';
  email_address: string;
  smtp_host: string | null;
  smtp_port: number | null;
  smtp_encryption: 'ssl' | 'tls' | 'none' | null;
  smtp_username: string | null;
  smtp_password_encrypted: string | null;
  from_name: string | null;
  is_default: boolean;
  is_verified: boolean;
  last_verified_at: string | null;
  oauth_provider: string | null;
  oauth_status: string | null;
  tenant_id: string | null;
  created_at: string;
  updated_at: string;
}

export const useUserEmailConfig = () => {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const { toast } = useToast();

  const { data: emailConfigs = [], isLoading } = useQuery({
    queryKey: ['user-email-configs', user?.id],
    enabled: !!user,
    queryFn: async () => {
      const { data, error } = await (supabase
        .from('user_email_configs') as any)
        .select('*')
        .eq('user_id', user!.id)
        .order('is_default', { ascending: false });
      if (error) throw error;
      return data as UserEmailConfig[];
    },
  });

  const defaultConfig = emailConfigs.find(c => c.is_default) || emailConfigs[0] || null;

  const saveConfig = useMutation({
    mutationFn: async (config: Partial<UserEmailConfig> & { email_address: string }) => {
      const payload = {
        ...config,
        user_id: user!.id,
        updated_at: new Date().toISOString(),
      };

      if (config.id) {
        const { error } = await (supabase.from('user_email_configs') as any)
          .update(payload)
          .eq('id', config.id);
        if (error) throw error;
      } else {
        // If setting as default, unset other defaults first
        if (config.is_default !== false) {
          await (supabase.from('user_email_configs') as any)
            .update({ is_default: false })
            .eq('user_id', user!.id);
        }
        const { error } = await (supabase.from('user_email_configs') as any)
          .insert({ ...payload, is_default: true });
        if (error) throw error;
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['user-email-configs'] });
      toast({ title: 'Email configuration saved' });
    },
    onError: (err: Error) => {
      toast({ title: 'Failed to save config', description: err.message, variant: 'destructive' });
    },
  });

  const deleteConfig = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await (supabase.from('user_email_configs') as any)
        .delete()
        .eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['user-email-configs'] });
      toast({ title: 'Email configuration removed' });
    },
  });

  const testConnection = useMutation({
    mutationFn: async (config: Partial<UserEmailConfig>) => {
      if (config.config_type !== 'smtp') {
        throw new Error('Only SMTP connections can be tested');
      }
      const result = await verifySmtpConnection({
        host: config.smtp_host || '',
        port: config.smtp_port || 587,
        encryption: (config.smtp_encryption as any) || 'tls',
        username: config.smtp_username || undefined,
        password: config.smtp_password_encrypted || undefined,
        from_email: config.email_address || '',
      });

      if (result.success) {
        // Mark as verified
        if (config.id) {
          await (supabase.from('user_email_configs') as any)
            .update({ is_verified: true, last_verified_at: new Date().toISOString() })
            .eq('id', config.id);
          queryClient.invalidateQueries({ queryKey: ['user-email-configs'] });
        }
      }

      return result;
    },
    onSuccess: () => {
      toast({ title: 'SMTP connection verified successfully' });
    },
    onError: (err: Error) => {
      toast({ title: 'Connection test failed', description: err.message, variant: 'destructive' });
    },
  });

  const setDefault = useMutation({
    mutationFn: async (id: string) => {
      await (supabase.from('user_email_configs') as any)
        .update({ is_default: false })
        .eq('user_id', user!.id);
      const { error } = await (supabase.from('user_email_configs') as any)
        .update({ is_default: true })
        .eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['user-email-configs'] });
      toast({ title: 'Default email account updated' });
    },
  });

  return {
    emailConfigs,
    defaultConfig,
    isLoading,
    saveConfig,
    deleteConfig,
    testConnection,
    setDefault,
  };
};
