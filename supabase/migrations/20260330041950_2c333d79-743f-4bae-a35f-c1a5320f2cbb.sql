
-- Addon definitions master table (SA-managed)
CREATE TABLE public.addons_master (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  addon_key TEXT NOT NULL UNIQUE,
  addon_name TEXT NOT NULL,
  description TEXT,
  category TEXT NOT NULL DEFAULT 'department',
  price_per_user NUMERIC NOT NULL DEFAULT 0,
  currency TEXT NOT NULL DEFAULT 'INR',
  module_keys TEXT[] NOT NULL DEFAULT '{}',
  sidebar_groups TEXT[] NOT NULL DEFAULT '{}',
  features JSONB NOT NULL DEFAULT '[]',
  trial_included BOOLEAN NOT NULL DEFAULT false,
  is_active BOOLEAN NOT NULL DEFAULT true,
  display_order INT NOT NULL DEFAULT 0,
  icon TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.addons_master ENABLE ROW LEVEL SECURITY;

-- Public read access (all authenticated users can see available addons)
CREATE POLICY "Anyone can read active addons" ON public.addons_master
  FOR SELECT TO authenticated
  USING (is_active = true);

-- Super admin full access via service role (no RLS policy needed, service role bypasses)

-- Seed from existing ADDON_DEFINITIONS
INSERT INTO public.addons_master (addon_key, addon_name, description, category, price_per_user, module_keys, sidebar_groups, features, trial_included, display_order) VALUES
('sales', 'Sales', 'Full sales pipeline with leads, deals, quotations, proposals, forecasting, and performance tracking.', 'department', 699, ARRAY['calling_tracker','leads','deals','clients','targets','quotations','incentives'], ARRAY['Sales'], '[{"label":"Calling tracker & lead capture","included":true},{"label":"Deal pipeline & closures","included":true},{"label":"Quotation & proposal builder","included":true},{"label":"Sales forecasting","included":true},{"label":"Leaderboard & incentives","included":true},{"label":"Drip sequences","included":true}]'::jsonb, true, 1),
('marketing', 'Marketing', 'Campaign management, lead scoring, nurturing, and marketing analytics.', 'department', 599, ARRAY['marketing'], ARRAY['Marketing'], '[{"label":"Campaign management","included":true},{"label":"Marketing leads","included":true},{"label":"Lead scoring engine","included":true},{"label":"Lead nurturing workflows","included":true},{"label":"Campaign analytics","included":true}]'::jsonb, true, 2),
('delivery', 'Delivery', 'Project management, task tracking, delivery SLA, and resource utilization.', 'department', 599, ARRAY['delivery'], ARRAY['Delivery'], '[{"label":"Project management","included":true},{"label":"Task & sprint tracking","included":true},{"label":"Delivery SLA enforcement","included":true},{"label":"Resource utilization reports","included":true},{"label":"Document management","included":true}]'::jsonb, true, 3),
('purchase', 'Purchase', 'Purchase requests, orders, vendor management, and procurement workflows.', 'department', 399, ARRAY['purchase'], ARRAY['Purchase'], '[{"label":"Purchase requests","included":true},{"label":"Purchase orders","included":true},{"label":"Vendor management","included":true},{"label":"Procurement workflows","included":true}]'::jsonb, false, 4),
('it_assets', 'IT & Assets', 'Asset inventory, AMC contracts, device monitoring, and IT operations.', 'department', 499, ARRAY['it_dashboard','assets','amc','it_operations'], ARRAY['IT & Assets'], '[{"label":"Asset inventory & QR tracking","included":true},{"label":"AMC contract management","included":true},{"label":"Device monitoring & alerts","included":true},{"label":"IT operations dashboard","included":true}]'::jsonb, false, 5),
('hr_people', 'HR & People', 'Recruitment, onboarding, employee management, and HR workflows.', 'department', 499, ARRAY['hr'], ARRAY['HR & People'], '[{"label":"Job openings & candidates","included":true},{"label":"Interview scheduling","included":true},{"label":"Offer management","included":true},{"label":"Employee onboarding","included":true},{"label":"HR pipeline & activities","included":true}]'::jsonb, false, 6),
('time_tracker', 'Time Tracker', 'Personal and master time tracking across all departments.', 'department', 199, ARRAY['time_tracking'], ARRAY['Time Tracker'], '[{"label":"Personal time tracker","included":true},{"label":"Master time tracker","included":true},{"label":"Department-wise tracking","included":true}]'::jsonb, true, 7),
('intelligence', 'Intelligence (AI)', 'AI prospecting, research, sales intelligence, and advanced analytics.', 'intelligence', 999, ARRAY['ai_insights','ai_prospecting','ai_pricing','ai_proposals','board_dashboard'], ARRAY['Intelligence'], '[{"label":"AI prospect discovery","included":true},{"label":"Buying intent signals","included":true},{"label":"AI research summaries","included":true},{"label":"AI pricing recommendations","included":true},{"label":"Investor view & analytics","included":true}]'::jsonb, true, 8),
('automation_workflows', 'Automation & Workflows', 'SLA breach alerts, quotation approval SLA, revenue leakage detection, and escalation workflows.', 'integration', 699, ARRAY['automations','sla_engine'], ARRAY[]::TEXT[], '[{"label":"Automation engine","included":true},{"label":"SLA breach alerts","included":true},{"label":"Quotation approval SLA","included":true},{"label":"Revenue leakage alerts","included":true},{"label":"Escalation workflows","included":true}]'::jsonb, true, 9),
('communication_suite', 'Communication Suite', 'Advanced entity-based chat, WhatsApp integration, auto follow-ups, click-to-call.', 'integration', 399, ARRAY['whatsapp','advanced_chat','telephony'], ARRAY[]::TEXT[], '[{"label":"Advanced chat (entity-based)","included":true},{"label":"WhatsApp integration","included":true},{"label":"Auto WhatsApp follow-ups","included":true},{"label":"Click-to-call","included":true}]'::jsonb, false, 10),
('support_itil', 'Support & ITIL', 'Unified support with ITIL severity, escalation, RCA, CSAT/NPS, and renewal blocks.', 'integration', 799, ARRAY['support','itil'], ARRAY[]::TEXT[], '[{"label":"Unified support + task + SLA","included":true},{"label":"ITIL severity & escalation","included":true},{"label":"Root cause analysis (RCA)","included":true},{"label":"CSAT / NPS triggers","included":true}]'::jsonb, false, 11),
('security_enterprise', 'Security & Enterprise', 'Backup & restore, cloud backup, data anonymization, and audit logs.', 'security', 499, ARRAY['backup','audit_logs','data_management'], ARRAY[]::TEXT[], '[{"label":"Backup & restore","included":true},{"label":"Cloud backup (S3 / Azure Blob)","included":true},{"label":"Data anonymization","included":true},{"label":"Audit logs","included":true}]'::jsonb, false, 12),
('integrations_pack', 'Integrations Pack', 'Email, accounting sync, payment gateways, Google Ads, Meta lead forms, LinkedIn.', 'integration', 399, ARRAY['integrations','email_integration','payment_gateway'], ARRAY[]::TEXT[], '[{"label":"Email (SMTP, Gmail, Outlook)","included":true},{"label":"Zoho Books / QuickBooks / Tally sync","included":true},{"label":"Payment gateways (Razorpay, Stripe, PayPal)","included":true},{"label":"Google Ads / Meta lead forms","included":true}]'::jsonb, false, 13);
