import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';

export type EntityType = 'client' | 'prospect' | 'lead' | 'closure' | 'delivery' | 'ticket' | 'task' | 'direct' | 'group';

export interface EntityChatInfo {
  entityType: EntityType;
  entityId: string;
  entityName: string;
  entityData?: Record<string, unknown>;
}

export const useEntityChat = () => {
  const queryClient = useQueryClient();
  const { toast } = useToast();

  // Get or create chat room for an entity
  const getOrCreateEntityChat = useMutation({
    mutationFn: async ({
      entityType,
      entityId,
      entityName,
      participantIds = [],
    }: {
      entityType: EntityType;
      entityId: string;
      entityName: string;
      participantIds?: string[];
    }) => {
      const { data: userData } = await supabase.auth.getUser();
      if (!userData.user) throw new Error('Not authenticated');

      const { data, error } = await supabase.rpc('get_or_create_entity_chat', {
        p_entity_type: entityType,
        p_entity_id: entityId,
        p_entity_name: entityName,
        p_creator_id: userData.user.id,
        p_participant_ids: participantIds,
      });

      if (error) throw error;
      return data as string;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['chat_rooms'] });
    },
    onError: (error: Error) => {
      toast({
        title: 'Failed to open chat',
        description: error.message,
        variant: 'destructive',
      });
    },
  });

  // Log a chat action
  const logChatAction = useMutation({
    mutationFn: async ({
      roomId,
      messageId,
      actionType,
      actionData = {},
    }: {
      roomId: string;
      messageId?: string;
      actionType: string;
      actionData?: Record<string, unknown>;
    }) => {
      const { data: userData } = await supabase.auth.getUser();
      if (!userData.user) throw new Error('Not authenticated');

      const insertData: {
        room_id: string;
        message_id: string | null;
        action_type: string;
        action_data: Record<string, unknown>;
        created_by: string;
      } = {
        room_id: roomId,
        message_id: messageId || null,
        action_type: actionType,
        action_data: actionData,
        created_by: userData.user.id,
      };

      // Use type assertion since chat_actions table was just created
      const { data, error } = await supabase
        .from('chat_actions' as any)
        .insert(insertData as any)
        .select()
        .single();

      if (error) throw error;
      return data;
    },
  });

  // Get entity info for a chat room
  const getEntityInfo = async (roomId: string): Promise<EntityChatInfo | null> => {
    const { data: room, error } = await supabase
      .from('chat_rooms')
      .select('*')
      .eq('id', roomId)
      .single();

    if (error || !room) return null;

    // Determine entity type and fetch related data
    if (room.client_id) {
      const { data: client } = await supabase
        .from('clients')
        .select('id, business_name')
        .eq('id', room.client_id)
        .single();
      return client ? { entityType: 'client', entityId: client.id, entityName: client.business_name } : null;
    }

    if (room.prospect_id) {
      const { data: prospect } = await supabase
        .from('ai_prospects')
        .select('id, company_name')
        .eq('id', room.prospect_id)
        .single();
      return prospect ? { entityType: 'prospect', entityId: prospect.id, entityName: prospect.company_name } : null;
    }

    if (room.lead_id) {
      const { data: lead } = await supabase
        .from('leads')
        .select('id, business_name')
        .eq('id', room.lead_id)
        .single();
      return lead ? { entityType: 'lead', entityId: lead.id, entityName: lead.business_name } : null;
    }

    if (room.closure_id) {
      const { data: closure } = await supabase
        .from('closures')
        .select('id, business_name, deal_number')
        .eq('id', room.closure_id)
        .single();
      return closure ? { entityType: 'closure', entityId: closure.id, entityName: `Deal #${closure.deal_number}: ${closure.business_name}` } : null;
    }

    if (room.delivery_id) {
      const { data: delivery } = await supabase
        .from('delivery_sla')
        .select('id, closures(business_name)')
        .eq('id', room.delivery_id)
        .single();
      const businessName = (delivery as any)?.closures?.business_name || 'Delivery';
      return delivery ? { entityType: 'delivery', entityId: delivery.id, entityName: `Delivery: ${businessName}` } : null;
    }

    if (room.ticket_id) {
      const { data: ticket } = await supabase
        .from('support_tickets')
        .select('id, ticket_number, subject')
        .eq('id', room.ticket_id)
        .single();
      return ticket ? { entityType: 'ticket', entityId: ticket.id, entityName: `${ticket.ticket_number}: ${ticket.subject}` } : null;
    }

    if (room.task_id) {
      const { data: task } = await supabase
        .from('tasks')
        .select('id, title')
        .eq('id', room.task_id)
        .single();
      return task ? { entityType: 'task', entityId: task.id, entityName: task.title } : null;
    }

    // Direct or group chat
    return {
      entityType: room.room_type as EntityType,
      entityId: roomId,
      entityName: room.name || 'Chat',
    };
  };

  return {
    getOrCreateEntityChat,
    logChatAction,
    getEntityInfo,
  };
};

export const useChatActions = (roomId: string | null) => {
  return useQuery({
    queryKey: ['chat_actions', roomId],
    queryFn: async () => {
      if (!roomId) return [];
      // Use type assertion since chat_actions table was just created
      const { data, error } = await supabase
        .from('chat_actions' as any)
        .select('*')
        .eq('room_id', roomId)
        .order('created_at', { ascending: false })
        .limit(50);
      if (error) throw error;
      return data || [];
    },
    enabled: !!roomId,
  });
};
