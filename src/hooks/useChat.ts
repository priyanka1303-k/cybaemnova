import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';
import { useEffect } from 'react';

export interface ChatRoom {
  id: string;
  name: string | null;
  room_type: string;
  closure_id: string | null;
  lead_id: string | null;
  is_active: boolean;
  created_by: string;
  created_at: string;
  updated_at: string;
  participants?: ChatParticipant[];
}

export interface ChatParticipant {
  id: string;
  room_id: string;
  user_id: string;
  joined_at: string;
  last_read_at: string | null;
  is_admin: boolean;
  profile?: { full_name: string; email: string };
}

export interface ChatMessage {
  id: string;
  room_id: string;
  sender_id: string;
  message_type: string;
  content: string;
  file_url: string | null;
  file_name: string | null;
  is_ai_response: boolean;
  read_by: string[];
  created_at: string;
  sender?: { full_name: string };
}

export const useChatRooms = () => {
  const queryClient = useQueryClient();
  const { toast } = useToast();

  const { data: rooms = [], isLoading } = useQuery({
    queryKey: ['chat_rooms'],
    queryFn: async () => {
      const { data: userData } = await supabase.auth.getUser();
      if (!userData.user) return [];

      // Fetch rooms - RLS handles visibility (participants + admins)
      const { data, error } = await supabase
        .from('chat_rooms')
        .select(`
          *,
          participants:chat_participants(
            id,
            room_id,
            user_id,
            is_admin,
            joined_at,
            last_read_at
          )
        `)
        .eq('is_active', true)
        .order('updated_at', { ascending: false });
      
      if (error) throw error;
      
      // Process to add current user context
      return (data || []).map(room => ({
        ...room,
        current_user_id: userData.user!.id,
      })) as unknown as (ChatRoom & { current_user_id: string })[];
    },
  });

  // Real-time subscription for room updates
  useEffect(() => {
    const channel = supabase
      .channel('chat-rooms-updates')
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'chat_rooms',
        },
        () => {
          queryClient.invalidateQueries({ queryKey: ['chat_rooms'] });
        }
      )
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'chat_participants',
        },
        () => {
          queryClient.invalidateQueries({ queryKey: ['chat_rooms'] });
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [queryClient]);

  const createRoom = useMutation({
    mutationFn: async (roomData: {
      name?: string;
      room_type: string;
      participant_ids: string[];
      closure_id?: string;
      lead_id?: string;
    }) => {
      const { data: userData } = await supabase.auth.getUser();
      if (!userData.user) throw new Error('Not authenticated');

      // Get tenant_id for isolation
      const { data: profile } = await supabase
        .from('profiles')
        .select('tenant_id')
        .eq('id', userData.user.id)
        .single();

      // Create room with tenant isolation
      const { data: room, error: roomError } = await supabase
        .from('chat_rooms')
        .insert({
          name: roomData.name,
          room_type: roomData.room_type,
          closure_id: roomData.closure_id,
          lead_id: roomData.lead_id,
          created_by: userData.user.id,
          tenant_id: profile?.tenant_id,
        })
        .select()
        .single();

      if (roomError) throw roomError;

      // Add participants
      const participants = [
        { room_id: room.id, user_id: userData.user.id, is_admin: true },
        ...roomData.participant_ids.map(id => ({ room_id: room.id, user_id: id, is_admin: false })),
      ];

      const { error: participantsError } = await supabase
        .from('chat_participants')
        .insert(participants);

      if (participantsError) throw participantsError;

      return room;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['chat_rooms'] });
      toast({ title: 'Chat created' });
    },
    onError: (error: Error) => {
      toast({ title: 'Failed to create chat', description: error.message, variant: 'destructive' });
    },
  });

  const getOrCreateDirectRoom = async (otherUserId: string) => {
    const { data: userData } = await supabase.auth.getUser();
    if (!userData.user) throw new Error('Not authenticated');

    // Check for existing direct room with this user
    const { data: existingRooms } = await supabase
      .from('chat_rooms')
      .select(`
        *,
        participants:chat_participants(user_id)
      `)
      .eq('room_type', 'direct')
      .eq('is_active', true);

    const directRoom = existingRooms?.find(room => {
      const participantIds = room.participants?.map((p: any) => p.user_id) || [];
      return participantIds.length === 2 && 
             participantIds.includes(userData.user!.id) && 
             participantIds.includes(otherUserId);
    });

    if (directRoom) return directRoom;

    // Create new direct room
    const result = await createRoom.mutateAsync({
      room_type: 'direct',
      participant_ids: [otherUserId],
    });

    return result;
  };

  return { rooms, isLoading, createRoom, getOrCreateDirectRoom };
};

export const useChatMessages = (roomId: string | null) => {
  const queryClient = useQueryClient();
  const { toast } = useToast();

  const { data: messages = [], isLoading } = useQuery({
    queryKey: ['chat_messages', roomId],
    queryFn: async () => {
      if (!roomId) return [];
      const { data, error } = await supabase
        .from('chat_messages')
        .select('*')
        .eq('room_id', roomId)
        .order('created_at', { ascending: true });
      if (error) throw error;
      
      // Fetch sender profiles separately
      const senderIds = [...new Set(data.map(m => m.sender_id))];
      const { data: profiles } = await supabase
        .from('profiles')
        .select('id, full_name')
        .in('id', senderIds);
      
      const profileMap = new Map(profiles?.map(p => [p.id, p]) || []);
      
      return data.map(m => ({
        ...m,
        sender: profileMap.get(m.sender_id) || { full_name: 'Unknown' },
      })) as ChatMessage[];
    },
    enabled: !!roomId,
  });

  // Real-time subscription
  useEffect(() => {
    if (!roomId) return;

    const channel = supabase
      .channel(`chat-${roomId}`)
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'chat_messages',
          filter: `room_id=eq.${roomId}`,
        },
        async (payload) => {
          // Fetch the full message with sender info
          const { data } = await supabase
            .from('chat_messages')
            .select('*, sender:profiles!chat_messages_sender_id_fkey(full_name)')
            .eq('id', payload.new.id)
            .single();
          
          if (data) {
            queryClient.setQueryData(['chat_messages', roomId], (old: ChatMessage[] = []) => {
              if (old.some(m => m.id === data.id)) return old;
              return [...old, data];
            });
          }
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [roomId, queryClient]);

  const sendMessage = useMutation({
    mutationFn: async (messageData: {
      content: string;
      message_type?: string;
      file_url?: string;
      file_name?: string;
      is_internal?: boolean;
    }): Promise<{ id: string } | null> => {
      const { data: userData } = await supabase.auth.getUser();
      if (!userData.user) throw new Error('Not authenticated');
      if (!roomId) throw new Error('No room selected');

      const { data, error } = await supabase
        .from('chat_messages')
        .insert({
          room_id: roomId,
          sender_id: userData.user.id,
          content: messageData.content,
          message_type: messageData.message_type || 'text',
          file_url: messageData.file_url,
          file_name: messageData.file_name,
          is_internal: messageData.is_internal ?? true,
        })
        .select('id')
        .single();

      if (error) throw error;

      // Update room's updated_at
      await supabase
        .from('chat_rooms')
        .update({ updated_at: new Date().toISOString() })
        .eq('id', roomId);

      return data;
    },
    onMutate: async (messageData) => {
      // Cancel outgoing refetches
      await queryClient.cancelQueries({ queryKey: ['chat_messages', roomId] });
      
      // Get current user for optimistic update
      const { data: userData } = await supabase.auth.getUser();
      if (!userData.user || !roomId) return;

      // Create optimistic message
      const optimisticMessage: ChatMessage = {
        id: `temp-${Date.now()}`,
        room_id: roomId,
        sender_id: userData.user.id,
        message_type: messageData.message_type || 'text',
        content: messageData.content,
        file_url: messageData.file_url || null,
        file_name: messageData.file_name || null,
        is_ai_response: false,
        read_by: [],
        created_at: new Date().toISOString(),
        sender: { full_name: 'You' },
      };

      // Snapshot previous state
      const previousMessages = queryClient.getQueryData<ChatMessage[]>(['chat_messages', roomId]);

      // Optimistically add message
      queryClient.setQueryData<ChatMessage[]>(['chat_messages', roomId], (old = []) => [...old, optimisticMessage]);

      return { previousMessages };
    },
    onError: (error: Error, _variables, context) => {
      // Rollback on error
      if (context?.previousMessages) {
        queryClient.setQueryData(['chat_messages', roomId], context.previousMessages);
      }
      toast({ title: 'Failed to send message', description: error.message, variant: 'destructive' });
    },
    onSuccess: () => {
      // Refetch to get the real message with correct ID
      queryClient.invalidateQueries({ queryKey: ['chat_messages', roomId] });
    },
  });

  const markAsRead = async () => {
    const { data: userData } = await supabase.auth.getUser();
    if (!userData.user || !roomId) return;

    await supabase
      .from('chat_participants')
      .update({ last_read_at: new Date().toISOString() })
      .eq('room_id', roomId)
      .eq('user_id', userData.user.id);
  };

  return { messages, isLoading, sendMessage, markAsRead };
};
