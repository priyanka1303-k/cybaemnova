
CREATE TABLE public.feature_flags (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  feature_key text NOT NULL UNIQUE,
  feature_name text NOT NULL,
  description text,
  category text DEFAULT 'general',
  starter_enabled boolean DEFAULT false,
  growth_enabled boolean DEFAULT false,
  enterprise_enabled boolean DEFAULT false,
  is_addon boolean DEFAULT false,
  addon_key text,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

ALTER TABLE public.feature_flags ENABLE ROW LEVEL SECURITY;
CREATE POLICY "ff_read_all" ON public.feature_flags FOR SELECT TO authenticated USING (true);
CREATE POLICY "ff_manage_sa" ON public.feature_flags FOR ALL TO authenticated USING (public.has_role(auth.uid(), 'super_admin'));

INSERT INTO public.feature_flags (feature_key, feature_name, category, starter_enabled, growth_enabled, enterprise_enabled) VALUES
  ('crm_core', 'CRM Core', 'crm', true, true, true),
  ('leads', 'Lead Management', 'crm', true, true, true),
  ('deals_basic', 'Basic Deals', 'crm', true, true, true),
  ('clients', 'Client Management', 'crm', true, true, true),
  ('quotations_basic', 'Basic Quotations', 'crm', true, true, true),
  ('calling_tracker', 'Calling Tracker', 'crm', true, true, true),
  ('tasks', 'Task Management', 'crm', true, true, true),
  ('basic_chat', 'Basic Chat', 'communication', true, true, true),
  ('basic_reports', 'Basic Reports', 'reporting', true, true, true),
  ('delivery_basic', 'Basic Delivery', 'delivery', true, true, true),
  ('ai_deal_coach', 'AI Deal Coach', 'ai', false, true, true),
  ('smart_filters', 'Smart Filters', 'crm', false, true, true),
  ('incentive_engine', 'Incentive Engine', 'performance', false, true, true),
  ('sla_management', 'SLA Management', 'operations', false, true, true),
  ('bulk_edit', 'Bulk Edit', 'crm', false, true, true),
  ('tags', 'Tags & Labels', 'crm', false, true, true),
  ('advanced_quotations', 'Advanced Quotations', 'finance', false, true, true),
  ('team_dashboards', 'Team Dashboards', 'reporting', false, true, true),
  ('email_automation', 'Email Automation', 'communication', false, true, true),
  ('ai_command_mode', 'AI Command Mode', 'ai', false, false, true),
  ('ai_prospecting', 'AI Prospecting', 'ai', false, false, true),
  ('revenue_guardian', 'Revenue Guardian', 'finance', false, false, true),
  ('workload_optimizer', 'Workload Optimizer', 'operations', false, false, true),
  ('custom_branding', 'Custom Branding', 'settings', false, false, true),
  ('advanced_role_control', 'Advanced Role Control', 'settings', false, false, true),
  ('api_access', 'API Access', 'integrations', false, false, true),
  ('whatsapp_integration', 'WhatsApp Integration', 'communication', false, false, true),
  ('advanced_analytics', 'Advanced Analytics', 'reporting', false, false, true),
  ('audit_logs', 'Full Audit Logs', 'settings', false, false, true),
  ('backup_restore', 'Backup & Restore', 'settings', false, false, true);
