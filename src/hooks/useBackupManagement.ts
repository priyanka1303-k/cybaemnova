import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';

export interface BackupJob {
  id: string;
  tenant_id: string | null;
  created_by: string | null;
  backup_type: 'manual' | 'scheduled';
  status: 'pending' | 'in_progress' | 'completed' | 'failed';
  file_name: string | null;
  file_size_bytes: number | null;
  file_url: string | null;
  modules_included: string[];
  include_audit_logs: boolean;
  error_message: string | null;
  started_at: string | null;
  completed_at: string | null;
  expires_at: string | null;
  created_at: string;
  profiles?: { full_name: string; email: string };
}

export interface BackupSchedule {
  id: string;
  tenant_id: string | null;
  schedule_type: 'daily' | 'weekly' | 'monthly';
  is_enabled: boolean;
  include_audit_logs: boolean;
  retention_days: number;
  last_run_at: string | null;
  next_run_at: string | null;
}

export interface DataClearLog {
  id: string;
  cleared_by: string;
  clear_scope: 'transactional' | 'full_reset';
  modules_cleared: string[];
  records_deleted: Record<string, number>;
  backup_id: string | null;
  created_at: string;
  profiles?: { full_name: string; email: string };
}

export interface RestoreLog {
  id: string;
  restored_by: string;
  backup_id: string;
  restore_mode: 'full' | 'partial';
  modules_restored: string[] | null;
  records_restored: Record<string, number> | null;
  status: string;
  created_at: string;
  profiles?: { full_name: string; email: string };
}

const BACKUP_MODULES = [
  { key: 'clients', label: 'Clients / Businesses', table: 'clients' },
  { key: 'leads', label: 'Leads', table: 'leads' },
  { key: 'closures', label: 'Deals / Closures', table: 'closures' },
  { key: 'ai_prospects', label: 'AI Prospects', table: 'ai_prospects' },
  { key: 'prospects', label: 'Prospects', table: 'prospects' },
  { key: 'tasks', label: 'Tasks', table: 'tasks' },
  { key: 'service_work_items', label: 'Support / SLA Work Items', table: 'service_work_items' },
  { key: 'chat_messages', label: 'Chat Messages', table: 'chat_messages' },
  { key: 'incentives', label: 'Incentives', table: 'incentives' },
  { key: 'automations', label: 'Automations', table: 'automations' },
  { key: 'ai_configuration', label: 'AI Configuration', table: 'ai_configuration' },
  { key: 'profiles', label: 'User Profiles', table: 'profiles' },
] as const;

export const useBackupManagement = () => {
  const queryClient = useQueryClient();
  const { toast } = useToast();

  // Fetch backup jobs
  const { data: backupJobs, isLoading: isLoadingJobs } = useQuery({
    queryKey: ['backup-jobs'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('backup_jobs')
        .select('*, profiles:created_by(full_name, email)')
        .order('created_at', { ascending: false })
        .limit(50);

      if (error) throw error;
      return data as unknown as BackupJob[];
    },
  });

  // Fetch backup schedule
  const { data: backupSchedule, isLoading: isLoadingSchedule } = useQuery({
    queryKey: ['backup-schedule'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('backup_schedules')
        .select('*')
        .limit(1)
        .single();

      if (error && error.code !== 'PGRST116') throw error;
      return data as BackupSchedule | null;
    },
  });

  // Fetch data clear logs
  const { data: clearLogs, isLoading: isLoadingClearLogs } = useQuery({
    queryKey: ['data-clear-logs'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('data_clear_logs')
        .select('*, profiles:cleared_by(full_name, email)')
        .order('created_at', { ascending: false })
        .limit(20);

      if (error) throw error;
      return data as unknown as DataClearLog[];
    },
  });

  // Fetch restore logs
  const { data: restoreLogs, isLoading: isLoadingRestoreLogs } = useQuery({
    queryKey: ['restore-logs'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('restore_logs')
        .select('*, profiles:restored_by(full_name, email)')
        .order('created_at', { ascending: false })
        .limit(20);

      if (error) throw error;
      return data as unknown as RestoreLog[];
    },
  });

  // Get data counts for backup preview
  const { data: dataCounts } = useQuery({
    queryKey: ['data-counts'],
    queryFn: async () => {
      const { data, error } = await supabase.rpc('get_tenant_data_counts');
      if (error) throw error;
      return data as Record<string, number>;
    },
  });

  // Create manual backup
  const createBackup = useMutation({
    mutationFn: async (params: { 
      modules?: string[]; 
      includeAuditLogs?: boolean;
    }) => {
      const { data: userData } = await supabase.auth.getUser();
      if (!userData.user) throw new Error('Not authenticated');

      // Get user's tenant
      const { data: profile } = await supabase
        .from('profiles')
        .select('tenant_id')
        .eq('id', userData.user.id)
        .single();

      // Create backup job record
      const { data: job, error } = await supabase
        .from('backup_jobs')
        .insert({
          created_by: userData.user.id,
          tenant_id: profile?.tenant_id,
          backup_type: 'manual' as const,
          status: 'in_progress' as const,
          modules_included: params.modules || BACKUP_MODULES.map(m => m.key),
          include_audit_logs: params.includeAuditLogs || false,
          started_at: new Date().toISOString(),
        })
        .select()
        .single();

      if (error) throw error;

      // Trigger edge function to process backup
      const { error: fnError } = await supabase.functions.invoke('backup-export', {
        body: { backupJobId: job.id },
      });

      if (fnError) {
        // Update job status to failed
        await supabase
          .from('backup_jobs')
          .update({ status: 'failed' as const, error_message: fnError.message })
          .eq('id', job.id);
        throw fnError;
      }

      return job;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['backup-jobs'] });
      toast({ title: 'Backup Started', description: 'Your backup is being created...' });
    },
    onError: (error: Error) => {
      toast({ 
        title: 'Backup Failed', 
        description: error.message, 
        variant: 'destructive' 
      });
    },
  });

  // Update backup schedule
  const updateSchedule = useMutation({
    mutationFn: async (params: Partial<BackupSchedule>) => {
      const { data: userData } = await supabase.auth.getUser();
      if (!userData.user) throw new Error('Not authenticated');

      const { data: profile } = await supabase
        .from('profiles')
        .select('tenant_id')
        .eq('id', userData.user.id)
        .single();

      if (backupSchedule?.id) {
        const { data, error } = await supabase
          .from('backup_schedules')
          .update(params)
          .eq('id', backupSchedule.id)
          .select()
          .single();

        if (error) throw error;
        return data;
      } else {
        // For insert, we need to provide schedule_type
        const insertData = {
          schedule_type: params.schedule_type || 'weekly',
          is_enabled: params.is_enabled ?? true,
          include_audit_logs: params.include_audit_logs ?? false,
          retention_days: params.retention_days ?? 30,
          created_by: userData.user.id,
          tenant_id: profile?.tenant_id,
        };
        
        const { data, error } = await supabase
          .from('backup_schedules')
          .insert(insertData)
          .select()
          .single();

        if (error) throw error;
        return data;
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['backup-schedule'] });
      toast({ title: 'Schedule Updated' });
    },
    onError: (error: Error) => {
      toast({ 
        title: 'Failed to update schedule', 
        description: error.message, 
        variant: 'destructive' 
      });
    },
  });

  // Clear data
  const clearData = useMutation({
    mutationFn: async (params: {
      scope: 'transactional' | 'full_reset';
      modules: string[];
      confirmationPhrase: string;
      createBackupFirst?: boolean;
    }) => {
      const { data: userData } = await supabase.auth.getUser();
      if (!userData.user) throw new Error('Not authenticated');

      // Validate confirmation phrase
      if (params.confirmationPhrase !== 'DELETE ALL DATA') {
        throw new Error('Invalid confirmation phrase');
      }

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
            modules_included: params.modules,
            include_audit_logs: true,
            started_at: new Date().toISOString(),
          })
          .select()
          .single();

        if (backupError) throw backupError;
        backupId = backupJob.id;

        // Wait for backup to complete (simplified - in production would poll)
        await supabase.functions.invoke('backup-export', {
          body: { backupJobId: backupId },
        });
      }

      // Call edge function to clear data
      const { data, error } = await supabase.functions.invoke('data-clear', {
        body: {
          scope: params.scope,
          modules: params.modules,
          backupId,
        },
      });

      if (error) throw error;

      // Log the clear operation
      await supabase
        .from('data_clear_logs')
        .insert({
          cleared_by: userData.user.id,
          tenant_id: profile?.tenant_id,
          clear_scope: params.scope,
          modules_cleared: params.modules,
          records_deleted: data?.recordsDeleted || {},
          backup_id: backupId,
          confirmation_phrase: params.confirmationPhrase,
        });

      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['data-clear-logs'] });
      queryClient.invalidateQueries({ queryKey: ['data-counts'] });
      toast({ title: 'Data Cleared', description: 'Selected data has been permanently deleted.' });
    },
    onError: (error: Error) => {
      toast({ 
        title: 'Clear Failed', 
        description: error.message, 
        variant: 'destructive' 
      });
    },
  });

  // Restore from backup
  const restoreBackup = useMutation({
    mutationFn: async (params: {
      backupId: string;
      mode: 'full' | 'partial';
      modules?: string[];
    }) => {
      const { data: userData } = await supabase.auth.getUser();
      if (!userData.user) throw new Error('Not authenticated');

      const { data: profile } = await supabase
        .from('profiles')
        .select('tenant_id')
        .eq('id', userData.user.id)
        .single();

      // Create restore log
      const { data: restoreLog, error: logError } = await supabase
        .from('restore_logs')
        .insert({
          restored_by: userData.user.id,
          tenant_id: profile?.tenant_id,
          backup_id: params.backupId,
          restore_mode: params.mode,
          modules_restored: params.modules || null,
          status: 'in_progress',
          started_at: new Date().toISOString(),
        })
        .select()
        .single();

      if (logError) throw logError;

      // Call edge function to restore
      const { data, error } = await supabase.functions.invoke('data-restore', {
        body: {
          backupId: params.backupId,
          restoreLogId: restoreLog.id,
          mode: params.mode,
          modules: params.modules,
        },
      });

      if (error) {
        await supabase
          .from('restore_logs')
          .update({ status: 'failed', error_message: error.message })
          .eq('id', restoreLog.id);
        throw error;
      }

      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['restore-logs'] });
      queryClient.invalidateQueries();
      toast({ title: 'Restore Complete', description: 'Data has been restored from backup.' });
    },
    onError: (error: Error) => {
      toast({ 
        title: 'Restore Failed', 
        description: error.message, 
        variant: 'destructive' 
      });
    },
  });

  // Delete backup
  const deleteBackup = useMutation({
    mutationFn: async (backupId: string) => {
      const { error } = await supabase
        .from('backup_jobs')
        .delete()
        .eq('id', backupId);

      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['backup-jobs'] });
      toast({ title: 'Backup Deleted' });
    },
    onError: (error: Error) => {
      toast({ 
        title: 'Failed to delete backup', 
        description: error.message, 
        variant: 'destructive' 
      });
    },
  });

  return {
    backupJobs: backupJobs || [],
    backupSchedule,
    clearLogs: clearLogs || [],
    restoreLogs: restoreLogs || [],
    dataCounts: dataCounts || {},
    isLoading: isLoadingJobs || isLoadingSchedule || isLoadingClearLogs || isLoadingRestoreLogs,
    BACKUP_MODULES,
    createBackup,
    updateSchedule,
    clearData,
    restoreBackup,
    deleteBackup,
  };
};
