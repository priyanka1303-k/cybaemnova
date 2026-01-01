import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';
import { useUserStatus } from './useUserStatus';

export interface CallLog {
  id: string;
  caller_id: string;
  receiver_id: string;
  room_id: string | null;
  closure_id: string | null;
  lead_id: string | null;
  status: string;
  start_time: string | null;
  end_time: string | null;
  duration_seconds: number | null;
  created_at: string;
  caller?: { full_name: string };
  receiver?: { full_name: string };
}

export const useCallLogs = () => {
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const { updateStatus } = useUserStatus();

  const { data: calls = [], isLoading } = useQuery({
    queryKey: ['call_logs'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('call_logs')
        .select('*')
        .order('created_at', { ascending: false })
        .limit(50);
      if (error) throw error;
      
      // Fetch profiles separately
      const userIds = [...new Set([...data.map(c => c.caller_id), ...data.map(c => c.receiver_id)])];
      const { data: profiles } = await supabase
        .from('profiles')
        .select('id, full_name')
        .in('id', userIds);
      
      const profileMap = new Map(profiles?.map(p => [p.id, p]) || []);
      
      return data.map(c => ({
        ...c,
        caller: profileMap.get(c.caller_id) || { full_name: 'Unknown' },
        receiver: profileMap.get(c.receiver_id) || { full_name: 'Unknown' },
      })) as CallLog[];
    },
  });

  const initiateCall = useMutation({
    mutationFn: async (callData: {
      receiver_id: string;
      room_id?: string;
      closure_id?: string;
      lead_id?: string;
    }) => {
      const { data: userData } = await supabase.auth.getUser();
      if (!userData.user) throw new Error('Not authenticated');

      const { data, error } = await supabase
        .from('call_logs')
        .insert({
          caller_id: userData.user.id,
          receiver_id: callData.receiver_id,
          room_id: callData.room_id,
          closure_id: callData.closure_id,
          lead_id: callData.lead_id,
          status: 'initiated',
        })
        .select()
        .single();

      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['call_logs'] });
      updateStatus.mutate('in_call');
      toast({ title: 'Call initiated' });
    },
    onError: (error: Error) => {
      toast({ title: 'Failed to initiate call', description: error.message, variant: 'destructive' });
    },
  });

  const updateCallStatus = useMutation({
    mutationFn: async ({ id, status, end_time }: { id: string; status: string; end_time?: string }) => {
      const updates: any = { status };
      
      if (status === 'answered') {
        updates.start_time = new Date().toISOString();
      }
      
      if (status === 'ended' || status === 'missed' || status === 'declined') {
        updates.end_time = end_time || new Date().toISOString();
        
        // Calculate duration if we have start time
        const { data: call } = await supabase
          .from('call_logs')
          .select('start_time')
          .eq('id', id)
          .single();
        
        if (call?.start_time && updates.end_time) {
          updates.duration_seconds = Math.floor(
            (new Date(updates.end_time).getTime() - new Date(call.start_time).getTime()) / 1000
          );
        }
      }

      const { data, error } = await supabase
        .from('call_logs')
        .update(updates)
        .eq('id', id)
        .select()
        .single();

      if (error) throw error;
      return data;
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ['call_logs'] });
      if (data.status === 'ended' || data.status === 'missed' || data.status === 'declined') {
        updateStatus.mutate('available');
      }
    },
  });

  const endCall = async (callId: string) => {
    await updateCallStatus.mutateAsync({ id: callId, status: 'ended' });
  };

  return { calls, isLoading, initiateCall, updateCallStatus, endCall };
};
