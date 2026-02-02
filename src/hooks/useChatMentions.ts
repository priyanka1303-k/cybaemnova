import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useEffect } from 'react';

export interface ChatMention {
  id: string;
  message_id: string;
  room_id: string;
  mentioned_user_id: string;
  mentioned_by: string;
  is_read: boolean;
  created_at: string;
}

export const useChatMentions = () => {
  const queryClient = useQueryClient();

  const { data: mentions = [], isLoading } = useQuery({
    queryKey: ['chat_mentions'],
    queryFn: async () => {
      const { data: userData } = await supabase.auth.getUser();
      if (!userData.user) return [];

      const { data, error } = await supabase
        .from('chat_mentions')
        .select('*')
        .eq('mentioned_user_id', userData.user.id)
        .order('created_at', { ascending: false })
        .limit(50);

      if (error) throw error;
      return data as ChatMention[];
    },
  });

  const unreadCount = mentions.filter((m) => !m.is_read).length;

  const markAsRead = useMutation({
    mutationFn: async (mentionId: string) => {
      const { error } = await supabase
        .from('chat_mentions')
        .update({ is_read: true })
        .eq('id', mentionId);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['chat_mentions'] });
    },
  });

  const markAllAsRead = useMutation({
    mutationFn: async () => {
      const { data: userData } = await supabase.auth.getUser();
      if (!userData.user) return;

      const { error } = await supabase
        .from('chat_mentions')
        .update({ is_read: true })
        .eq('mentioned_user_id', userData.user.id)
        .eq('is_read', false);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['chat_mentions'] });
    },
  });

  // Real-time subscription for new mentions
  useEffect(() => {
    const setupSubscription = async () => {
      const { data: userData } = await supabase.auth.getUser();
      if (!userData.user) return;

      const channel = supabase
        .channel('chat-mentions-realtime')
        .on(
          'postgres_changes',
          {
            event: 'INSERT',
            schema: 'public',
            table: 'chat_mentions',
            filter: `mentioned_user_id=eq.${userData.user.id}`,
          },
          () => {
            queryClient.invalidateQueries({ queryKey: ['chat_mentions'] });
          }
        )
        .subscribe();

      return () => {
        supabase.removeChannel(channel);
      };
    };

    setupSubscription();
  }, [queryClient]);

  return { mentions, unreadCount, isLoading, markAsRead, markAllAsRead };
};

// Hook for mention autocomplete
export const useMentionSuggestions = (roomId: string | null, query: string) => {
  return useQuery({
    queryKey: ['mention_suggestions', roomId, query],
    queryFn: async () => {
      if (!roomId || !query || query.length < 1) return [];

      // Get room participants
      const { data: participants } = await supabase
        .from('chat_participants')
        .select('user_id')
        .eq('room_id', roomId);

      if (!participants?.length) return [];

      const userIds = participants.map((p) => p.user_id);

      // Get user profiles matching query
      const { data: profiles } = await supabase
        .from('profiles')
        .select('id, full_name, email')
        .in('id', userIds)
        .ilike('full_name', `%${query}%`)
        .limit(5);

      return profiles || [];
    },
    enabled: !!roomId && !!query && query.length >= 1,
  });
};
