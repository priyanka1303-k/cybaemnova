import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { toast } from '@/hooks/use-toast';

export type CallType = 'cold_call' | 'follow_up' | 'reference';
export type CallOutcome = 'not_reachable' | 'busy' | 'call_back' | 'interested' | 'not_interested' | 'already_client';
export type CallConversionStatus = 'pending' | 'converted_to_lead' | 'converted_to_deal' | 'no_conversion';
export type CallStatus = 'idle' | 'in_progress' | 'completed';

export interface DailyCallLog {
  id: string;
  call_number: number;
  call_date: string;
  sales_executive_id: string;
  business_name: string;
  contact_person: string | null;
  mobile: string;
  city: string | null;
  call_type: CallType;
  call_outcome: CallOutcome;
  call_duration_minutes: number | null;
  call_duration_seconds: number | null;
  call_start_time: string | null;
  call_end_time: string | null;
  call_status: CallStatus;
  notes: string | null;
  conversion_status: CallConversionStatus;
  converted_lead_id: string | null;
  converted_closure_id: string | null;
  converted_at: string | null;
  created_at: string;
  updated_at: string;
  prospect_id: string | null;
  lead_id: string | null;
  closure_id: string | null;
}

export interface CreateCallLogData {
  business_name: string;
  contact_person?: string;
  mobile: string;
  city?: string;
  call_type: CallType;
  call_outcome: CallOutcome;
  call_duration_minutes?: number;
  call_duration_seconds?: number;
  call_start_time?: string;
  call_end_time?: string;
  call_status?: CallStatus;
  notes?: string;
  call_date?: string;
  prospect_id?: string;
  lead_id?: string;
  closure_id?: string;
}

export const CALL_TYPE_LABELS: Record<CallType, string> = {
  cold_call: 'Cold Call',
  follow_up: 'Follow-up',
  reference: 'Reference',
};

export const CALL_OUTCOME_LABELS: Record<CallOutcome, string> = {
  not_reachable: 'Not Reachable',
  busy: 'Busy',
  call_back: 'Call Back',
  interested: 'Interested',
  not_interested: 'Not Interested',
  already_client: 'Already Client',
};

export const CALL_CONVERSION_STATUS_LABELS: Record<CallConversionStatus, string> = {
  pending: 'Pending',
  converted_to_lead: 'Converted to Lead',
  converted_to_deal: 'Converted to Deal',
  no_conversion: 'No Conversion',
};

export const useDailyCallLogs = (dateFilter?: string, salesExecFilter?: string) => {
  const { user, role } = useAuth();
  const queryClient = useQueryClient();

  const { data: callLogs, isLoading } = useQuery({
    queryKey: ['daily_call_logs', dateFilter, salesExecFilter, user?.id, role],
    queryFn: async () => {
      let query = supabase
        .from('daily_call_logs')
        .select('*')
        .order('created_at', { ascending: false });

      if (dateFilter) {
        query = query.eq('call_date', dateFilter);
      }

      // Non-admin users only see their own call logs (belt-and-suspenders on top of RLS)
      if (role !== 'admin') {
        query = query.eq('sales_executive_id', user?.id);
      } else if (salesExecFilter) {
        // Admin can filter by a specific sales executive
        query = query.eq('sales_executive_id', salesExecFilter);
      }

      const { data, error } = await query;
      if (error) throw error;

      // Normalize legacy "callback" values to valid enum "call_back"
      const normalized = (data ?? []).map((log: any) => ({
        ...log,
        call_outcome: log.call_outcome === 'callback' ? 'call_back' : log.call_outcome,
      }));
      return normalized as DailyCallLog[];
    },
    enabled: !!user,
  });

  const createCallLog = useMutation({
    mutationFn: async (data: CreateCallLogData) => {
      // Normalize any legacy "callback" to valid enum "call_back"
      const safeOutcome = data.call_outcome === ('callback' as any) ? 'call_back' : data.call_outcome;
      const { data: result, error } = await supabase
        .from('daily_call_logs')
        .insert({
          ...data,
          call_outcome: safeOutcome,
          sales_executive_id: user?.id,
          call_date: data.call_date || new Date().toISOString().split('T')[0],
          call_status: data.call_status || 'idle',
        })
        .select()
        .single();

      if (error) throw error;
      return result as DailyCallLog;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['daily_call_logs'] });
      toast({ title: 'Call logged successfully' });
    },
    onError: (error: Error) => {
      toast({ title: 'Error logging call', description: error.message, variant: 'destructive' });
    },
  });

  const updateCallLog = useMutation({
    mutationFn: async ({ id, ...data }: Partial<DailyCallLog> & { id: string }) => {
      // Check permission first
      const { data: permissionCheck, error: permError } = await supabase
        .rpc('check_call_log_edit_permission', {
          p_call_log_id: id,
          p_user_id: user?.id,
          p_is_admin: role === 'admin',
        });

      if (permError) throw permError;
      
      const permission = permissionCheck as { allowed: boolean; reason: string };
      if (!permission.allowed) {
        throw new Error(permission.reason);
      }

      // Normalize any legacy "callback" to valid enum "call_back"
      const sanitized = { ...data };
      if ((sanitized as any).call_outcome === 'callback') {
        (sanitized as any).call_outcome = 'call_back';
      }

      const { data: result, error } = await supabase
        .from('daily_call_logs')
        .update(sanitized)
        .eq('id', id)
        .select()
        .single();

      if (error) throw error;
      return result as DailyCallLog;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['daily_call_logs'] });
      toast({ title: 'Call log updated' });
    },
    onError: (error: Error) => {
      toast({ title: 'Cannot edit call log', description: error.message, variant: 'destructive' });
    },
  });

  // Start call timer
  const startCall = useMutation({
    mutationFn: async (id: string) => {
      const { data: result, error } = await supabase
        .from('daily_call_logs')
        .update({
          call_start_time: new Date().toISOString(),
          call_status: 'in_progress',
        })
        .eq('id', id)
        .select()
        .single();

      if (error) throw error;
      return result as DailyCallLog;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['daily_call_logs'] });
      toast({ title: 'Call started' });
    },
  });

  // Stop call timer
  const stopCall = useMutation({
    mutationFn: async (id: string) => {
      // Get the call log to calculate duration
      const { data: callLog, error: fetchError } = await supabase
        .from('daily_call_logs')
        .select('call_start_time')
        .eq('id', id)
        .single();

      if (fetchError) throw fetchError;

      const endTime = new Date();
      const startTime = callLog.call_start_time ? new Date(callLog.call_start_time) : endTime;
      const durationSeconds = Math.floor((endTime.getTime() - startTime.getTime()) / 1000);
      const durationMinutes = Math.ceil(durationSeconds / 60);

      const { data: result, error } = await supabase
        .from('daily_call_logs')
        .update({
          call_end_time: endTime.toISOString(),
          call_status: 'completed',
          call_duration_seconds: durationSeconds,
          call_duration_minutes: durationMinutes,
        })
        .eq('id', id)
        .select()
        .single();

      if (error) throw error;
      return result as DailyCallLog;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['daily_call_logs'] });
      toast({ title: 'Call ended' });
    },
  });

  const convertToLead = useMutation({
    mutationFn: async ({ callLogId, leadId }: { callLogId: string; leadId: string }) => {
      const { error } = await supabase
        .from('daily_call_logs')
        .update({
          conversion_status: 'converted_to_lead',
          converted_lead_id: leadId,
          converted_at: new Date().toISOString(),
        })
        .eq('id', callLogId);

      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['daily_call_logs'] });
      queryClient.invalidateQueries({ queryKey: ['leads'] });
      toast({ title: 'Call converted to lead' });
    },
    onError: (error: Error) => {
      toast({ title: 'Error converting to lead', description: error.message, variant: 'destructive' });
    },
  });

  const convertToDeal = useMutation({
    mutationFn: async ({ callLogId, closureId }: { callLogId: string; closureId: string }) => {
      const { error } = await supabase
        .from('daily_call_logs')
        .update({
          conversion_status: 'converted_to_deal',
          converted_closure_id: closureId,
          converted_at: new Date().toISOString(),
        })
        .eq('id', callLogId);

      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['daily_call_logs'] });
      queryClient.invalidateQueries({ queryKey: ['closures'] });
      toast({ title: 'Call converted to deal' });
    },
    onError: (error: Error) => {
      toast({ title: 'Error converting to deal', description: error.message, variant: 'destructive' });
    },
  });

  // Delete call log (admin only)
  const deleteCallLog = useMutation({
    mutationFn: async (id: string) => {
      if (role !== 'admin') throw new Error('Only admins can delete call logs');
      const { error } = await supabase
        .from('daily_call_logs')
        .delete()
        .eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['daily_call_logs'] });
      toast({ title: 'Call log deleted' });
    },
    onError: (error: Error) => {
      toast({ title: 'Error deleting call log', description: error.message, variant: 'destructive' });
    },
  });

  // Check edit permission
  const checkEditPermission = async (callLogId: string): Promise<{ allowed: boolean; reason: string }> => {
    const { data, error } = await supabase
      .rpc('check_call_log_edit_permission', {
        p_call_log_id: callLogId,
        p_user_id: user?.id,
        p_is_admin: role === 'admin',
      });

    if (error) return { allowed: false, reason: error.message };
    return data as { allowed: boolean; reason: string };
  };

  // Calculate today's stats
  const today = new Date().toISOString().split('T')[0];
  const todaysCalls = callLogs?.filter(c => c.call_date === today) || [];
  
  const stats = {
    totalCallsToday: todaysCalls.length,
    interestedCalls: todaysCalls.filter(c => c.call_outcome === 'interested').length,
    leadsCreated: todaysCalls.filter(c => c.conversion_status === 'converted_to_lead').length,
    dealsCreated: todaysCalls.filter(c => c.conversion_status === 'converted_to_deal').length,
    totalDurationMinutes: todaysCalls.reduce((acc, c) => acc + (c.call_duration_minutes || 0), 0),
  };

  return {
    callLogs,
    isLoading,
    stats,
    createCallLog,
    updateCallLog,
    startCall,
    stopCall,
    convertToLead,
    convertToDeal,
    deleteCallLog,
    checkEditPermission,
  };
};
