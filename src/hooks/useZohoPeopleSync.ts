import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';

export type ZohoDataCenter = 'com' | 'in' | 'eu' | 'com.au';

export interface ZohoPeopleConnection {
  id: string;
  tenant_id: string;
  client_id: string | null;
  client_secret: string | null;
  data_center: ZohoDataCenter;
  access_token: string | null;
  refresh_token: string | null;
  token_expires_at: string | null;
  is_enabled: boolean;
  auto_sync_employees: boolean;
  auto_sync_attendance: boolean;
  sync_interval_minutes: number;
  connection_status: string;
  last_employee_sync_at: string | null;
  last_attendance_sync_at: string | null;
  last_error: string | null;
  created_at: string;
  updated_at: string;
}

export interface ZohoSyncLog {
  id: string;
  tenant_id: string;
  connection_id: string;
  entity_type: string;
  direction: string;
  status: string;
  records_processed: number;
  records_created: number;
  records_updated: number;
  error_message: string | null;
  started_at: string;
  completed_at: string | null;
}

export const useZohoPeopleSync = () => {
  const qc = useQueryClient();
  const { toast } = useToast();

  const connectionQ = useQuery({
    queryKey: ['zoho_people_connection'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('zoho_people_connections' as any)
        .select('*')
        .maybeSingle();
      if (error && error.code !== 'PGRST116') throw error;
      return (data as unknown) as ZohoPeopleConnection | null;
    },
  });

  const logsQ = useQuery({
    queryKey: ['zoho_people_sync_logs'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('zoho_people_sync_logs' as any)
        .select('*')
        .order('started_at', { ascending: false })
        .limit(20);
      if (error) throw error;
      return ((data || []) as unknown) as ZohoSyncLog[];
    },
  });

  const saveCredentials = useMutation({
    mutationFn: async (payload: { client_id: string; client_secret: string; data_center: ZohoDataCenter }) => {
      const { data: userData } = await supabase.auth.getUser();
      if (!userData.user) throw new Error('Not authenticated');
      const { data: profile } = await supabase.from('profiles').select('tenant_id').eq('id', userData.user.id).single();
      if (!profile?.tenant_id) throw new Error('Tenant not found');

      const existing = connectionQ.data;
      if (existing) {
        const { error } = await supabase.from('zoho_people_connections' as any).update({
          client_id: payload.client_id,
          client_secret: payload.client_secret,
          data_center: payload.data_center,
        } as any).eq('id', existing.id);
        if (error) throw error;
        return existing.id;
      } else {
        const { data, error } = await supabase.from('zoho_people_connections' as any).insert({
          tenant_id: profile.tenant_id,
          client_id: payload.client_id,
          client_secret: payload.client_secret,
          data_center: payload.data_center,
          created_by: userData.user.id,
        } as any).select('id').single();
        if (error) throw error;
        return (data as any).id as string;
      }
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['zoho_people_connection'] });
      toast({ title: 'Credentials saved' });
    },
    onError: (e: Error) => toast({ title: 'Save failed', description: e.message, variant: 'destructive' }),
  });

  const startOAuth = (connectionId: string, dataCenter: ZohoDataCenter, clientId: string) => {
    const supabaseUrl = (import.meta as any).env.VITE_SUPABASE_URL;
    const redirectUri = `${supabaseUrl}/functions/v1/zoho-people-oauth-callback`;
    const accountsBase = {
      com: 'https://accounts.zoho.com', in: 'https://accounts.zoho.in',
      eu: 'https://accounts.zoho.eu', 'com.au': 'https://accounts.zoho.com.au',
    }[dataCenter];
    const state = btoa(JSON.stringify({ connectionId, dataCenter }));
    const scope = 'ZohoPeople.employee.ALL,ZohoPeople.attendance.ALL,ZohoPeople.leave.READ';
    const url = `${accountsBase}/oauth/v2/auth?scope=${encodeURIComponent(scope)}&client_id=${encodeURIComponent(clientId)}&response_type=code&access_type=offline&prompt=consent&redirect_uri=${encodeURIComponent(redirectUri)}&state=${encodeURIComponent(state)}`;
    const w = window.open(url, 'zoho_oauth', 'width=600,height=700');
    const handler = (ev: MessageEvent) => {
      if (ev.data?.type === 'zoho_oauth') {
        qc.invalidateQueries({ queryKey: ['zoho_people_connection'] });
        toast({ title: ev.data.ok ? '✓ Zoho connected' : 'Zoho connection failed', variant: ev.data.ok ? 'default' : 'destructive' });
        window.removeEventListener('message', handler);
      }
    };
    window.addEventListener('message', handler);
    return w;
  };

  const testConnection = useMutation({
    mutationFn: async (connectionId: string) => {
      const { data, error } = await supabase.functions.invoke('zoho-people-test', { body: { connectionId } });
      if (error) throw new Error(error.message);
      if (!(data as any)?.success) throw new Error((data as any)?.message || 'Test failed');
      return data;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['zoho_people_connection'] });
      toast({ title: '✓ Connection healthy' });
    },
    onError: (e: Error) => toast({ title: 'Test failed', description: e.message, variant: 'destructive' }),
  });

  const runSync = useMutation({
    mutationFn: async (payload: { connectionId: string; mode: 'employees' | 'attendance' | 'leave_types' | 'leave' | 'shifts' | 'holidays' | 'all'; direction: 'pull' | 'push' | 'both'; sinceDays?: number }) => {
      const { data, error } = await supabase.functions.invoke('zoho-people-sync', { body: payload });
      if (error) throw new Error(error.message);
      if (!(data as any)?.success) throw new Error((data as any)?.error || 'Sync failed');
      return data;
    },
    onSuccess: (data: any) => {
      qc.invalidateQueries({ queryKey: ['zoho_people_connection'] });
      qc.invalidateQueries({ queryKey: ['zoho_people_sync_logs'] });
      const r = data.results || {};
      const parts: string[] = [];
      if (r.employees_pull) parts.push(`Pulled ${r.employees_pull.created + r.employees_pull.updated} employees`);
      if (r.employees_push) parts.push(`Pushed ${r.employees_push.created} employees`);
      if (r.attendance_pull) parts.push(`Synced ${r.attendance_pull.created + r.attendance_pull.updated} attendance records`);
      toast({ title: 'Sync complete', description: parts.join(' • ') || 'Done' });
    },
    onError: (e: Error) => toast({ title: 'Sync failed', description: e.message, variant: 'destructive' }),
  });

  const updateSettings = useMutation({
    mutationFn: async (patch: Partial<Pick<ZohoPeopleConnection, 'auto_sync_employees' | 'auto_sync_attendance' | 'sync_interval_minutes' | 'is_enabled'>>) => {
      const id = connectionQ.data?.id;
      if (!id) throw new Error('No connection');
      const { error } = await supabase.from('zoho_people_connections' as any).update(patch as any).eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ['zoho_people_connection'] }),
  });

  const disconnect = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from('zoho_people_connections' as any).update({
        access_token: null, refresh_token: null, token_expires_at: null,
        is_enabled: false, connection_status: 'disconnected',
      } as any).eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['zoho_people_connection'] });
      toast({ title: 'Disconnected from Zoho People' });
    },
  });

  return {
    connection: connectionQ.data ?? null,
    isLoading: connectionQ.isLoading,
    logs: logsQ.data ?? [],
    saveCredentials,
    startOAuth,
    testConnection,
    runSync,
    updateSettings,
    disconnect,
  };
};
