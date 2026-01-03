import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { toast } from '@/hooks/use-toast';

export type CallType = 'cold_call' | 'follow_up' | 'reference';
export type CallOutcome = 'not_reachable' | 'busy' | 'call_back' | 'interested' | 'not_interested' | 'already_client';
export type CallConversionStatus = 'pending' | 'converted_to_lead' | 'converted_to_deal' | 'no_conversion';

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
  notes: string | null;
  conversion_status: CallConversionStatus;
  converted_lead_id: string | null;
  converted_closure_id: string | null;
  converted_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface CreateCallLogData {
  business_name: string;
  contact_person?: string;
  mobile: string;
  city?: string;
  call_type: CallType;
  call_outcome: CallOutcome;
  call_duration_minutes?: number;
  notes?: string;
  call_date?: string;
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
    queryKey: ['daily_call_logs', dateFilter, salesExecFilter],
    queryFn: async () => {
      let query = supabase
        .from('daily_call_logs')
        .select('*')
        .order('created_at', { ascending: false });

      if (dateFilter) {
        query = query.eq('call_date', dateFilter);
      }

      if (salesExecFilter && role === 'admin') {
        query = query.eq('sales_executive_id', salesExecFilter);
      }

      const { data, error } = await query;
      if (error) throw error;
      return data as DailyCallLog[];
    },
    enabled: !!user,
  });

  const createCallLog = useMutation({
    mutationFn: async (data: CreateCallLogData) => {
      const { data: result, error } = await supabase
        .from('daily_call_logs')
        .insert({
          ...data,
          sales_executive_id: user?.id,
          call_date: data.call_date || new Date().toISOString().split('T')[0],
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
      const { data: result, error } = await supabase
        .from('daily_call_logs')
        .update(data)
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
      toast({ title: 'Error updating call log', description: error.message, variant: 'destructive' });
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

  // Calculate today's stats
  const today = new Date().toISOString().split('T')[0];
  const todaysCalls = callLogs?.filter(c => c.call_date === today) || [];
  
  const stats = {
    totalCallsToday: todaysCalls.length,
    interestedCalls: todaysCalls.filter(c => c.call_outcome === 'interested').length,
    leadsCreated: todaysCalls.filter(c => c.conversion_status === 'converted_to_lead').length,
    dealsCreated: todaysCalls.filter(c => c.conversion_status === 'converted_to_deal').length,
  };

  return {
    callLogs,
    isLoading,
    stats,
    createCallLog,
    updateCallLog,
    convertToLead,
    convertToDeal,
  };
};
