import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useEffect } from 'react';

export type UserStatusType = 'available' | 'busy' | 'in_call' | 'away' | 'offline';

export interface UserStatus {
  id: string;
  user_id: string;
  status: UserStatusType;
  last_seen_at: string;
}

export const useUserStatus = () => {
  const queryClient = useQueryClient();

  const { data: statuses = [], isLoading } = useQuery({
    queryKey: ['user_statuses'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('user_status')
        .select('*');
      if (error) throw error;
      return data as UserStatus[];
    },
  });

  // Real-time subscription for status changes
  useEffect(() => {
    const channel = supabase
      .channel('user-status-changes')
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'user_status',
        },
        () => {
          queryClient.invalidateQueries({ queryKey: ['user_statuses'] });
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [queryClient]);

  const updateStatus = useMutation({
    mutationFn: async (status: UserStatusType) => {
      const { data: userData } = await supabase.auth.getUser();
      if (!userData.user) throw new Error('Not authenticated');

      const { data: existing } = await supabase
        .from('user_status')
        .select('id')
        .eq('user_id', userData.user.id)
        .maybeSingle();

      if (existing) {
        const { error } = await supabase
          .from('user_status')
          .update({ status, last_seen_at: new Date().toISOString() })
          .eq('user_id', userData.user.id);
        if (error) throw error;
      } else {
        const { error } = await supabase
          .from('user_status')
          .insert({ user_id: userData.user.id, status });
        if (error) throw error;
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['user_statuses'] });
    },
  });

  const getStatusForUser = (userId: string): UserStatusType => {
    const userStatus = statuses.find(s => s.user_id === userId);
    return userStatus?.status || 'offline';
  };

  const getStatusColor = (status: UserStatusType) => {
    switch (status) {
      case 'available': return 'bg-green-500';
      case 'busy': return 'bg-red-500';
      case 'in_call': return 'bg-yellow-500';
      case 'away': return 'bg-orange-500';
      case 'offline': return 'bg-gray-400';
      default: return 'bg-gray-400';
    }
  };

  return { statuses, isLoading, updateStatus, getStatusForUser, getStatusColor };
};

// Hook to set user online when component mounts
export const useUserPresence = () => {
  const { updateStatus } = useUserStatus();

  useEffect(() => {
    // Set online when mounting
    updateStatus.mutate('available');

    // STEP 5: Proper offline handling on tab close
    // sendBeacon cannot include auth headers, so we use a direct upsert approach
    // The status will be updated via the mutation before unload
    const handleBeforeUnload = () => {
      // Try to set offline synchronously - may not complete but best effort
      // The actual offline status should be handled by server-side timeout
      try {
        updateStatus.mutate('offline');
      } catch {
        // Ignore errors during unload
      }
    };

    const handleVisibilityChange = () => {
      if (document.visibilityState === 'hidden') {
        updateStatus.mutate('away');
      } else {
        updateStatus.mutate('available');
      }
    };

    window.addEventListener('beforeunload', handleBeforeUnload);
    document.addEventListener('visibilitychange', handleVisibilityChange);

    return () => {
      window.removeEventListener('beforeunload', handleBeforeUnload);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      // Set offline on component unmount
      updateStatus.mutate('offline');
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
};
