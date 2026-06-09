
-- Enum for recipient roles
DO $$ BEGIN
  CREATE TYPE public.itsm_recipient_role AS ENUM (
    'client','requester','company_admin','assigned_engineer','team_lead',
    'service_manager','account_manager','dept_head','approver','all_assignees','creator'
  );
EXCEPTION WHEN duplicate_object THEN null; END $$;

DO $$ BEGIN
  CREATE TYPE public.itsm_notification_channel AS ENUM ('email','inapp');
EXCEPTION WHEN duplicate_object THEN null; END $$;

DO $$ BEGIN
  CREATE TYPE public.itsm_pref_mode AS ENUM ('all','critical','digest','off');
EXCEPTION WHEN duplicate_object THEN null; END $$;

-- 1. Templates
CREATE TABLE IF NOT EXISTS public.itsm_email_templates (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id uuid,
  event_key text NOT NULL,
  name text NOT NULL,
  subject text NOT NULL,
  html_body text NOT NULL,
  variables jsonb DEFAULT '[]'::jsonb,
  enabled boolean NOT NULL DEFAULT true,
  is_system boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE(tenant_id, event_key)
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.itsm_email_templates TO authenticated;
GRANT ALL ON public.itsm_email_templates TO service_role;
ALTER TABLE public.itsm_email_templates ENABLE ROW LEVEL SECURITY;
CREATE POLICY "tenant read templates" ON public.itsm_email_templates FOR SELECT TO authenticated
  USING (tenant_id IS NULL OR tenant_id = get_user_tenant_id(auth.uid()));
CREATE POLICY "tenant manage templates" ON public.itsm_email_templates FOR ALL TO authenticated
  USING (tenant_id = get_user_tenant_id(auth.uid()))
  WITH CHECK (tenant_id = get_user_tenant_id(auth.uid()));

-- 2. Routing
CREATE TABLE IF NOT EXISTS public.itsm_notification_routing (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id uuid,
  event_key text NOT NULL,
  recipient_role public.itsm_recipient_role NOT NULL,
  channel public.itsm_notification_channel NOT NULL DEFAULT 'email',
  enabled boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE(tenant_id, event_key, recipient_role, channel)
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.itsm_notification_routing TO authenticated;
GRANT ALL ON public.itsm_notification_routing TO service_role;
ALTER TABLE public.itsm_notification_routing ENABLE ROW LEVEL SECURITY;
CREATE POLICY "tenant read routing" ON public.itsm_notification_routing FOR SELECT TO authenticated
  USING (tenant_id IS NULL OR tenant_id = get_user_tenant_id(auth.uid()));
CREATE POLICY "tenant manage routing" ON public.itsm_notification_routing FOR ALL TO authenticated
  USING (tenant_id = get_user_tenant_id(auth.uid()))
  WITH CHECK (tenant_id = get_user_tenant_id(auth.uid()));

-- 3. Preferences
CREATE TABLE IF NOT EXISTS public.itsm_notification_preferences (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id uuid NOT NULL,
  user_id uuid NOT NULL,
  event_key text NOT NULL,
  mode public.itsm_pref_mode NOT NULL DEFAULT 'all',
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE(user_id, event_key)
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.itsm_notification_preferences TO authenticated;
GRANT ALL ON public.itsm_notification_preferences TO service_role;
ALTER TABLE public.itsm_notification_preferences ENABLE ROW LEVEL SECURITY;
CREATE POLICY "own prefs" ON public.itsm_notification_preferences FOR ALL TO authenticated
  USING (user_id = auth.uid())
  WITH CHECK (user_id = auth.uid() AND tenant_id = get_user_tenant_id(auth.uid()));

-- 4. Audit log
CREATE TABLE IF NOT EXISTS public.itsm_notification_log (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id uuid,
  ticket_id uuid,
  visit_id uuid,
  event_key text NOT NULL,
  recipient_email text,
  recipient_user_id uuid,
  recipient_role text,
  channel public.itsm_notification_channel NOT NULL,
  status text NOT NULL DEFAULT 'queued',
  provider_msg_id text,
  error text,
  payload jsonb,
  created_at timestamptz NOT NULL DEFAULT now(),
  sent_at timestamptz
);
GRANT SELECT ON public.itsm_notification_log TO authenticated;
GRANT ALL ON public.itsm_notification_log TO service_role;
ALTER TABLE public.itsm_notification_log ENABLE ROW LEVEL SECURITY;
CREATE POLICY "tenant read log" ON public.itsm_notification_log FOR SELECT TO authenticated
  USING (tenant_id IS NULL OR tenant_id = get_user_tenant_id(auth.uid()));
CREATE INDEX IF NOT EXISTS idx_itsm_notif_log_ticket ON public.itsm_notification_log(ticket_id);
CREATE INDEX IF NOT EXISTS idx_itsm_notif_log_tenant_created ON public.itsm_notification_log(tenant_id, created_at DESC);

-- 5. SLA alert state
CREATE TABLE IF NOT EXISTS public.itsm_sla_alert_state (
  ticket_id uuid PRIMARY KEY,
  tenant_id uuid,
  last_threshold_minutes integer,
  last_alert_at timestamptz,
  breach_alerted boolean NOT NULL DEFAULT false,
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.itsm_sla_alert_state TO authenticated;
GRANT ALL ON public.itsm_sla_alert_state TO service_role;
ALTER TABLE public.itsm_sla_alert_state ENABLE ROW LEVEL SECURITY;
CREATE POLICY "tenant read sla state" ON public.itsm_sla_alert_state FOR SELECT TO authenticated
  USING (tenant_id IS NULL OR tenant_id = get_user_tenant_id(auth.uid()));

-- Updated_at trigger reuse
CREATE OR REPLACE FUNCTION public.itsm_set_updated_at()
RETURNS trigger LANGUAGE plpgsql SET search_path = public AS $$
BEGIN NEW.updated_at = now(); RETURN NEW; END $$;

DROP TRIGGER IF EXISTS trg_itsm_tpl_updated ON public.itsm_email_templates;
CREATE TRIGGER trg_itsm_tpl_updated BEFORE UPDATE ON public.itsm_email_templates
  FOR EACH ROW EXECUTE FUNCTION public.itsm_set_updated_at();
DROP TRIGGER IF EXISTS trg_itsm_pref_updated ON public.itsm_notification_preferences;
CREATE TRIGGER trg_itsm_pref_updated BEFORE UPDATE ON public.itsm_notification_preferences
  FOR EACH ROW EXECUTE FUNCTION public.itsm_set_updated_at();

-- Seed: global (tenant_id NULL) system templates and default routing for all 23 events
INSERT INTO public.itsm_email_templates (tenant_id, event_key, name, subject, html_body, is_system, variables) VALUES
(NULL,'ticket.created','Ticket Created','[Nova ITSM] Ticket {{TicketNo}} created — {{Subject}}',
  '<h2>Ticket Created</h2><p>Hello {{ClientName}},</p><p>Your ticket <b>{{TicketNo}}</b> has been created.</p><table><tr><td>Subject</td><td>{{Subject}}</td></tr><tr><td>Priority</td><td>{{Priority}}</td></tr><tr><td>Status</td><td>{{Status}}</td></tr><tr><td>Response SLA</td><td>{{ResponseDue}}</td></tr><tr><td>Resolution SLA</td><td>{{ResolveDue}}</td></tr></table><p><a href="{{PortalLink}}">View Ticket</a></p>',
  true, '["TicketNo","Subject","Priority","Status","ClientName","ResponseDue","ResolveDue","PortalLink"]'::jsonb),
(NULL,'ticket.assigned','Ticket Assigned','[Nova ITSM] {{TicketNo}} assigned to {{EngineerName}}',
  '<h2>Ticket Assigned</h2><p>Ticket <b>{{TicketNo}}</b> ({{Subject}}) has been assigned to <b>{{EngineerName}}</b>.</p><p>Priority: {{Priority}} | Due: {{ResolveDue}}</p><p><a href="{{TicketLink}}">Open Ticket</a></p>',
  true, '["TicketNo","Subject","EngineerName","Priority","ResolveDue","TicketLink"]'::jsonb),
(NULL,'ticket.accepted','Ticket Accepted','[Nova ITSM] {{TicketNo}} accepted by engineer',
  '<h2>Engineer Started Work</h2><p>Hello {{ClientName}},</p><p>Your ticket <b>{{TicketNo}}</b> has been accepted and is being worked on by <b>{{EngineerName}}</b>.</p>',
  true, '["TicketNo","ClientName","EngineerName"]'::jsonb),
(NULL,'ticket.status_changed','Status Changed','[Nova ITSM] {{TicketNo}} status changed to {{Status}}',
  '<h2>Status Update</h2><p>Ticket <b>{{TicketNo}}</b> is now <b>{{Status}}</b>.</p><p><a href="{{TicketLink}}">View</a></p>',
  true, '["TicketNo","Status","TicketLink"]'::jsonb),
(NULL,'ticket.client_response','Client Replied','[Nova ITSM] Client replied on {{TicketNo}}',
  '<h2>Client Response</h2><p>{{ClientName}} replied on ticket <b>{{TicketNo}}</b>.</p><blockquote>{{Summary}}</blockquote><p><a href="{{TicketLink}}">Open Ticket</a></p>',
  true, '["TicketNo","ClientName","Summary","TicketLink"]'::jsonb),
(NULL,'ticket.engineer_update','Engineer Update','[Nova ITSM] Update on {{TicketNo}}',
  '<h2>Engineer Update</h2><p>Hello {{ClientName}},</p><p>{{EngineerName}} added an update to ticket <b>{{TicketNo}}</b>:</p><blockquote>{{Summary}}</blockquote>',
  true, '["TicketNo","ClientName","EngineerName","Summary"]'::jsonb),
(NULL,'ticket.resolved','Ticket Resolved','[Nova ITSM] {{TicketNo}} resolved',
  '<h2>Resolved</h2><p>Hello {{ClientName}},</p><p>Ticket <b>{{TicketNo}}</b> has been resolved by {{EngineerName}}.</p><p><b>Resolution:</b> {{Resolution}}</p><p><a href="{{TicketLink}}">Approve / Reject</a></p>',
  true, '["TicketNo","ClientName","EngineerName","Resolution","TicketLink"]'::jsonb),
(NULL,'ticket.closed','Ticket Closed','[Nova ITSM] {{TicketNo}} closed',
  '<h2>Ticket Closed</h2><p>Thank you {{ClientName}}. Ticket <b>{{TicketNo}}</b> is now closed.</p><p>{{Summary}}</p><p>We''d love your feedback — please rate this resolution.</p>',
  true, '["TicketNo","ClientName","Summary"]'::jsonb),
(NULL,'ticket.reopened','Ticket Reopened','[Nova ITSM] {{TicketNo}} reopened',
  '<h2>Reopened</h2><p>Ticket <b>{{TicketNo}}</b> has been reopened.</p>',
  true, '["TicketNo"]'::jsonb),
(NULL,'ticket.escalated','Ticket Escalated','[Nova ITSM] ESCALATED — {{TicketNo}}',
  '<h2 style="color:#d00">Escalation</h2><p>Ticket <b>{{TicketNo}}</b> has been escalated. Priority: {{Priority}}. Please review immediately.</p><p><a href="{{TicketLink}}">Open Ticket</a></p>',
  true, '["TicketNo","Priority","TicketLink"]'::jsonb),
(NULL,'visit.scheduled','Visit Scheduled','[Nova ITSM] Visit scheduled on {{VisitDate}}',
  '<h2>Visit Scheduled</h2><p>Engineer <b>{{EngineerName}}</b> will visit on <b>{{VisitDate}}</b>.</p><p>Location: {{Location}}<br/>Purpose: {{Purpose}}</p>',
  true, '["VisitDate","EngineerName","Location","Purpose"]'::jsonb),
(NULL,'visit.checked_in','Engineer Arrived','[Nova ITSM] Engineer arrived for visit',
  '<h2>Engineer On-Site</h2><p>{{EngineerName}} has checked in at {{Location}} at {{CheckInTime}}.</p>',
  true, '["EngineerName","Location","CheckInTime"]'::jsonb),
(NULL,'visit.checked_out','Visit Completed','[Nova ITSM] Visit completed',
  '<h2>Visit Completed</h2><p>{{EngineerName}} completed the visit at {{CheckOutTime}}.</p><p><b>Summary:</b> {{Summary}}</p><p><b>MOM:</b> {{MOM}}</p>',
  true, '["EngineerName","CheckOutTime","Summary","MOM"]'::jsonb),
(NULL,'sla.warning_24h','SLA Warning 24h','[Nova ITSM] SLA Warning — 24h left on {{TicketNo}}',
  '<h2>SLA Warning</h2><p>Ticket <b>{{TicketNo}}</b> has ~24h before SLA breach.</p>', true, '["TicketNo"]'::jsonb),
(NULL,'sla.warning_12h','SLA Warning 12h','[Nova ITSM] SLA Warning — 12h left on {{TicketNo}}',
  '<h2>SLA Warning</h2><p>Ticket <b>{{TicketNo}}</b> has ~12h before SLA breach.</p>', true, '["TicketNo"]'::jsonb),
(NULL,'sla.warning_4h','SLA Warning 4h','[Nova ITSM] SLA Warning — 4h left on {{TicketNo}}',
  '<h2>SLA Warning</h2><p>Ticket <b>{{TicketNo}}</b> has ~4h before SLA breach.</p>', true, '["TicketNo"]'::jsonb),
(NULL,'sla.warning_1h','SLA Warning 1h','[Nova ITSM] URGENT — 1h to SLA breach {{TicketNo}}',
  '<h2 style="color:#d00">SLA Critical</h2><p>Ticket <b>{{TicketNo}}</b> has less than 1h before SLA breach.</p>', true, '["TicketNo"]'::jsonb),
(NULL,'sla.breached','SLA Breached','[Nova ITSM] SLA BREACHED — {{TicketNo}}',
  '<h2 style="color:#d00">SLA Breached</h2><p>Ticket <b>{{TicketNo}}</b> has breached its SLA.</p>', true, '["TicketNo"]'::jsonb),
(NULL,'approval.requested','Approval Requested','[Nova ITSM] Approval needed on {{TicketNo}}',
  '<h2>Approval Required</h2><p>Your approval is requested for ticket <b>{{TicketNo}}</b>.</p>', true, '["TicketNo"]'::jsonb),
(NULL,'digest.engineer_daily','Daily Digest (Engineer)','[Nova ITSM] Your day at a glance',
  '<h2>Daily Digest</h2><p>{{Summary}}</p>', true, '["Summary"]'::jsonb),
(NULL,'digest.manager_daily','Daily Digest (Manager)','[Nova ITSM] Team daily summary',
  '<h2>Manager Daily Digest</h2><p>{{Summary}}</p>', true, '["Summary"]'::jsonb),
(NULL,'digest.client_weekly','Weekly Report (Client)','[Nova ITSM] Your weekly service report',
  '<h2>Weekly Service Report</h2><p>{{Summary}}</p>', true, '["Summary"]'::jsonb),
(NULL,'digest.manager_weekly','Weekly Report (Manager)','[Nova ITSM] Weekly performance report',
  '<h2>Weekly Performance</h2><p>{{Summary}}</p>', true, '["Summary"]'::jsonb)
ON CONFLICT (tenant_id, event_key) DO NOTHING;

-- Default routing: each event → roles → email
INSERT INTO public.itsm_notification_routing (tenant_id, event_key, recipient_role, channel) VALUES
(NULL,'ticket.created','client','email'),(NULL,'ticket.created','requester','email'),(NULL,'ticket.created','company_admin','email'),(NULL,'ticket.created','all_assignees','email'),(NULL,'ticket.created','all_assignees','inapp'),
(NULL,'ticket.assigned','assigned_engineer','email'),(NULL,'ticket.assigned','assigned_engineer','inapp'),(NULL,'ticket.assigned','team_lead','email'),(NULL,'ticket.assigned','client','email'),
(NULL,'ticket.accepted','client','email'),(NULL,'ticket.accepted','requester','email'),
(NULL,'ticket.status_changed','client','email'),(NULL,'ticket.status_changed','assigned_engineer','inapp'),
(NULL,'ticket.client_response','assigned_engineer','email'),(NULL,'ticket.client_response','assigned_engineer','inapp'),(NULL,'ticket.client_response','team_lead','email'),(NULL,'ticket.client_response','service_manager','email'),
(NULL,'ticket.engineer_update','client','email'),(NULL,'ticket.engineer_update','requester','email'),(NULL,'ticket.engineer_update','company_admin','email'),
(NULL,'ticket.resolved','client','email'),(NULL,'ticket.resolved','requester','email'),
(NULL,'ticket.closed','client','email'),(NULL,'ticket.closed','requester','email'),(NULL,'ticket.closed','company_admin','email'),
(NULL,'ticket.reopened','assigned_engineer','email'),(NULL,'ticket.reopened','team_lead','email'),
(NULL,'ticket.escalated','assigned_engineer','email'),(NULL,'ticket.escalated','service_manager','email'),(NULL,'ticket.escalated','dept_head','email'),
(NULL,'visit.scheduled','client','email'),(NULL,'visit.scheduled','assigned_engineer','email'),(NULL,'visit.scheduled','service_manager','email'),
(NULL,'visit.checked_in','client','email'),
(NULL,'visit.checked_out','client','email'),(NULL,'visit.checked_out','service_manager','email'),
(NULL,'sla.warning_24h','assigned_engineer','email'),(NULL,'sla.warning_24h','service_manager','email'),
(NULL,'sla.warning_12h','assigned_engineer','email'),(NULL,'sla.warning_12h','service_manager','email'),
(NULL,'sla.warning_4h','assigned_engineer','email'),(NULL,'sla.warning_4h','service_manager','email'),(NULL,'sla.warning_4h','dept_head','email'),
(NULL,'sla.warning_1h','assigned_engineer','email'),(NULL,'sla.warning_1h','service_manager','email'),(NULL,'sla.warning_1h','dept_head','email'),
(NULL,'sla.breached','assigned_engineer','email'),(NULL,'sla.breached','service_manager','email'),(NULL,'sla.breached','dept_head','email'),(NULL,'sla.breached','account_manager','email'),
(NULL,'approval.requested','approver','email'),(NULL,'approval.requested','approver','inapp')
ON CONFLICT DO NOTHING;
