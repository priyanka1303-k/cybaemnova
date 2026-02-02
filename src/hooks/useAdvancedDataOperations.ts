import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';

export interface CloudBackupConfig {
  id: string;
  tenant_id: string | null;
  provider: 'aws_s3' | 'azure_blob' | 'none';
  bucket_name: string | null;
  region: string | null;
  path_prefix: string;
  is_enabled: boolean;
  encrypt_before_upload: boolean;
  keep_local_copy: boolean;
  last_sync_at: string | null;
}

export interface EnvironmentConfig {
  id: string;
  tenant_id: string | null;
  environment_label: 'production' | 'staging' | 'demo' | 'development';
  is_current: boolean;
  allow_restore_from: string[];
  allow_restore_to: string[];
}

export interface DemoResetLog {
  id: string;
  reset_by: string;
  reset_type: 'demo_reset' | 'full_reset' | 'anonymization';
  modules_cleared: string[];
  records_deleted: Record<string, number>;
  backup_created_before: boolean;
  sample_data_loaded: boolean;
  duration_seconds: number | null;
  status: string;
  created_at: string;
  profiles?: { full_name: string; email: string };
}

export interface AnonymizationLog {
  id: string;
  anonymized_by: string;
  anonymization_scope: 'clients' | 'contacts' | 'full';
  tables_processed: string[];
  records_anonymized: Record<string, number>;
  preserve_structure: boolean;
  mask_financials: boolean;
  status: string;
  started_at: string;
  completed_at: string | null;
  profiles?: { full_name: string; email: string };
}

const DEMO_RESET_MODULES = [
  'ai_prospects',
  'prospects',
  'leads',
  'closures',
  'tasks',
  'service_work_items',
  'chat_messages',
  'incentives',
  'daily_call_logs',
];

export const useAdvancedDataOperations = () => {
  const queryClient = useQueryClient();
  const { toast } = useToast();

  // Fetch cloud backup config
  const { data: cloudConfig } = useQuery({
    queryKey: ['cloud-backup-config'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('cloud_backup_config')
        .select('*')
        .limit(1)
        .maybeSingle();

      if (error && error.code !== 'PGRST116') throw error;
      return data as CloudBackupConfig | null;
    },
  });

  // Fetch environment config
  const { data: envConfig } = useQuery({
    queryKey: ['environment-config'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('environment_config')
        .select('*')
        .limit(1)
        .maybeSingle();

      if (error && error.code !== 'PGRST116') throw error;
      return data as EnvironmentConfig | null;
    },
  });

  // Fetch demo reset logs
  const { data: demoResetLogs } = useQuery({
    queryKey: ['demo-reset-logs'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('demo_reset_logs')
        .select('*, profiles:reset_by(full_name, email)')
        .order('created_at', { ascending: false })
        .limit(20);

      if (error) throw error;
      return data as unknown as DemoResetLog[];
    },
  });

  // Fetch anonymization logs
  const { data: anonymizationLogs } = useQuery({
    queryKey: ['anonymization-logs'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('anonymization_logs')
        .select('*, profiles:anonymized_by(full_name, email)')
        .order('started_at', { ascending: false })
        .limit(20);

      if (error) throw error;
      return data as unknown as AnonymizationLog[];
    },
  });

  // Update cloud config
  const updateCloudConfig = useMutation({
    mutationFn: async (params: Partial<CloudBackupConfig>) => {
      const { data: userData } = await supabase.auth.getUser();
      if (!userData.user) throw new Error('Not authenticated');

      const { data: profile } = await supabase
        .from('profiles')
        .select('tenant_id')
        .eq('id', userData.user.id)
        .single();

      if (cloudConfig?.id) {
        const { data, error } = await supabase
          .from('cloud_backup_config')
          .update({ ...params, updated_at: new Date().toISOString() })
          .eq('id', cloudConfig.id)
          .select()
          .single();

        if (error) throw error;
        return data;
      } else {
        const { data, error } = await supabase
          .from('cloud_backup_config')
          .insert({
            provider: params.provider || 'none',
            bucket_name: params.bucket_name,
            region: params.region,
            path_prefix: params.path_prefix || 'backups/',
            is_enabled: params.is_enabled ?? false,
            encrypt_before_upload: params.encrypt_before_upload ?? true,
            keep_local_copy: params.keep_local_copy ?? true,
            tenant_id: profile?.tenant_id,
          })
          .select()
          .single();

        if (error) throw error;
        return data;
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['cloud-backup-config'] });
      toast({ title: 'Cloud Backup Configuration Updated' });
    },
    onError: (error: Error) => {
      toast({ title: 'Failed to update config', description: error.message, variant: 'destructive' });
    },
  });

  // Update environment config
  const updateEnvConfig = useMutation({
    mutationFn: async (params: Partial<EnvironmentConfig>) => {
      const { data: userData } = await supabase.auth.getUser();
      if (!userData.user) throw new Error('Not authenticated');

      const { data: profile } = await supabase
        .from('profiles')
        .select('tenant_id')
        .eq('id', userData.user.id)
        .single();

      if (envConfig?.id) {
        const { data, error } = await supabase
          .from('environment_config')
          .update({ ...params, updated_at: new Date().toISOString() })
          .eq('id', envConfig.id)
          .select()
          .single();

        if (error) throw error;
        return data;
      } else {
        const { data, error } = await supabase
          .from('environment_config')
          .insert({
            environment_label: params.environment_label || 'production',
            allow_restore_from: params.allow_restore_from || [],
            allow_restore_to: params.allow_restore_to || [],
            tenant_id: profile?.tenant_id,
          })
          .select()
          .single();

        if (error) throw error;
        return data;
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['environment-config'] });
      toast({ title: 'Environment Configuration Updated' });
    },
    onError: (error: Error) => {
      toast({ title: 'Failed to update environment', description: error.message, variant: 'destructive' });
    },
  });

  // Demo Reset
  const demoReset = useMutation({
    mutationFn: async (params: {
      confirmationPhrase: string;
      createBackupFirst: boolean;
      loadSampleData: boolean;
    }) => {
      const startTime = Date.now();
      
      if (params.confirmationPhrase !== 'RESET DEMO DATA') {
        throw new Error('Invalid confirmation phrase');
      }

      const { data: userData } = await supabase.auth.getUser();
      if (!userData.user) throw new Error('Not authenticated');

      const { data: profile } = await supabase
        .from('profiles')
        .select('tenant_id')
        .eq('id', userData.user.id)
        .single();

      let backupId: string | null = null;

      // Create backup first if requested
      if (params.createBackupFirst) {
        const { data: backupJob, error: backupError } = await supabase
          .from('backup_jobs')
          .insert({
            created_by: userData.user.id,
            tenant_id: profile?.tenant_id,
            backup_type: 'manual' as const,
            status: 'in_progress' as const,
            modules_included: DEMO_RESET_MODULES,
            include_audit_logs: false,
            started_at: new Date().toISOString(),
          })
          .select()
          .single();

        if (!backupError && backupJob) {
          backupId = backupJob.id;
          await supabase.functions.invoke('backup-export', {
            body: { backupJobId: backupId },
          });
        }
      }

      // Call edge function to clear data
      const { data, error } = await supabase.functions.invoke('data-clear', {
        body: {
          scope: 'transactional',
          modules: DEMO_RESET_MODULES,
          backupId,
        },
      });

      if (error) throw error;

      const durationSeconds = Math.round((Date.now() - startTime) / 1000);

      // Log the reset
      await supabase
        .from('demo_reset_logs')
        .insert({
          reset_by: userData.user.id,
          tenant_id: profile?.tenant_id,
          reset_type: 'demo_reset',
          modules_cleared: DEMO_RESET_MODULES,
          records_deleted: data?.recordsDeleted || {},
          backup_created_before: params.createBackupFirst,
          backup_id: backupId,
          sample_data_loaded: params.loadSampleData,
          duration_seconds: durationSeconds,
          status: 'completed',
        });

      return { recordsDeleted: data?.recordsDeleted, durationSeconds };
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ['demo-reset-logs'] });
      queryClient.invalidateQueries();
      toast({ 
        title: 'Demo Reset Complete', 
        description: `Cleared data in ${data.durationSeconds}s. System is ready for demo.` 
      });
    },
    onError: (error: Error) => {
      toast({ title: 'Demo Reset Failed', description: error.message, variant: 'destructive' });
    },
  });

  // Data Anonymization
  const anonymizeData = useMutation({
    mutationFn: async (params: {
      scope: 'clients' | 'contacts' | 'full';
      preserveStructure: boolean;
      maskFinancials: boolean;
    }) => {
      const { data: userData } = await supabase.auth.getUser();
      if (!userData.user) throw new Error('Not authenticated');

      const { data: profile } = await supabase
        .from('profiles')
        .select('tenant_id')
        .eq('id', userData.user.id)
        .single();

      // Call edge function to anonymize
      const { data, error } = await supabase.functions.invoke('data-anonymize', {
        body: {
          scope: params.scope,
          preserveStructure: params.preserveStructure,
          maskFinancials: params.maskFinancials,
        },
      });

      if (error) throw error;

      // Log the anonymization
      await supabase
        .from('anonymization_logs')
        .insert({
          anonymized_by: userData.user.id,
          tenant_id: profile?.tenant_id,
          anonymization_scope: params.scope,
          tables_processed: data?.tablesProcessed || [],
          records_anonymized: data?.recordsAnonymized || {},
          preserve_structure: params.preserveStructure,
          mask_financials: params.maskFinancials,
          status: 'completed',
          completed_at: new Date().toISOString(),
        });

      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['anonymization-logs'] });
      queryClient.invalidateQueries();
      toast({ title: 'Data Anonymization Complete', description: 'All PII has been replaced with demo data.' });
    },
    onError: (error: Error) => {
      toast({ title: 'Anonymization Failed', description: error.message, variant: 'destructive' });
    },
  });

  return {
    cloudConfig,
    envConfig,
    demoResetLogs: demoResetLogs || [],
    anonymizationLogs: anonymizationLogs || [],
    DEMO_RESET_MODULES,
    updateCloudConfig,
    updateEnvConfig,
    demoReset,
    anonymizeData,
  };
};
