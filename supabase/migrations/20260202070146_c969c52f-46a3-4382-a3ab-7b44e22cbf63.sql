-- ====================================================
-- ENHANCED CHAT SYSTEM: Entity-Based & Contextual Chat
-- ====================================================

-- Add new entity columns to chat_rooms for full CRM entity linking
ALTER TABLE public.chat_rooms 
ADD COLUMN IF NOT EXISTS client_id UUID REFERENCES public.clients(id) ON DELETE SET NULL,
ADD COLUMN IF NOT EXISTS prospect_id UUID REFERENCES public.ai_prospects(id) ON DELETE SET NULL,
ADD COLUMN IF NOT EXISTS delivery_id UUID REFERENCES public.delivery_sla(id) ON DELETE SET NULL,
ADD COLUMN IF NOT EXISTS ticket_id UUID REFERENCES public.support_tickets(id) ON DELETE SET NULL,
ADD COLUMN IF NOT EXISTS task_id UUID REFERENCES public.tasks(id) ON DELETE SET NULL;

-- Add is_internal flag to messages for internal vs external distinction
ALTER TABLE public.chat_messages
ADD COLUMN IF NOT EXISTS is_internal BOOLEAN DEFAULT true,
ADD COLUMN IF NOT EXISTS metadata JSONB DEFAULT '{}';

-- Create indexes for faster entity lookups
CREATE INDEX IF NOT EXISTS idx_chat_rooms_client_id ON public.chat_rooms(client_id);
CREATE INDEX IF NOT EXISTS idx_chat_rooms_prospect_id ON public.chat_rooms(prospect_id);
CREATE INDEX IF NOT EXISTS idx_chat_rooms_delivery_id ON public.chat_rooms(delivery_id);
CREATE INDEX IF NOT EXISTS idx_chat_rooms_ticket_id ON public.chat_rooms(ticket_id);
CREATE INDEX IF NOT EXISTS idx_chat_rooms_task_id ON public.chat_rooms(task_id);
CREATE INDEX IF NOT EXISTS idx_chat_messages_is_internal ON public.chat_messages(is_internal);

-- ====================================================
-- CHAT ACTION LOG: Track actions taken from chat
-- ====================================================
CREATE TABLE IF NOT EXISTS public.chat_actions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  room_id UUID NOT NULL REFERENCES public.chat_rooms(id) ON DELETE CASCADE,
  message_id UUID REFERENCES public.chat_messages(id) ON DELETE SET NULL,
  action_type TEXT NOT NULL, -- 'create_task', 'assign_user', 'change_status', 'add_note', 'trigger_ai', 'attach_file'
  action_data JSONB DEFAULT '{}',
  created_by UUID NOT NULL REFERENCES auth.users(id),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  tenant_id UUID REFERENCES public.tenants(id)
);

-- Enable RLS on chat_actions
ALTER TABLE public.chat_actions ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Chat actions visible to participants" ON public.chat_actions
FOR SELECT USING (
  EXISTS (
    SELECT 1 FROM public.chat_participants cp
    WHERE cp.room_id = chat_actions.room_id
    AND cp.user_id = auth.uid()
  )
);

CREATE POLICY "Users can create chat actions" ON public.chat_actions
FOR INSERT WITH CHECK (
  EXISTS (
    SELECT 1 FROM public.chat_participants cp
    WHERE cp.room_id = room_id
    AND cp.user_id = auth.uid()
  )
);

-- ====================================================
-- CHAT AI SUMMARIES: Store AI-generated chat summaries
-- ====================================================
CREATE TABLE IF NOT EXISTS public.chat_ai_summaries (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  room_id UUID NOT NULL REFERENCES public.chat_rooms(id) ON DELETE CASCADE,
  summary_type TEXT NOT NULL DEFAULT 'full', -- 'full', 'action_items', 'sentiment'
  content TEXT NOT NULL,
  action_items JSONB DEFAULT '[]',
  sentiment TEXT, -- 'positive', 'neutral', 'negative', 'risk'
  confidence_score NUMERIC(5,2),
  generated_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  generated_by UUID REFERENCES auth.users(id),
  message_count INTEGER DEFAULT 0,
  last_message_id UUID REFERENCES public.chat_messages(id),
  tenant_id UUID REFERENCES public.tenants(id),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- Enable RLS on chat_ai_summaries
ALTER TABLE public.chat_ai_summaries ENABLE ROW LEVEL SECURITY;

CREATE POLICY "AI summaries visible to participants" ON public.chat_ai_summaries
FOR SELECT USING (
  EXISTS (
    SELECT 1 FROM public.chat_participants cp
    WHERE cp.room_id = chat_ai_summaries.room_id
    AND cp.user_id = auth.uid()
  )
);

CREATE POLICY "Users can create AI summaries" ON public.chat_ai_summaries
FOR INSERT WITH CHECK (
  EXISTS (
    SELECT 1 FROM public.chat_participants cp
    WHERE cp.room_id = room_id
    AND cp.user_id = auth.uid()
  )
);

-- ====================================================
-- FUNCTION: Get or create entity chat room
-- ====================================================
CREATE OR REPLACE FUNCTION public.get_or_create_entity_chat(
  p_entity_type TEXT,
  p_entity_id UUID,
  p_entity_name TEXT,
  p_creator_id UUID,
  p_participant_ids UUID[] DEFAULT ARRAY[]::UUID[]
)
RETURNS UUID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_room_id UUID;
  v_tenant_id UUID;
  v_participant_id UUID;
BEGIN
  -- Get tenant ID from creator
  SELECT tenant_id INTO v_tenant_id FROM public.profiles WHERE id = p_creator_id;
  
  -- Check for existing room based on entity type
  CASE p_entity_type
    WHEN 'client' THEN
      SELECT id INTO v_room_id FROM public.chat_rooms WHERE client_id = p_entity_id AND is_active = true LIMIT 1;
    WHEN 'prospect' THEN
      SELECT id INTO v_room_id FROM public.chat_rooms WHERE prospect_id = p_entity_id AND is_active = true LIMIT 1;
    WHEN 'lead' THEN
      SELECT id INTO v_room_id FROM public.chat_rooms WHERE lead_id = p_entity_id AND is_active = true LIMIT 1;
    WHEN 'closure' THEN
      SELECT id INTO v_room_id FROM public.chat_rooms WHERE closure_id = p_entity_id AND is_active = true LIMIT 1;
    WHEN 'delivery' THEN
      SELECT id INTO v_room_id FROM public.chat_rooms WHERE delivery_id = p_entity_id AND is_active = true LIMIT 1;
    WHEN 'ticket' THEN
      SELECT id INTO v_room_id FROM public.chat_rooms WHERE ticket_id = p_entity_id AND is_active = true LIMIT 1;
    WHEN 'task' THEN
      SELECT id INTO v_room_id FROM public.chat_rooms WHERE task_id = p_entity_id AND is_active = true LIMIT 1;
    ELSE
      v_room_id := NULL;
  END CASE;
  
  -- Return existing room if found
  IF v_room_id IS NOT NULL THEN
    -- Add creator as participant if not already
    INSERT INTO public.chat_participants (room_id, user_id, is_admin, tenant_id)
    VALUES (v_room_id, p_creator_id, false, v_tenant_id)
    ON CONFLICT DO NOTHING;
    
    RETURN v_room_id;
  END IF;
  
  -- Create new room
  INSERT INTO public.chat_rooms (
    name, room_type, created_by, tenant_id,
    client_id, prospect_id, lead_id, closure_id, delivery_id, ticket_id, task_id
  ) VALUES (
    p_entity_name,
    p_entity_type,
    p_creator_id,
    v_tenant_id,
    CASE WHEN p_entity_type = 'client' THEN p_entity_id ELSE NULL END,
    CASE WHEN p_entity_type = 'prospect' THEN p_entity_id ELSE NULL END,
    CASE WHEN p_entity_type = 'lead' THEN p_entity_id ELSE NULL END,
    CASE WHEN p_entity_type = 'closure' THEN p_entity_id ELSE NULL END,
    CASE WHEN p_entity_type = 'delivery' THEN p_entity_id ELSE NULL END,
    CASE WHEN p_entity_type = 'ticket' THEN p_entity_id ELSE NULL END,
    CASE WHEN p_entity_type = 'task' THEN p_entity_id ELSE NULL END
  )
  RETURNING id INTO v_room_id;
  
  -- Add creator as admin participant
  INSERT INTO public.chat_participants (room_id, user_id, is_admin, tenant_id)
  VALUES (v_room_id, p_creator_id, true, v_tenant_id);
  
  -- Add additional participants
  FOREACH v_participant_id IN ARRAY p_participant_ids
  LOOP
    IF v_participant_id IS NOT NULL AND v_participant_id != p_creator_id THEN
      INSERT INTO public.chat_participants (room_id, user_id, is_admin, tenant_id)
      VALUES (v_room_id, v_participant_id, false, v_tenant_id)
      ON CONFLICT DO NOTHING;
    END IF;
  END LOOP;
  
  RETURN v_room_id;
END;
$$;

-- ====================================================
-- Enable realtime for new tables
-- ====================================================
ALTER PUBLICATION supabase_realtime ADD TABLE public.chat_actions;
ALTER PUBLICATION supabase_realtime ADD TABLE public.chat_ai_summaries;