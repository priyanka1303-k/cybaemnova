-- =====================================================
-- CHAT ENHANCEMENTS: Files, Mentions, Notifications, Audit
-- =====================================================

-- 1. Chat file attachments table
CREATE TABLE IF NOT EXISTS public.chat_attachments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  message_id UUID REFERENCES public.chat_messages(id) ON DELETE CASCADE NOT NULL,
  room_id UUID REFERENCES public.chat_rooms(id) ON DELETE CASCADE NOT NULL,
  file_name TEXT NOT NULL,
  file_url TEXT NOT NULL,
  file_type TEXT,
  file_size INTEGER,
  uploaded_by UUID NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  tenant_id UUID
);

-- 2. Chat mentions table for @mentions
CREATE TABLE IF NOT EXISTS public.chat_mentions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  message_id UUID REFERENCES public.chat_messages(id) ON DELETE CASCADE NOT NULL,
  room_id UUID REFERENCES public.chat_rooms(id) ON DELETE CASCADE NOT NULL,
  mentioned_user_id UUID NOT NULL,
  mentioned_by UUID NOT NULL,
  is_read BOOLEAN DEFAULT false,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  tenant_id UUID
);

-- 3. Chat audit log for compliance
CREATE TABLE IF NOT EXISTS public.chat_audit_log (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  room_id UUID REFERENCES public.chat_rooms(id) ON DELETE SET NULL,
  message_id UUID,
  action_type TEXT NOT NULL,
  actor_id UUID NOT NULL,
  details JSONB DEFAULT '{}'::jsonb,
  ip_address TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  tenant_id UUID
);

-- 4. Chat notification preferences table (standalone)
CREATE TABLE IF NOT EXISTS public.chat_notification_prefs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL UNIQUE,
  new_message BOOLEAN DEFAULT true,
  mentions BOOLEAN DEFAULT true,
  actions_created BOOLEAN DEFAULT true,
  client_replies BOOLEAN DEFAULT true,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  tenant_id UUID
);

-- 5. Enable RLS on new tables
ALTER TABLE public.chat_attachments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.chat_mentions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.chat_audit_log ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.chat_notification_prefs ENABLE ROW LEVEL SECURITY;

-- 6. RLS policies for chat_attachments
CREATE POLICY "Users can view attachments in their rooms" ON public.chat_attachments
FOR SELECT USING (
  EXISTS (
    SELECT 1 FROM public.chat_participants 
    WHERE room_id = chat_attachments.room_id AND user_id = auth.uid()
  )
);

CREATE POLICY "Users can upload attachments to their rooms" ON public.chat_attachments
FOR INSERT WITH CHECK (
  EXISTS (
    SELECT 1 FROM public.chat_participants 
    WHERE room_id = chat_attachments.room_id AND user_id = auth.uid()
  ) AND uploaded_by = auth.uid()
);

-- 7. RLS policies for chat_mentions
CREATE POLICY "Users can view their mentions" ON public.chat_mentions
FOR SELECT USING (
  mentioned_user_id = auth.uid() OR mentioned_by = auth.uid()
);

CREATE POLICY "Users can create mentions" ON public.chat_mentions
FOR INSERT WITH CHECK (
  mentioned_by = auth.uid()
);

CREATE POLICY "Users can mark their mentions as read" ON public.chat_mentions
FOR UPDATE USING (mentioned_user_id = auth.uid());

-- 8. RLS policies for chat_audit_log (admins only for viewing)
CREATE POLICY "Admins can view chat audit log" ON public.chat_audit_log
FOR SELECT USING (
  EXISTS (
    SELECT 1 FROM public.user_roles 
    WHERE user_id = auth.uid() AND role IN ('admin', 'super_admin')
  )
);

CREATE POLICY "System can insert audit logs" ON public.chat_audit_log
FOR INSERT WITH CHECK (actor_id = auth.uid());

-- 9. RLS for chat notification prefs
CREATE POLICY "Users can view own prefs" ON public.chat_notification_prefs
FOR SELECT USING (user_id = auth.uid());

CREATE POLICY "Users can insert own prefs" ON public.chat_notification_prefs
FOR INSERT WITH CHECK (user_id = auth.uid());

CREATE POLICY "Users can update own prefs" ON public.chat_notification_prefs
FOR UPDATE USING (user_id = auth.uid());

-- 10. Function to log chat actions
CREATE OR REPLACE FUNCTION public.log_chat_action(
  p_room_id UUID,
  p_message_id UUID,
  p_action_type TEXT,
  p_details JSONB DEFAULT '{}'::jsonb
)
RETURNS UUID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_log_id UUID;
  v_tenant_id UUID;
BEGIN
  SELECT tenant_id INTO v_tenant_id FROM public.chat_rooms WHERE id = p_room_id;
  
  INSERT INTO public.chat_audit_log (room_id, message_id, action_type, actor_id, details, tenant_id)
  VALUES (p_room_id, p_message_id, p_action_type, auth.uid(), p_details, v_tenant_id)
  RETURNING id INTO v_log_id;
  
  RETURN v_log_id;
END;
$$;

-- 11. Trigger to auto-log messages
CREATE OR REPLACE FUNCTION public.auto_log_chat_message()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  INSERT INTO public.chat_audit_log (room_id, message_id, action_type, actor_id, details, tenant_id)
  VALUES (
    NEW.room_id, 
    NEW.id, 
    CASE 
      WHEN NEW.message_type = 'file' THEN 'file_shared'
      WHEN NEW.is_ai_response THEN 'ai_used'
      ELSE 'message_sent'
    END,
    NEW.sender_id,
    jsonb_build_object(
      'message_type', NEW.message_type,
      'is_internal', COALESCE(NEW.is_internal, true),
      'has_file', NEW.file_url IS NOT NULL
    ),
    (SELECT tenant_id FROM public.chat_rooms WHERE id = NEW.room_id)
  );
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trigger_log_chat_message ON public.chat_messages;
CREATE TRIGGER trigger_log_chat_message
AFTER INSERT ON public.chat_messages
FOR EACH ROW
EXECUTE FUNCTION public.auto_log_chat_message();

-- 12. Function to extract and create mentions from message
CREATE OR REPLACE FUNCTION public.process_chat_mentions()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_mention TEXT;
  v_user_id UUID;
  v_tenant_id UUID;
BEGIN
  SELECT tenant_id INTO v_tenant_id FROM public.chat_rooms WHERE id = NEW.room_id;
  
  -- Extract @mentions from content
  FOR v_mention IN 
    SELECT (regexp_matches(NEW.content, '@([a-zA-Z0-9_. ]+)', 'g'))[1]
  LOOP
    SELECT p.id INTO v_user_id
    FROM public.profiles p
    WHERE LOWER(p.full_name) LIKE LOWER(TRIM(v_mention)) || '%'
      AND p.tenant_id = v_tenant_id
    LIMIT 1;
    
    IF v_user_id IS NOT NULL AND v_user_id != NEW.sender_id THEN
      INSERT INTO public.chat_mentions (message_id, room_id, mentioned_user_id, mentioned_by, tenant_id)
      VALUES (NEW.id, NEW.room_id, v_user_id, NEW.sender_id, v_tenant_id)
      ON CONFLICT DO NOTHING;
      
      INSERT INTO public.notifications (user_id, type, title, message, data, tenant_id)
      VALUES (
        v_user_id,
        'chat_mention',
        'You were mentioned in a chat',
        SUBSTRING(NEW.content FROM 1 FOR 100),
        jsonb_build_object('room_id', NEW.room_id, 'message_id', NEW.id),
        v_tenant_id
      );
    END IF;
  END LOOP;
  
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trigger_process_mentions ON public.chat_messages;
CREATE TRIGGER trigger_process_mentions
AFTER INSERT ON public.chat_messages
FOR EACH ROW
EXECUTE FUNCTION public.process_chat_mentions();

-- 13. Indexes for performance
CREATE INDEX IF NOT EXISTS idx_chat_attachments_room ON public.chat_attachments(room_id);
CREATE INDEX IF NOT EXISTS idx_chat_attachments_message ON public.chat_attachments(message_id);
CREATE INDEX IF NOT EXISTS idx_chat_mentions_user ON public.chat_mentions(mentioned_user_id, is_read);
CREATE INDEX IF NOT EXISTS idx_chat_mentions_room ON public.chat_mentions(room_id);
CREATE INDEX IF NOT EXISTS idx_chat_audit_room ON public.chat_audit_log(room_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_chat_messages_created ON public.chat_messages(room_id, created_at DESC);

-- 14. Enable realtime for mentions
ALTER PUBLICATION supabase_realtime ADD TABLE public.chat_mentions;