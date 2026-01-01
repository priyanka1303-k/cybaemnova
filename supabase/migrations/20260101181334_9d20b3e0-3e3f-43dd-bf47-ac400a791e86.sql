-- Chat rooms table (1:1 and group chats)
CREATE TABLE public.chat_rooms (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  name TEXT,
  room_type TEXT NOT NULL DEFAULT 'direct', -- direct, group, deal, client
  closure_id UUID REFERENCES public.closures(id),
  lead_id UUID REFERENCES public.leads(id),
  is_active BOOLEAN DEFAULT true,
  created_by UUID NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Chat participants
CREATE TABLE public.chat_participants (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  room_id UUID NOT NULL REFERENCES public.chat_rooms(id) ON DELETE CASCADE,
  user_id UUID NOT NULL,
  joined_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  last_read_at TIMESTAMP WITH TIME ZONE,
  is_admin BOOLEAN DEFAULT false,
  UNIQUE(room_id, user_id)
);

-- Chat messages
CREATE TABLE public.chat_messages (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  room_id UUID NOT NULL REFERENCES public.chat_rooms(id) ON DELETE CASCADE,
  sender_id UUID NOT NULL,
  message_type TEXT NOT NULL DEFAULT 'text', -- text, file, ai_response, system
  content TEXT NOT NULL,
  file_url TEXT,
  file_name TEXT,
  is_ai_response BOOLEAN DEFAULT false,
  read_by UUID[] DEFAULT '{}',
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- User status/presence
CREATE TABLE public.user_status (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL UNIQUE,
  status TEXT NOT NULL DEFAULT 'offline', -- available, busy, in_call, away, offline
  last_seen_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Call logs
CREATE TABLE public.call_logs (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  caller_id UUID NOT NULL,
  receiver_id UUID NOT NULL,
  room_id UUID REFERENCES public.chat_rooms(id),
  closure_id UUID REFERENCES public.closures(id),
  lead_id UUID REFERENCES public.leads(id),
  status TEXT NOT NULL DEFAULT 'initiated', -- initiated, ringing, answered, ended, missed, declined
  start_time TIMESTAMP WITH TIME ZONE,
  end_time TIMESTAMP WITH TIME ZONE,
  duration_seconds INTEGER,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- FAQ knowledge base for AI
CREATE TABLE public.faq_knowledge (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  category TEXT NOT NULL,
  question TEXT NOT NULL,
  answer TEXT NOT NULL,
  keywords TEXT[],
  is_active BOOLEAN DEFAULT true,
  display_order INTEGER DEFAULT 0,
  created_by UUID NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.chat_rooms ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.chat_participants ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.chat_messages ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_status ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.call_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.faq_knowledge ENABLE ROW LEVEL SECURITY;

-- RLS Policies for chat_rooms
CREATE POLICY "Users can view rooms they participate in" ON public.chat_rooms
  FOR SELECT USING (
    EXISTS (SELECT 1 FROM chat_participants WHERE room_id = id AND user_id = auth.uid())
    OR has_role(auth.uid(), 'admin'::app_role)
  );

CREATE POLICY "Users can create rooms" ON public.chat_rooms
  FOR INSERT WITH CHECK (created_by = auth.uid());

CREATE POLICY "Participants can update rooms" ON public.chat_rooms
  FOR UPDATE USING (
    EXISTS (SELECT 1 FROM chat_participants WHERE room_id = id AND user_id = auth.uid() AND is_admin = true)
    OR has_role(auth.uid(), 'admin'::app_role)
  );

-- RLS Policies for chat_participants
CREATE POLICY "Users can view participants in their rooms" ON public.chat_participants
  FOR SELECT USING (
    user_id = auth.uid() 
    OR EXISTS (SELECT 1 FROM chat_participants cp WHERE cp.room_id = room_id AND cp.user_id = auth.uid())
    OR has_role(auth.uid(), 'admin'::app_role)
  );

CREATE POLICY "Room admins can manage participants" ON public.chat_participants
  FOR ALL USING (
    EXISTS (SELECT 1 FROM chat_participants WHERE room_id = chat_participants.room_id AND user_id = auth.uid() AND is_admin = true)
    OR has_role(auth.uid(), 'admin'::app_role)
  );

-- RLS Policies for chat_messages
CREATE POLICY "Users can view messages in their rooms" ON public.chat_messages
  FOR SELECT USING (
    EXISTS (SELECT 1 FROM chat_participants WHERE room_id = chat_messages.room_id AND user_id = auth.uid())
    OR has_role(auth.uid(), 'admin'::app_role)
  );

CREATE POLICY "Users can send messages in their rooms" ON public.chat_messages
  FOR INSERT WITH CHECK (
    sender_id = auth.uid()
    AND EXISTS (SELECT 1 FROM chat_participants WHERE room_id = chat_messages.room_id AND user_id = auth.uid())
  );

CREATE POLICY "System can insert AI messages" ON public.chat_messages
  FOR INSERT WITH CHECK (is_ai_response = true);

CREATE POLICY "Users can update their own messages" ON public.chat_messages
  FOR UPDATE USING (sender_id = auth.uid() OR has_role(auth.uid(), 'admin'::app_role));

-- RLS Policies for user_status
CREATE POLICY "Anyone can view user status" ON public.user_status
  FOR SELECT USING (true);

CREATE POLICY "Users can update own status" ON public.user_status
  FOR ALL USING (user_id = auth.uid());

CREATE POLICY "System can manage status" ON public.user_status
  FOR ALL USING (true);

-- RLS Policies for call_logs
CREATE POLICY "Users can view their calls" ON public.call_logs
  FOR SELECT USING (
    caller_id = auth.uid() OR receiver_id = auth.uid() OR has_role(auth.uid(), 'admin'::app_role)
  );

CREATE POLICY "Users can create calls" ON public.call_logs
  FOR INSERT WITH CHECK (caller_id = auth.uid());

CREATE POLICY "Participants can update calls" ON public.call_logs
  FOR UPDATE USING (caller_id = auth.uid() OR receiver_id = auth.uid());

-- RLS Policies for faq_knowledge
CREATE POLICY "Anyone can view FAQ" ON public.faq_knowledge
  FOR SELECT USING (is_active = true OR has_role(auth.uid(), 'admin'::app_role));

CREATE POLICY "Admin can manage FAQ" ON public.faq_knowledge
  FOR ALL USING (has_role(auth.uid(), 'admin'::app_role));

-- Triggers
CREATE TRIGGER update_chat_rooms_updated_at
  BEFORE UPDATE ON public.chat_rooms
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_chat_messages_updated_at
  BEFORE UPDATE ON public.chat_messages
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_user_status_updated_at
  BEFORE UPDATE ON public.user_status
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_faq_knowledge_updated_at
  BEFORE UPDATE ON public.faq_knowledge
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- Enable realtime for chat messages
ALTER PUBLICATION supabase_realtime ADD TABLE public.chat_messages;
ALTER PUBLICATION supabase_realtime ADD TABLE public.user_status;

-- Insert sample FAQ entries
INSERT INTO public.faq_knowledge (category, question, answer, keywords, created_by)
VALUES 
  ('Services', 'What is the SLA for website delivery?', 'Our standard SLA for website delivery is 6 hours from when we receive both payment and client details. The timer starts only after both conditions are met.', ARRAY['sla', 'delivery', 'time', 'hours'], '00000000-0000-0000-0000-000000000000'),
  ('Pricing', 'How much does a website cost?', 'Our standard website package is priced at ₹15,000. This includes design, development, and deployment. Additional services may have separate pricing.', ARRAY['price', 'cost', 'website', 'package'], '00000000-0000-0000-0000-000000000000'),
  ('Payment', 'What payment methods are accepted?', 'We accept UPI, bank transfer, Razorpay, and PayPal payments. You can choose your preferred method during checkout.', ARRAY['payment', 'upi', 'bank', 'razorpay', 'paypal'], '00000000-0000-0000-0000-000000000000'),
  ('Support', 'How can I track my project status?', 'You can track your project status through the client portal. Log in with your registered mobile/email to view real-time updates on your project delivery.', ARRAY['track', 'status', 'project', 'portal'], '00000000-0000-0000-0000-000000000000');