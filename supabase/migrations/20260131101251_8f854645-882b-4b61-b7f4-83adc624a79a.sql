-- ============================================
-- MODULE 1: NOTIFICATION ENGINE ENHANCEMENTS
-- ============================================

-- User notification preferences
CREATE TABLE public.user_notification_preferences (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  notification_type TEXT NOT NULL,
  in_app_enabled BOOLEAN DEFAULT true,
  email_enabled BOOLEAN DEFAULT false,
  whatsapp_enabled BOOLEAN DEFAULT false,
  is_mandatory BOOLEAN DEFAULT false,
  tenant_id UUID DEFAULT public.get_user_tenant_id(auth.uid()),
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now(),
  UNIQUE(user_id, notification_type)
);

ALTER TABLE public.user_notification_preferences ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can manage own preferences" ON public.user_notification_preferences
  FOR ALL USING (auth.uid() = user_id);

CREATE POLICY "Admins can manage all preferences" ON public.user_notification_preferences
  FOR ALL USING (public.has_role(auth.uid(), 'admin'));

-- Notification queue for async processing
CREATE TABLE public.notification_queue (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL,
  notification_type TEXT NOT NULL,
  title TEXT NOT NULL,
  message TEXT NOT NULL,
  channel TEXT NOT NULL CHECK (channel IN ('in_app', 'email', 'whatsapp')),
  related_entity_type TEXT,
  related_entity_id UUID,
  status TEXT DEFAULT 'pending' CHECK (status IN ('pending', 'processing', 'sent', 'failed')),
  retry_count INT DEFAULT 0,
  error_message TEXT,
  scheduled_at TIMESTAMPTZ DEFAULT now(),
  sent_at TIMESTAMPTZ,
  tenant_id UUID,
  created_at TIMESTAMPTZ DEFAULT now()
);

ALTER TABLE public.notification_queue ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Service role access" ON public.notification_queue FOR ALL USING (true);

-- ============================================
-- MODULE 2: TASK & ACTIVITY MANAGEMENT
-- ============================================

CREATE TYPE public.task_priority AS ENUM ('low', 'medium', 'high', 'urgent');
CREATE TYPE public.task_status AS ENUM ('open', 'in_progress', 'done', 'overdue', 'cancelled');

CREATE TABLE public.tasks (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title TEXT NOT NULL,
  description TEXT,
  linked_entity_type TEXT CHECK (linked_entity_type IN ('client', 'lead', 'closure', 'delivery', 'prospect')),
  linked_entity_id UUID,
  owner_id UUID NOT NULL,
  assigned_by UUID,
  due_date TIMESTAMPTZ,
  priority task_priority DEFAULT 'medium',
  status task_status DEFAULT 'open',
  notes TEXT,
  is_auto_created BOOLEAN DEFAULT false,
  auto_trigger_type TEXT,
  completed_at TIMESTAMPTZ,
  tenant_id UUID DEFAULT public.get_user_tenant_id(auth.uid()),
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

ALTER TABLE public.tasks ENABLE ROW LEVEL SECURITY;

-- Sales see own tasks
CREATE POLICY "Users can view own tasks" ON public.tasks
  FOR SELECT USING (owner_id = auth.uid() OR assigned_by = auth.uid());

CREATE POLICY "Users can manage own tasks" ON public.tasks
  FOR ALL USING (owner_id = auth.uid());

-- Managers see team tasks
CREATE POLICY "Managers can view team tasks" ON public.tasks
  FOR SELECT USING (
    public.has_role(auth.uid(), 'branch_manager') AND
    public.has_tenant_access(auth.uid(), tenant_id)
  );

-- Admins see all
CREATE POLICY "Admins can manage all tasks" ON public.tasks
  FOR ALL USING (public.has_role(auth.uid(), 'admin'));

-- Task automation rules
CREATE TABLE public.task_automation_rules (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  trigger_type TEXT NOT NULL,
  trigger_conditions JSONB DEFAULT '{}',
  task_template JSONB NOT NULL,
  is_active BOOLEAN DEFAULT true,
  tenant_id UUID,
  created_at TIMESTAMPTZ DEFAULT now()
);

ALTER TABLE public.task_automation_rules ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Admins manage rules" ON public.task_automation_rules
  FOR ALL USING (public.has_role(auth.uid(), 'admin'));

-- ============================================
-- MODULE 3: DOCUMENT & FILE MANAGEMENT
-- ============================================

CREATE TABLE public.documents (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  description TEXT,
  file_path TEXT NOT NULL,
  file_url TEXT,
  file_type TEXT,
  file_size BIGINT,
  linked_entity_type TEXT CHECK (linked_entity_type IN ('client', 'lead', 'closure', 'delivery')),
  linked_entity_id UUID,
  version INT DEFAULT 1,
  is_latest BOOLEAN DEFAULT true,
  parent_document_id UUID REFERENCES public.documents(id),
  uploaded_by UUID NOT NULL,
  is_shared_with_client BOOLEAN DEFAULT false,
  access_level TEXT DEFAULT 'internal' CHECK (access_level IN ('internal', 'team', 'client')),
  tenant_id UUID DEFAULT public.get_user_tenant_id(auth.uid()),
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

ALTER TABLE public.documents ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view accessible docs" ON public.documents
  FOR SELECT USING (
    public.has_tenant_access(auth.uid(), tenant_id) AND
    (uploaded_by = auth.uid() OR access_level != 'internal' OR public.has_role(auth.uid(), 'admin'))
  );

CREATE POLICY "Users can upload docs" ON public.documents
  FOR INSERT WITH CHECK (public.has_tenant_access(auth.uid(), tenant_id));

CREATE POLICY "Admins can manage all docs" ON public.documents
  FOR ALL USING (public.has_role(auth.uid(), 'admin'));

-- Document access audit
CREATE TABLE public.document_access_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  document_id UUID NOT NULL REFERENCES public.documents(id) ON DELETE CASCADE,
  user_id UUID NOT NULL,
  action TEXT NOT NULL CHECK (action IN ('view', 'download', 'upload', 'delete', 'share')),
  ip_address TEXT,
  tenant_id UUID,
  created_at TIMESTAMPTZ DEFAULT now()
);

ALTER TABLE public.document_access_logs ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Admins can view logs" ON public.document_access_logs
  FOR SELECT USING (public.has_role(auth.uid(), 'admin'));

-- ============================================
-- MODULE 5: SUPPORT TICKET MANAGEMENT
-- ============================================

CREATE TYPE public.ticket_priority AS ENUM ('low', 'medium', 'high', 'critical');
CREATE TYPE public.ticket_status AS ENUM ('open', 'in_progress', 'waiting_customer', 'resolved', 'closed');

CREATE TABLE public.support_tickets (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  ticket_number TEXT UNIQUE NOT NULL,
  subject TEXT NOT NULL,
  description TEXT,
  client_id UUID REFERENCES public.clients(id),
  service_id UUID REFERENCES public.services(id),
  closure_id UUID REFERENCES public.closures(id),
  priority ticket_priority DEFAULT 'medium',
  status ticket_status DEFAULT 'open',
  assigned_to UUID,
  sla_hours INT DEFAULT 24,
  sla_deadline TIMESTAMPTZ,
  sla_breached BOOLEAN DEFAULT false,
  raised_by UUID NOT NULL,
  raised_by_type TEXT DEFAULT 'staff' CHECK (raised_by_type IN ('staff', 'client')),
  resolved_at TIMESTAMPTZ,
  resolved_by UUID,
  resolution_notes TEXT,
  tenant_id UUID DEFAULT public.get_user_tenant_id(auth.uid()),
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

ALTER TABLE public.support_tickets ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view own tickets" ON public.support_tickets
  FOR SELECT USING (raised_by = auth.uid() OR assigned_to = auth.uid());

CREATE POLICY "Admins can manage all tickets" ON public.support_tickets
  FOR ALL USING (public.has_role(auth.uid(), 'admin'));

-- Ticket comments
CREATE TABLE public.ticket_comments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  ticket_id UUID NOT NULL REFERENCES public.support_tickets(id) ON DELETE CASCADE,
  author_id UUID NOT NULL,
  content TEXT NOT NULL,
  is_internal BOOLEAN DEFAULT false,
  attachments JSONB DEFAULT '[]',
  created_at TIMESTAMPTZ DEFAULT now()
);

ALTER TABLE public.ticket_comments ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Participants can view comments" ON public.ticket_comments
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM public.support_tickets t
      WHERE t.id = ticket_id AND (t.raised_by = auth.uid() OR t.assigned_to = auth.uid())
    ) AND (NOT is_internal OR public.has_role(auth.uid(), 'admin'))
  );

CREATE POLICY "Users can add comments" ON public.ticket_comments
  FOR INSERT WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.support_tickets t
      WHERE t.id = ticket_id AND (t.raised_by = auth.uid() OR t.assigned_to = auth.uid())
    )
  );

-- ============================================
-- MODULE 6: API & WEBHOOK MANAGEMENT
-- ============================================

CREATE TABLE public.tenant_api_keys (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID NOT NULL,
  key_name TEXT NOT NULL,
  api_key_hash TEXT NOT NULL,
  api_key_prefix TEXT NOT NULL,
  permissions JSONB DEFAULT '["read"]',
  rate_limit_per_minute INT DEFAULT 60,
  rate_limit_per_day INT DEFAULT 10000,
  is_active BOOLEAN DEFAULT true,
  last_used_at TIMESTAMPTZ,
  usage_count BIGINT DEFAULT 0,
  expires_at TIMESTAMPTZ,
  created_by UUID NOT NULL,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

ALTER TABLE public.tenant_api_keys ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Admins manage API keys" ON public.tenant_api_keys
  FOR ALL USING (public.has_role(auth.uid(), 'admin') AND public.has_tenant_access(auth.uid(), tenant_id));

-- Webhook subscriptions
CREATE TABLE public.webhook_subscriptions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID NOT NULL,
  event_type TEXT NOT NULL,
  endpoint_url TEXT NOT NULL,
  secret_hash TEXT,
  headers JSONB DEFAULT '{}',
  is_active BOOLEAN DEFAULT true,
  retry_count INT DEFAULT 3,
  last_triggered_at TIMESTAMPTZ,
  failure_count INT DEFAULT 0,
  created_by UUID NOT NULL,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

ALTER TABLE public.webhook_subscriptions ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Admins manage webhooks" ON public.webhook_subscriptions
  FOR ALL USING (public.has_role(auth.uid(), 'admin') AND public.has_tenant_access(auth.uid(), tenant_id));

-- Webhook logs
CREATE TABLE public.webhook_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  subscription_id UUID REFERENCES public.webhook_subscriptions(id) ON DELETE SET NULL,
  event_type TEXT NOT NULL,
  payload JSONB NOT NULL,
  response_status INT,
  response_body TEXT,
  attempt_number INT DEFAULT 1,
  status TEXT DEFAULT 'pending' CHECK (status IN ('pending', 'success', 'failed')),
  error_message TEXT,
  tenant_id UUID,
  created_at TIMESTAMPTZ DEFAULT now()
);

ALTER TABLE public.webhook_logs ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Admins view webhook logs" ON public.webhook_logs
  FOR SELECT USING (public.has_role(auth.uid(), 'admin'));

-- ============================================
-- MODULE 8: USAGE & PRODUCT ANALYTICS
-- ============================================

CREATE TABLE public.usage_analytics (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID,
  tenant_id UUID,
  event_type TEXT NOT NULL,
  event_category TEXT,
  module_name TEXT,
  action TEXT,
  metadata JSONB DEFAULT '{}',
  session_id TEXT,
  device_type TEXT,
  created_at TIMESTAMPTZ DEFAULT now()
);

ALTER TABLE public.usage_analytics ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Admins view analytics" ON public.usage_analytics
  FOR SELECT USING (public.has_role(auth.uid(), 'admin') OR public.has_role(auth.uid(), 'super_admin'));

CREATE POLICY "System can insert" ON public.usage_analytics
  FOR INSERT WITH CHECK (true);

-- Feature usage tracking
CREATE TABLE public.feature_usage_stats (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID NOT NULL,
  feature_key TEXT NOT NULL,
  usage_date DATE NOT NULL,
  usage_count INT DEFAULT 0,
  unique_users INT DEFAULT 0,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now(),
  UNIQUE(tenant_id, feature_key, usage_date)
);

ALTER TABLE public.feature_usage_stats ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Admins view feature stats" ON public.feature_usage_stats
  FOR SELECT USING (public.has_role(auth.uid(), 'admin'));

-- ============================================
-- TRIGGERS & FUNCTIONS
-- ============================================

-- Auto-create task on call outcome
CREATE OR REPLACE FUNCTION public.auto_create_task_on_call()
RETURNS TRIGGER AS $$
BEGIN
  IF NEW.call_outcome IN ('interested', 'callback', 'follow_up') THEN
    INSERT INTO public.tasks (
      title,
      linked_entity_type,
      linked_entity_id,
      owner_id,
      due_date,
      priority,
      is_auto_created,
      auto_trigger_type,
      tenant_id
    ) VALUES (
      CASE NEW.call_outcome
        WHEN 'callback' THEN 'Follow up call - Callback requested'
        WHEN 'interested' THEN 'Follow up - Lead showed interest'
        ELSE 'Follow up required'
      END,
      CASE WHEN NEW.lead_id IS NOT NULL THEN 'lead' ELSE 'prospect' END,
      COALESCE(NEW.lead_id, NEW.prospect_id),
      NEW.sales_executive_id,
      COALESCE(NEW.callback_datetime, now() + INTERVAL '1 day'),
      CASE NEW.call_outcome WHEN 'callback' THEN 'high'::task_priority ELSE 'medium'::task_priority END,
      true,
      'call_outcome_' || NEW.call_outcome,
      NEW.tenant_id
    );
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

CREATE TRIGGER trigger_auto_task_on_call
  AFTER INSERT ON public.daily_call_logs
  FOR EACH ROW EXECUTE FUNCTION public.auto_create_task_on_call();

-- Auto-create task on delivery assignment
CREATE OR REPLACE FUNCTION public.auto_create_task_on_delivery()
RETURNS TRIGGER AS $$
BEGIN
  IF NEW.assigned_delivery_user_id IS NOT NULL AND 
     (OLD.assigned_delivery_user_id IS NULL OR OLD.assigned_delivery_user_id != NEW.assigned_delivery_user_id) THEN
    INSERT INTO public.tasks (
      title,
      linked_entity_type,
      linked_entity_id,
      owner_id,
      due_date,
      priority,
      is_auto_created,
      auto_trigger_type,
      tenant_id
    ) VALUES (
      'New delivery assignment - Begin project execution',
      'delivery',
      NEW.id,
      NEW.assigned_delivery_user_id,
      COALESCE(NEW.deadline, now() + INTERVAL '7 days'),
      'high'::task_priority,
      true,
      'delivery_assigned',
      NEW.tenant_id
    );
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

CREATE TRIGGER trigger_auto_task_on_delivery
  AFTER UPDATE ON public.delivery_sla
  FOR EACH ROW EXECUTE FUNCTION public.auto_create_task_on_delivery();

-- Generate ticket number
CREATE OR REPLACE FUNCTION public.generate_ticket_number()
RETURNS TRIGGER AS $$
DECLARE
  v_count INT;
BEGIN
  SELECT COUNT(*) + 1 INTO v_count FROM public.support_tickets WHERE tenant_id = NEW.tenant_id;
  NEW.ticket_number := 'TKT-' || LPAD(v_count::TEXT, 6, '0');
  NEW.sla_deadline := NEW.created_at + (NEW.sla_hours || ' hours')::INTERVAL;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

CREATE TRIGGER trigger_generate_ticket_number
  BEFORE INSERT ON public.support_tickets
  FOR EACH ROW EXECUTE FUNCTION public.generate_ticket_number();

-- Update task status to overdue
CREATE OR REPLACE FUNCTION public.update_overdue_tasks()
RETURNS void AS $$
BEGIN
  UPDATE public.tasks
  SET status = 'overdue', updated_at = now()
  WHERE status IN ('open', 'in_progress')
    AND due_date < now();
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

-- Create documents storage bucket
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES ('documents', 'documents', false, 52428800, ARRAY['application/pdf', 'image/png', 'image/jpeg', 'application/msword', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document', 'application/vnd.ms-excel', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'])
ON CONFLICT (id) DO NOTHING;

-- Storage policies for documents
CREATE POLICY "Authenticated users can upload documents" ON storage.objects
  FOR INSERT WITH CHECK (bucket_id = 'documents' AND auth.role() = 'authenticated');

CREATE POLICY "Users can view own tenant documents" ON storage.objects
  FOR SELECT USING (bucket_id = 'documents' AND auth.role() = 'authenticated');

CREATE POLICY "Users can delete own documents" ON storage.objects
  FOR DELETE USING (bucket_id = 'documents' AND auth.uid()::text = (storage.foldername(name))[1]);

-- Indexes for performance
CREATE INDEX idx_tasks_owner ON public.tasks(owner_id);
CREATE INDEX idx_tasks_status ON public.tasks(status);
CREATE INDEX idx_tasks_due_date ON public.tasks(due_date);
CREATE INDEX idx_documents_linked ON public.documents(linked_entity_type, linked_entity_id);
CREATE INDEX idx_tickets_client ON public.support_tickets(client_id);
CREATE INDEX idx_tickets_status ON public.support_tickets(status);
CREATE INDEX idx_usage_analytics_tenant ON public.usage_analytics(tenant_id, created_at);
CREATE INDEX idx_notification_queue_status ON public.notification_queue(status, scheduled_at);