import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';

export interface LeaveType {
  id: string; tenant_id: string; name: string; code: string | null;
  is_paid: boolean; max_days_per_year: number | null; color: string | null;
  zoho_leave_type_id: string | null; is_active: boolean;
}
export interface LeaveRequest {
  id: string; tenant_id: string; employee_id: string; leave_type_id: string;
  from_date: string; to_date: string; total_days: number; reason: string | null;
  status: string; approver_id: string | null; approver_comment: string | null;
  zoho_leave_id: string | null; sync_status: string | null; sync_error: string | null;
  created_at: string;
}
export interface Holiday {
  id: string; tenant_id: string; name: string; holiday_date: string;
  holiday_type: string; region: string | null; location: string | null;
  is_optional: boolean; zoho_holiday_id: string | null;
}
export interface Shift {
  id: string; tenant_id: string; name: string; code: string | null;
  start_time: string; end_time: string; break_minutes: number;
  weekly_off: string[] | null; grace_minutes: number; is_night_shift: boolean;
  zoho_shift_id: string | null; is_active: boolean;
}

const sb: any = supabase;

export const useLeaveTypes = () => useQuery({
  queryKey: ['hr_leave_types'],
  queryFn: async () => {
    const { data, error } = await sb.from('hr_leave_types').select('*').order('name');
    if (error) throw error;
    return (data || []) as LeaveType[];
  },
});

export const useLeaveRequests = () => {
  const qc = useQueryClient();
  const { toast } = useToast();

  const query = useQuery({
    queryKey: ['hr_leave_requests'],
    queryFn: async () => {
      const { data, error } = await sb.from('hr_leave_requests').select('*')
        .order('created_at', { ascending: false }).limit(500);
      if (error) throw error;
      return (data || []) as LeaveRequest[];
    },
  });

  const create = useMutation({
    mutationFn: async (input: Partial<LeaveRequest>) => {
      const { data: userData } = await supabase.auth.getUser();
      const { data: profile } = await supabase.from('profiles').select('tenant_id').eq('id', userData.user?.id || '').single();
      if (!profile?.tenant_id) throw new Error('Tenant not found');
      const { error } = await sb.from('hr_leave_requests').insert({
        ...input, tenant_id: profile.tenant_id, created_by: userData.user?.id,
        status: input.status || 'pending', sync_status: 'pending',
      });
      if (error) throw error;
    },
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['hr_leave_requests'] }); toast({ title: 'Leave request submitted' }); },
    onError: (e: Error) => toast({ title: 'Failed', description: e.message, variant: 'destructive' }),
  });

  const updateStatus = useMutation({
    mutationFn: async (args: { id: string; status: string; comment?: string }) => {
      const { data: userData } = await supabase.auth.getUser();
      const { error } = await sb.from('hr_leave_requests').update({
        status: args.status, approver_id: userData.user?.id,
        approver_comment: args.comment || null, approved_at: new Date().toISOString(),
      }).eq('id', args.id);
      if (error) throw error;
    },
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['hr_leave_requests'] }); toast({ title: 'Updated' }); },
  });

  return { ...query, create, updateStatus };
};

export const useHolidays = () => {
  const qc = useQueryClient();
  const query = useQuery({
    queryKey: ['hr_holidays'],
    queryFn: async () => {
      const { data, error } = await sb.from('hr_holidays').select('*')
        .order('holiday_date', { ascending: true });
      if (error) throw error;
      return (data || []) as Holiday[];
    },
  });
  return { ...query, refetch: () => qc.invalidateQueries({ queryKey: ['hr_holidays'] }) };
};

export const useShifts = () => useQuery({
  queryKey: ['hr_shifts'],
  queryFn: async () => {
    const { data, error } = await sb.from('hr_shifts').select('*').order('name');
    if (error) throw error;
    return (data || []) as Shift[];
  },
});
