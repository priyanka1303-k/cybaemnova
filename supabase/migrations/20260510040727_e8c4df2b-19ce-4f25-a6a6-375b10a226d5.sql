
-- Helper: admin/manager check
CREATE OR REPLACE FUNCTION public.is_tech_manager(_uid uuid)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.user_roles
    WHERE user_id = _uid
      AND role IN ('admin','super_admin','tenant_admin','branch_manager','founder')
  )
$$;

-- ============= PUSH SUBSCRIPTIONS =============
CREATE TABLE public.push_subscriptions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID NOT NULL,
  user_id UUID NOT NULL,
  endpoint TEXT NOT NULL,
  p256dh TEXT NOT NULL,
  auth TEXT NOT NULL,
  user_agent TEXT,
  platform TEXT,
  is_active BOOLEAN NOT NULL DEFAULT true,
  last_seen_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE(user_id, endpoint)
);
CREATE INDEX idx_push_subs_user ON public.push_subscriptions(user_id) WHERE is_active = true;
CREATE INDEX idx_push_subs_tenant ON public.push_subscriptions(tenant_id);
ALTER TABLE public.push_subscriptions ENABLE ROW LEVEL SECURITY;
CREATE POLICY "users manage own push subs" ON public.push_subscriptions FOR ALL
USING (auth.uid() = user_id)
WITH CHECK (auth.uid() = user_id AND tenant_id = public.get_user_tenant_id());

-- ============= MOBILE APPROVALS =============
CREATE TABLE public.mobile_approvals (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID NOT NULL,
  request_type TEXT NOT NULL,
  title TEXT NOT NULL,
  description TEXT,
  payload JSONB NOT NULL DEFAULT '{}'::jsonb,
  requester_id UUID NOT NULL,
  approver_id UUID,
  status TEXT NOT NULL DEFAULT 'pending',
  decision_reason TEXT,
  decided_at TIMESTAMPTZ,
  due_at TIMESTAMPTZ,
  related_ticket_id UUID,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX idx_mob_app_tenant_status ON public.mobile_approvals(tenant_id, status);
CREATE INDEX idx_mob_app_approver ON public.mobile_approvals(approver_id) WHERE status='pending';
ALTER TABLE public.mobile_approvals ENABLE ROW LEVEL SECURITY;

CREATE POLICY "view approvals" ON public.mobile_approvals FOR SELECT
USING (
  tenant_id = public.get_user_tenant_id()
  AND (auth.uid() = requester_id OR auth.uid() = approver_id OR public.is_tech_manager(auth.uid()))
);
CREATE POLICY "create approvals" ON public.mobile_approvals FOR INSERT
WITH CHECK (tenant_id = public.get_user_tenant_id() AND auth.uid() = requester_id);
CREATE POLICY "decide approvals" ON public.mobile_approvals FOR UPDATE
USING (
  tenant_id = public.get_user_tenant_id()
  AND (auth.uid() = approver_id OR auth.uid() = requester_id OR public.is_tech_manager(auth.uid()))
);

-- ============= TECH CHAT =============
CREATE TABLE public.tech_chat_threads (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID NOT NULL,
  title TEXT,
  is_group BOOLEAN NOT NULL DEFAULT false,
  participant_ids UUID[] NOT NULL DEFAULT '{}',
  related_ticket_id UUID,
  created_by UUID NOT NULL,
  last_message_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX idx_tct_tenant ON public.tech_chat_threads(tenant_id);
CREATE INDEX idx_tct_participants ON public.tech_chat_threads USING GIN(participant_ids);
ALTER TABLE public.tech_chat_threads ENABLE ROW LEVEL SECURITY;
CREATE POLICY "thread participants view" ON public.tech_chat_threads FOR SELECT
USING (tenant_id = public.get_user_tenant_id() AND (auth.uid() = ANY(participant_ids) OR auth.uid() = created_by));
CREATE POLICY "create threads" ON public.tech_chat_threads FOR INSERT
WITH CHECK (tenant_id = public.get_user_tenant_id() AND auth.uid() = created_by);
CREATE POLICY "update threads" ON public.tech_chat_threads FOR UPDATE
USING (tenant_id = public.get_user_tenant_id() AND (auth.uid() = ANY(participant_ids) OR auth.uid() = created_by));

CREATE TABLE public.tech_chat_messages (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID NOT NULL,
  thread_id UUID NOT NULL REFERENCES public.tech_chat_threads(id) ON DELETE CASCADE,
  sender_id UUID NOT NULL,
  body TEXT,
  attachments JSONB NOT NULL DEFAULT '[]'::jsonb,
  voice_note_url TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX idx_tcm_thread ON public.tech_chat_messages(thread_id, created_at DESC);
ALTER TABLE public.tech_chat_messages ENABLE ROW LEVEL SECURITY;

CREATE POLICY "read messages" ON public.tech_chat_messages FOR SELECT
USING (
  tenant_id = public.get_user_tenant_id()
  AND EXISTS (
    SELECT 1 FROM public.tech_chat_threads t
    WHERE t.id = thread_id AND (auth.uid() = ANY(t.participant_ids) OR auth.uid() = t.created_by)
  )
);
CREATE POLICY "send messages" ON public.tech_chat_messages FOR INSERT
WITH CHECK (
  tenant_id = public.get_user_tenant_id() AND auth.uid() = sender_id
  AND EXISTS (
    SELECT 1 FROM public.tech_chat_threads t
    WHERE t.id = thread_id AND (auth.uid() = ANY(t.participant_ids) OR auth.uid() = t.created_by)
  )
);

CREATE OR REPLACE FUNCTION public.bump_chat_thread_last_message()
RETURNS TRIGGER LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  UPDATE public.tech_chat_threads SET last_message_at = NEW.created_at WHERE id = NEW.thread_id;
  RETURN NEW;
END $$;
CREATE TRIGGER trg_bump_thread_last_msg
AFTER INSERT ON public.tech_chat_messages
FOR EACH ROW EXECUTE FUNCTION public.bump_chat_thread_last_message();

-- ============= TECHNICIAN ATTENDANCE =============
CREATE TABLE public.technician_attendance (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID NOT NULL,
  user_id UUID NOT NULL,
  attendance_date DATE NOT NULL DEFAULT CURRENT_DATE,
  check_in_at TIMESTAMPTZ,
  check_out_at TIMESTAMPTZ,
  check_in_lat DOUBLE PRECISION,
  check_in_lng DOUBLE PRECISION,
  check_out_lat DOUBLE PRECISION,
  check_out_lng DOUBLE PRECISION,
  work_minutes INTEGER,
  notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE(user_id, attendance_date)
);
CREATE INDEX idx_tatt_user_date ON public.technician_attendance(user_id, attendance_date DESC);
ALTER TABLE public.technician_attendance ENABLE ROW LEVEL SECURITY;
CREATE POLICY "view attendance" ON public.technician_attendance FOR SELECT
USING (tenant_id = public.get_user_tenant_id() AND (auth.uid() = user_id OR public.is_tech_manager(auth.uid())));
CREATE POLICY "insert own attendance" ON public.technician_attendance FOR INSERT
WITH CHECK (tenant_id = public.get_user_tenant_id() AND auth.uid() = user_id);
CREATE POLICY "update own attendance" ON public.technician_attendance FOR UPDATE
USING (tenant_id = public.get_user_tenant_id() AND auth.uid() = user_id);

CREATE TRIGGER trg_mob_app_upd BEFORE UPDATE ON public.mobile_approvals
FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
CREATE TRIGGER trg_tatt_upd BEFORE UPDATE ON public.technician_attendance
FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- ============= STORAGE BUCKET =============
INSERT INTO storage.buckets (id, name, public)
VALUES ('technician-uploads', 'technician-uploads', false)
ON CONFLICT (id) DO NOTHING;

CREATE POLICY "tech uploads read own" ON storage.objects FOR SELECT
USING (bucket_id = 'technician-uploads' AND auth.uid()::text = (storage.foldername(name))[1]);
CREATE POLICY "tech uploads insert own" ON storage.objects FOR INSERT
WITH CHECK (bucket_id = 'technician-uploads' AND auth.uid()::text = (storage.foldername(name))[1]);
CREATE POLICY "tech uploads update own" ON storage.objects FOR UPDATE
USING (bucket_id = 'technician-uploads' AND auth.uid()::text = (storage.foldername(name))[1]);
CREATE POLICY "tech uploads delete own" ON storage.objects FOR DELETE
USING (bucket_id = 'technician-uploads' AND auth.uid()::text = (storage.foldername(name))[1]);

ALTER PUBLICATION supabase_realtime ADD TABLE public.tech_chat_messages;
ALTER PUBLICATION supabase_realtime ADD TABLE public.mobile_approvals;
