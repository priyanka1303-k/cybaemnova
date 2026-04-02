import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useTenant } from '@/contexts/TenantContext';
import { useAuth } from '@/contexts/AuthContext';
import { toast } from 'sonner';
import { startOfMonth, endOfMonth, startOfWeek, endOfWeek, addDays, subDays } from 'date-fns';

export interface Meeting {
  id: string;
  title: string;
  description: string | null;
  meeting_type: string;
  start_time: string;
  end_time: string | null;
  location: string | null;
  participants: unknown;
  entity_type: string | null;
  entity_id: string | null;
  created_by: string;
  tenant_id: string;
  created_at: string;
}

export function useMeetings(currentDate: Date, view: 'day' | 'week' | 'month') {
  const queryClient = useQueryClient();
  const { tenant } = useTenant();
  const currentTenantId = tenant?.id;
  const { user } = useAuth();

  const getRange = () => {
    if (view === 'day') return { start: currentDate, end: addDays(currentDate, 1) };
    if (view === 'week') {
      const s = startOfWeek(currentDate, { weekStartsOn: 1 });
      return { start: subDays(s, 1), end: addDays(endOfWeek(currentDate, { weekStartsOn: 1 }), 1) };
    }
    return { start: subDays(startOfMonth(currentDate), 7), end: addDays(endOfMonth(currentDate), 7) };
  };

  const { data: meetings = [], isLoading } = useQuery({
    queryKey: ['meetings', currentTenantId, currentDate.toISOString(), view],
    queryFn: async () => {
      if (!currentTenantId) return [];
      const { start, end } = getRange();
      const { data, error } = await (supabase as any)
        .from('meetings')
        .select('*')
        .eq('tenant_id', currentTenantId)
        .gte('start_time', start.toISOString())
        .lte('start_time', end.toISOString())
        .order('start_time', { ascending: true });
      if (error) throw error;
      return data as Meeting[];
    },
    enabled: !!currentTenantId,
  });

  const createMeeting = useMutation({
    mutationFn: async (input: Omit<Meeting, 'id' | 'created_by' | 'tenant_id' | 'created_at'>) => {
      if (!currentTenantId || !user?.id) throw new Error('Missing context');
      const { data, error } = await (supabase as any)
        .from('meetings')
        .insert({ ...input, tenant_id: currentTenantId, created_by: user.id })
        .select()
        .single();
      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['meetings'] });
      toast.success('Meeting scheduled');
    },
    onError: (e: any) => toast.error(e.message),
  });

  const updateMeeting = useMutation({
    mutationFn: async ({ id, ...updates }: Partial<Meeting> & { id: string }) => {
      const { error } = await (supabase as any).from('meetings').update(updates).eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['meetings'] });
      toast.success('Meeting updated');
    },
    onError: (e: any) => toast.error(e.message),
  });

  const deleteMeeting = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await (supabase as any).from('meetings').delete().eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['meetings'] });
      toast.success('Meeting deleted');
    },
    onError: (e: any) => toast.error(e.message),
  });

  return {
    meetings,
    isLoading,
    createMeeting: createMeeting.mutate,
    updateMeeting: updateMeeting.mutate,
    deleteMeeting: deleteMeeting.mutate,
  };
}
