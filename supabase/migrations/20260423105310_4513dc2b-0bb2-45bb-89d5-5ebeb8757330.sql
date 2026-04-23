
-- =========================================================
-- PRICING REDESIGN: Core + Professional + Enterprise plans
-- with full add-on catalog per user spec
-- =========================================================

-- 1) Update plans_master with new bundle pricing
UPDATE plans_master SET
  plan_name = 'Core CRM',
  description = 'Core CRM Engine: Leads, Contacts, Basic Dashboard, Tasks, Notes',
  monthly_price_per_user = 1500,
  yearly_price_per_user = 1350,
  max_users = 25,
  display_order = 1
WHERE plan_key = 'starter';

UPDATE plans_master SET
  plan_name = 'Professional',
  description = 'Core + Sales Modules + AI + Automation + Marketing + Email + Reports + Security',
  monthly_price_per_user = 4500,
  yearly_price_per_user = 4050,
  max_users = 100,
  display_order = 2
WHERE plan_key = 'growth';

UPDATE plans_master SET
  plan_name = 'Enterprise',
  description = 'All 48 modules. Unlimited scale, full feature access.',
  monthly_price_per_user = 7500,
  yearly_price_per_user = 6750,
  max_users = 1000,
  display_order = 3
WHERE plan_key = 'enterprise';

-- 2) Reset and rebuild addons_master with full catalog
DELETE FROM addons_master;

INSERT INTO addons_master (addon_key, addon_name, description, category, price_per_user, currency, module_keys, sidebar_groups, trial_included, is_active, display_order, icon) VALUES
-- Sales & CRM Advanced
('prospect_hub', 'Prospect Hub', 'AI Prospecting, Import, Integrations, Pipeline', 'sales', 800, 'INR', ARRAY['prospects','ai_prospecting','prospect_pipeline'], ARRAY['Sales'], true, true, 1, 'Target'),
('lead_management_advanced', 'Lead Management Advanced', 'Scoring, MQL→SQL, Governance', 'sales', 700, 'INR', ARRAY['lead_scoring','lead_governance','mql_sql'], ARRAY['Sales'], true, true, 2, 'TrendingUp'),
('deal_management', 'Deal Management', 'Pipeline, Sub-Deals, Revenue Calc', 'sales', 900, 'INR', ARRAY['deals','sub_deals','revenue_calc'], ARRAY['Sales'], true, true, 3, 'Briefcase'),
('sales_forecasting', 'Sales Forecasting', 'Revenue Prediction, Variance Tracking', 'sales', 600, 'INR', ARRAY['sales_forecasting','forecast_variance'], ARRAY['Sales'], false, true, 4, 'LineChart'),
('targets_leaderboard', 'Targets & Leaderboard', 'Targets, Performance, Incentives', 'sales', 700, 'INR', ARRAY['targets','leaderboard','incentives'], ARRAY['Sales'], false, true, 5, 'Trophy'),

-- AI & Automation
('ai_suite', 'AI Suite', 'AI Insights, Pricing, Lead Intelligence', 'intelligence', 1200, 'INR', ARRAY['ai_insights','ai_pricing','ai_lead_intelligence','ai_prospecting','ai_proposals'], ARRAY['Intelligence'], true, true, 10, 'Sparkles'),
('automation_engine', 'Automation Engine', 'Workflow Builder (Trigger → Action)', 'automation', 800, 'INR', ARRAY['automations','workflow_builder','sla_engine'], ARRAY['Automation'], true, true, 11, 'Zap'),

-- Marketing & Communication
('marketing_hub', 'Marketing Hub', 'Campaigns, Email Drip, Content', 'marketing', 700, 'INR', ARRAY['marketing','campaigns','email_drip','content_marketing'], ARRAY['Marketing'], true, true, 20, 'Megaphone'),
('email_system', 'Email System', 'Email Builder, Templates, Domain Setup', 'communication', 500, 'INR', ARRAY['email_builder','email_templates','domain_setup','email_integration'], ARRAY['Communication'], false, true, 21, 'Mail'),
('communication_suite', 'Communication', 'WhatsApp, SMS, Notifications', 'communication', 500, 'INR', ARRAY['whatsapp','sms','notifications','telephony','advanced_chat'], ARRAY['Communication'], false, true, 22, 'MessageSquare'),

-- Finance & Billing
('billing_invoicing', 'Billing & Invoicing', 'Invoice, Recurring Billing, Tax', 'finance', 700, 'INR', ARRAY['invoices','recurring_billing','tax_management','billing'], ARRAY['Finance'], false, true, 30, 'Receipt'),

-- Procurement
('purchase_management', 'Purchase Management', 'PR, PO, Vendor, GRN', 'procurement', 800, 'INR', ARRAY['purchase','vendors','grn','purchase_orders'], ARRAY['Purchase'], false, true, 40, 'ShoppingCart'),

-- AMC
('amc_module', 'AMC Module', 'Contracts, Renewals, Lifecycle', 'service', 500, 'INR', ARRAY['amc','amc_renewals','contracts'], ARRAY['Service'], false, true, 50, 'FileCheck'),

-- HR & Recruitment
('hr_ats', 'HR & ATS', 'Hiring Pipeline, Resume Parser, Offer Letters', 'hr', 900, 'INR', ARRAY['hr','recruitment','ats','offer_letters','resume_parser'], ARRAY['HR & People'], false, true, 60, 'Users'),

-- Projects & Productivity
('project_management', 'Project Management', 'Agile Projects, Sprint, Tasks', 'projects', 800, 'INR', ARRAY['projects','sprints','epics','agile','delivery'], ARRAY['Projects'], false, true, 70, 'Kanban'),
('time_tracking', 'Time Tracking', 'Productivity, Utilization Reports', 'projects', 500, 'INR', ARRAY['time_tracking','utilization_reports'], ARRAY['Time Tracker'], false, true, 71, 'Clock'),

-- IT Operations
('it_asset_management', 'IT Asset Management', 'Assets, Monitoring, Agents', 'it_ops', 700, 'INR', ARRAY['it_dashboard','assets','it_operations','monitoring','agents'], ARRAY['IT & Assets'], false, true, 80, 'Server'),

-- Documentation
('document_management', 'Document Management', 'Storage, Versioning, Sharing', 'productivity', 400, 'INR', ARRAY['documents','document_versioning','document_sharing'], ARRAY['Documents'], false, true, 90, 'FolderOpen'),

-- Reports & Analytics
('analytics_suite', 'Analytics Suite', 'Dashboards, Reports, Insights', 'analytics', 600, 'INR', ARRAY['reports','analytics','dashboards','board_dashboard'], ARRAY['Analytics'], false, true, 100, 'BarChart3'),

-- Integrations
('integrations_hub', 'Integrations Hub', 'APIs, Third-party integrations', 'integration', 600, 'INR', ARRAY['integrations','api_access','third_party_integrations'], ARRAY['Integrations'], false, true, 110, 'Plug'),

-- Security & Compliance
('security_layer', 'Security Layer', 'RBAC, Audit Logs, Compliance', 'security', 500, 'INR', ARRAY['rbac','audit_logs','compliance','security','data_management','backup'], ARRAY['Security'], false, true, 120, 'Shield'),

-- Admin & SaaS
('admin_panel', 'Admin Panel', 'Roles, Org Setup, Configurations', 'admin', 500, 'INR', ARRAY['admin','org_setup','configurations','roles_management'], ARRAY['Admin'], true, true, 130, 'Settings'),
('saas_management', 'SaaS Management', 'Subscription, Tenant Control', 'admin', 700, 'INR', ARRAY['subscription_management','tenant_control','saas_admin'], ARRAY['Admin'], false, true, 131, 'Layers'),

-- Support & Mobility
('support_system', 'Support System', 'Ticketing, SLA', 'support', 500, 'INR', ARRAY['support','tickets','sla','itil'], ARRAY['Support'], false, true, 140, 'LifeBuoy'),
('mobile_pwa', 'Mobile PWA', 'Mobile Interface, Offline Mode', 'mobility', 400, 'INR', ARRAY['mobile_pwa','offline_mode'], ARRAY['Mobile'], false, true, 141, 'Smartphone');

-- 3) Rebuild plan_features_master to match the new module catalog
DELETE FROM plan_feature_mapping;
DELETE FROM plan_features_master;

INSERT INTO plan_features_master (feature_key, feature_name, module_key, category, description, is_core_feature, display_order) VALUES
-- Core features (always-on for every plan)
('leads_basic', 'Leads (Basic)', 'leads', 'core', 'Basic lead capture and management', true, 1),
('contacts', 'Contacts', 'contacts', 'core', 'Contact directory', true, 2),
('basic_dashboard', 'Basic Dashboard', 'dashboard', 'core', 'Personal dashboard', true, 3),
('tasks', 'Tasks', 'tasks', 'core', 'Task management', true, 4),
('notes', 'Notes', 'notes', 'core', 'Notes and comments', true, 5),

-- Sales advanced
('prospect_hub', 'Prospect Hub', 'prospects', 'sales', 'AI Prospecting & pipeline', false, 10),
('lead_management_advanced', 'Lead Management Advanced', 'leads', 'sales', 'Scoring, MQL→SQL', false, 11),
('deal_management', 'Deal Management', 'deals', 'sales', 'Deals + sub-deals', false, 12),
('sales_forecasting', 'Sales Forecasting', 'sales_forecasting', 'sales', 'Revenue prediction', false, 13),
('targets_leaderboard', 'Targets & Leaderboard', 'targets', 'sales', 'Targets and incentives', false, 14),

-- AI / Automation
('ai_suite', 'AI Suite', 'ai_insights', 'ai', 'AI insights & intelligence', false, 20),
('automation_engine', 'Automation Engine', 'automations', 'automation', 'Workflow builder', false, 21),

-- Marketing / Comms
('marketing_hub', 'Marketing Hub', 'marketing', 'marketing', 'Campaigns and content', false, 30),
('email_system', 'Email System', 'email_builder', 'communication', 'Email builder & templates', false, 31),
('communication', 'Communication', 'whatsapp', 'communication', 'WhatsApp / SMS / Notifications', false, 32),

-- Finance & ops
('billing_invoicing', 'Billing & Invoicing', 'invoices', 'finance', 'Invoices and billing', false, 40),
('purchase_management', 'Purchase Management', 'purchase', 'procurement', 'PR/PO/GRN', false, 41),
('amc_module', 'AMC Module', 'amc', 'service', 'AMC contracts', false, 42),

-- HR
('hr_ats', 'HR & ATS', 'hr', 'hr', 'Hiring & recruitment', false, 50),

-- Projects
('project_management', 'Project Management', 'projects', 'projects', 'Agile projects', false, 60),
('time_tracking', 'Time Tracking', 'time_tracking', 'projects', 'Productivity tracking', false, 61),

-- IT / Docs
('it_asset_management', 'IT Asset Management', 'assets', 'it_ops', 'Assets & monitoring', false, 70),
('document_management', 'Document Management', 'documents', 'productivity', 'Document storage', false, 71),

-- Analytics / Integrations / Security
('analytics_suite', 'Analytics Suite', 'reports', 'analytics', 'Reports & dashboards', false, 80),
('integrations_hub', 'Integrations Hub', 'integrations', 'integration', 'Third-party integrations', false, 81),
('security_layer', 'Security Layer', 'security', 'security', 'RBAC & audit logs', false, 82),

-- Admin
('admin_panel', 'Admin Panel', 'admin', 'admin', 'Org setup & roles', false, 90),
('saas_management', 'SaaS Management', 'saas_admin', 'admin', 'Subscription & tenant control', false, 91),

-- Support / Mobile
('support_system', 'Support System', 'support', 'support', 'Ticketing & SLA', false, 100),
('mobile_pwa', 'Mobile PWA', 'mobile_pwa', 'mobility', 'Mobile interface', false, 101);

-- 4) Rebuild plan_feature_mapping per the bundles
DO $$
DECLARE
  starter_id uuid;
  growth_id uuid;
  ent_id uuid;
  f RECORD;
BEGIN
  SELECT id INTO starter_id FROM plans_master WHERE plan_key='starter';
  SELECT id INTO growth_id  FROM plans_master WHERE plan_key='growth';
  SELECT id INTO ent_id     FROM plans_master WHERE plan_key='enterprise';

  -- Core plan: only core features
  FOR f IN SELECT id, feature_key FROM plan_features_master WHERE is_core_feature = true LOOP
    INSERT INTO plan_feature_mapping (plan_id, feature_id, is_enabled) VALUES (starter_id, f.id, true);
  END LOOP;

  -- Professional: core + sales + ai + automation + marketing + email + comms + analytics + security
  FOR f IN
    SELECT id FROM plan_features_master
    WHERE is_core_feature = true
       OR feature_key IN (
         'prospect_hub','lead_management_advanced','deal_management','sales_forecasting','targets_leaderboard',
         'ai_suite','automation_engine',
         'marketing_hub','email_system','communication',
         'analytics_suite','security_layer','admin_panel'
       )
  LOOP
    INSERT INTO plan_feature_mapping (plan_id, feature_id, is_enabled) VALUES (growth_id, f.id, true);
  END LOOP;

  -- Enterprise: ALL features enabled
  FOR f IN SELECT id FROM plan_features_master LOOP
    INSERT INTO plan_feature_mapping (plan_id, feature_id, is_enabled) VALUES (ent_id, f.id, true);
  END LOOP;
END $$;
