
-- Email events tracking table
CREATE TABLE public.email_events (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  email_id UUID REFERENCES public.email_logs(id) ON DELETE CASCADE NOT NULL,
  event_type TEXT NOT NULL DEFAULT 'sent',
  event_data JSONB DEFAULT '{}',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Email attachments tracking table
CREATE TABLE public.email_attachments (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  email_id UUID REFERENCES public.email_logs(id) ON DELETE CASCADE NOT NULL,
  file_name TEXT NOT NULL,
  file_path TEXT,
  file_size BIGINT DEFAULT 0,
  mime_type TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Follow-up tasks for emails
CREATE TABLE public.email_follow_up_tasks (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  email_id UUID REFERENCES public.email_logs(id) ON DELETE CASCADE NOT NULL,
  tenant_id TEXT,
  user_id UUID NOT NULL,
  entity_type TEXT NOT NULL,
  entity_id UUID NOT NULL,
  entity_name TEXT,
  due_date TIMESTAMPTZ NOT NULL,
  status TEXT NOT NULL DEFAULT 'pending',
  reminder_stage INTEGER NOT NULL DEFAULT 1,
  is_auto_generated BOOLEAN DEFAULT true,
  notes TEXT,
  completed_at TIMESTAMPTZ,
  snoozed_until TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.email_events ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.email_attachments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.email_follow_up_tasks ENABLE ROW LEVEL SECURITY;

-- RLS policies for email_events
CREATE POLICY "Authenticated users can view email events" ON public.email_events FOR SELECT TO authenticated USING (true);
CREATE POLICY "Authenticated users can insert email events" ON public.email_events FOR INSERT TO authenticated WITH CHECK (true);

-- RLS policies for email_attachments
CREATE POLICY "Authenticated users can view email attachments" ON public.email_attachments FOR SELECT TO authenticated USING (true);
CREATE POLICY "Authenticated users can insert email attachments" ON public.email_attachments FOR INSERT TO authenticated WITH CHECK (true);

-- RLS policies for email_follow_up_tasks
CREATE POLICY "Users can view their follow-up tasks" ON public.email_follow_up_tasks FOR SELECT TO authenticated USING (true);
CREATE POLICY "Users can create follow-up tasks" ON public.email_follow_up_tasks FOR INSERT TO authenticated WITH CHECK (true);
CREATE POLICY "Users can update their follow-up tasks" ON public.email_follow_up_tasks FOR UPDATE TO authenticated USING (auth.uid() = user_id);

-- Indexes for performance
CREATE INDEX idx_email_events_email_id ON public.email_events(email_id);
CREATE INDEX idx_email_events_event_type ON public.email_events(event_type);
CREATE INDEX idx_email_attachments_email_id ON public.email_attachments(email_id);
CREATE INDEX idx_email_follow_up_tasks_user_id ON public.email_follow_up_tasks(user_id);
CREATE INDEX idx_email_follow_up_tasks_status ON public.email_follow_up_tasks(status);
CREATE INDEX idx_email_follow_up_tasks_due_date ON public.email_follow_up_tasks(due_date);
