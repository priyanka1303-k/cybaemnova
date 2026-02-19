
-- ============================================================
-- INTEGRATION MANAGEMENT SYSTEM MIGRATION
-- ============================================================

-- 1. Global Integration Master Registry (no tenant_id - global catalog)
CREATE TABLE IF NOT EXISTS public.integrations_master (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  slug TEXT NOT NULL UNIQUE,
  category TEXT NOT NULL CHECK (category IN ('billing', 'communication', 'marketing', 'storage', 'ai_enrichment', 'analytics')),
  auth_type TEXT NOT NULL CHECK (auth_type IN ('api_key', 'oauth2', 'webhook', 'smtp')),
  description TEXT,
  logo_url TEXT,
  docs_url TEXT,
  is_active BOOLEAN DEFAULT true,
  required_plan TEXT DEFAULT 'starter' CHECK (required_plan IN ('starter', 'growth', 'enterprise')),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- 2. Per-Tenant Integration Configuration
CREATE TABLE IF NOT EXISTS public.tenant_integrations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID NOT NULL,
  integration_id UUID NOT NULL REFERENCES public.integrations_master(id) ON DELETE CASCADE,
  credentials JSONB DEFAULT '{}',
  refresh_token TEXT,
  access_token TEXT,
  token_expiry TIMESTAMP WITH TIME ZONE,
  is_enabled BOOLEAN DEFAULT false,
  connection_status TEXT DEFAULT 'disconnected' CHECK (connection_status IN ('connected', 'disconnected', 'error', 'pending')),
  last_synced_at TIMESTAMP WITH TIME ZONE,
  error_message TEXT,
  sync_frequency TEXT DEFAULT 'manual' CHECK (sync_frequency IN ('manual', 'hourly', 'daily', 'realtime')),
  webhook_url TEXT,
  created_by UUID,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  UNIQUE(tenant_id, integration_id)
);

-- 3. Integration Activity Logs
CREATE TABLE IF NOT EXISTS public.integration_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID NOT NULL,
  integration_id UUID REFERENCES public.integrations_master(id) ON DELETE SET NULL,
  tenant_integration_id UUID REFERENCES public.tenant_integrations(id) ON DELETE SET NULL,
  event_type TEXT NOT NULL CHECK (event_type IN ('sync', 'webhook', 'error', 'push', 'pull', 'connect', 'disconnect', 'test', 'refresh')),
  entity_type TEXT,
  entity_id UUID,
  request_payload JSONB,
  response_payload JSONB,
  status TEXT NOT NULL CHECK (status IN ('success', 'failed', 'pending', 'retrying')),
  error_message TEXT,
  duration_ms INTEGER,
  ip_address TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- ============================================================
-- INDEXES
-- ============================================================
CREATE INDEX IF NOT EXISTS idx_tenant_integrations_tenant ON public.tenant_integrations(tenant_id);
CREATE INDEX IF NOT EXISTS idx_tenant_integrations_enabled ON public.tenant_integrations(tenant_id, is_enabled);
CREATE INDEX IF NOT EXISTS idx_tenant_integrations_status ON public.tenant_integrations(tenant_id, connection_status);

CREATE INDEX IF NOT EXISTS idx_integration_logs_tenant ON public.integration_logs(tenant_id);
CREATE INDEX IF NOT EXISTS idx_integration_logs_tenant_int ON public.integration_logs(tenant_id, integration_id);
CREATE INDEX IF NOT EXISTS idx_integration_logs_status ON public.integration_logs(tenant_id, status);
CREATE INDEX IF NOT EXISTS idx_integration_logs_created ON public.integration_logs(tenant_id, created_at DESC);

-- ============================================================
-- RLS POLICIES
-- ============================================================

-- integrations_master: publicly readable, no tenant isolation needed
ALTER TABLE public.integrations_master ENABLE ROW LEVEL SECURITY;

CREATE POLICY "integrations_master_select" ON public.integrations_master
  FOR SELECT TO authenticated USING (true);

-- tenant_integrations: strict tenant isolation
ALTER TABLE public.tenant_integrations ENABLE ROW LEVEL SECURITY;

CREATE POLICY "tenant_integrations_select" ON public.tenant_integrations
  FOR SELECT TO authenticated
  USING (tenant_id = (SELECT tenant_id FROM public.profiles WHERE id = auth.uid() LIMIT 1));

CREATE POLICY "tenant_integrations_insert" ON public.tenant_integrations
  FOR INSERT TO authenticated
  WITH CHECK (tenant_id = (SELECT tenant_id FROM public.profiles WHERE id = auth.uid() LIMIT 1));

CREATE POLICY "tenant_integrations_update" ON public.tenant_integrations
  FOR UPDATE TO authenticated
  USING (tenant_id = (SELECT tenant_id FROM public.profiles WHERE id = auth.uid() LIMIT 1));

CREATE POLICY "tenant_integrations_delete" ON public.tenant_integrations
  FOR DELETE TO authenticated
  USING (tenant_id = (SELECT tenant_id FROM public.profiles WHERE id = auth.uid() LIMIT 1));

-- integration_logs: strict tenant isolation
ALTER TABLE public.integration_logs ENABLE ROW LEVEL SECURITY;

CREATE POLICY "integration_logs_select" ON public.integration_logs
  FOR SELECT TO authenticated
  USING (tenant_id = (SELECT tenant_id FROM public.profiles WHERE id = auth.uid() LIMIT 1));

CREATE POLICY "integration_logs_insert" ON public.integration_logs
  FOR INSERT TO authenticated
  WITH CHECK (tenant_id = (SELECT tenant_id FROM public.profiles WHERE id = auth.uid() LIMIT 1));

-- ============================================================
-- SEED INTEGRATIONS MASTER DATA
-- ============================================================

INSERT INTO public.integrations_master (name, slug, category, auth_type, description, required_plan) VALUES
-- Billing & Accounting
('Zoho Books', 'zoho_books', 'billing', 'oauth2', 'Sync invoices, payments and clients with Zoho Books', 'starter'),
('QuickBooks', 'quickbooks', 'billing', 'oauth2', 'Bidirectional sync with QuickBooks Online accounting', 'growth'),
('Razorpay', 'razorpay', 'billing', 'api_key', 'Accept payments and sync payment status via Razorpay', 'starter'),
('Stripe', 'stripe', 'billing', 'api_key', 'Payment processing and invoice sync via Stripe', 'starter'),
('PayPal', 'paypal', 'billing', 'api_key', 'PayPal payment gateway integration', 'starter'),
('Tally', 'tally', 'billing', 'api_key', 'Sync with Tally ERP for Indian accounting', 'growth'),
-- Communication
('Gmail', 'gmail', 'communication', 'oauth2', 'Track email opens, clicks and sync sent emails', 'starter'),
('Outlook', 'outlook', 'communication', 'oauth2', 'Microsoft Outlook email tracking and sync', 'starter'),
('SMTP', 'smtp', 'communication', 'smtp', 'Custom SMTP server for outbound email delivery', 'starter'),
('Twilio', 'twilio', 'communication', 'api_key', 'SMS, voice calls and WhatsApp via Twilio', 'growth'),
('WhatsApp Business', 'whatsapp_business', 'communication', 'api_key', 'WhatsApp Business API for automated messaging', 'growth'),
('Google Meet', 'google_meet', 'communication', 'oauth2', 'Schedule and sync Google Meet meetings', 'growth'),
('Zoom', 'zoom', 'communication', 'oauth2', 'Zoom meeting creation and call logging', 'growth'),
-- Marketing & Ads
('Meta Ads', 'meta_ads', 'marketing', 'api_key', 'Import leads from Facebook & Instagram Ads automatically', 'starter'),
('Google Ads', 'google_ads', 'marketing', 'oauth2', 'Sync leads and track campaign ROI from Google Ads', 'starter'),
('LinkedIn Ads', 'linkedin_ads', 'marketing', 'api_key', 'LinkedIn lead gen form integration and ad attribution', 'growth'),
-- Storage
('AWS S3', 'aws_s3', 'storage', 'api_key', 'Store documents and backups securely in Amazon S3', 'growth'),
('Google Drive', 'google_drive', 'storage', 'oauth2', 'Sync documents and files to Google Drive', 'growth'),
('Dropbox', 'dropbox', 'storage', 'oauth2', 'Document storage and sharing via Dropbox', 'enterprise'),
('Azure Blob', 'azure_blob', 'storage', 'api_key', 'Enterprise document storage via Azure Blob Storage', 'enterprise'),
-- AI & Enrichment
('Apollo.io', 'apollo', 'ai_enrichment', 'api_key', 'B2B prospect enrichment with Apollo contact database', 'growth'),
('Clearbit', 'clearbit', 'ai_enrichment', 'api_key', 'Real-time company and contact data enrichment', 'growth'),
('Hunter.io', 'hunter', 'ai_enrichment', 'api_key', 'Find and verify professional email addresses', 'growth'),
('BuiltWith', 'builtwith', 'ai_enrichment', 'api_key', 'Detect tech stack and technology usage signals', 'enterprise'),
('Crunchbase', 'crunchbase', 'ai_enrichment', 'api_key', 'Company funding, team and growth data enrichment', 'enterprise'),
-- Analytics
('Google Analytics', 'google_analytics', 'analytics', 'oauth2', 'Website traffic and conversion funnel from GA4', 'growth'),
('Power BI', 'power_bi', 'analytics', 'api_key', 'Push CRM data to Power BI dashboards', 'enterprise'),
('Webhook Export', 'webhook_export', 'analytics', 'webhook', 'Export CRM events to any endpoint via webhook', 'starter')
ON CONFLICT (slug) DO NOTHING;

-- ============================================================
-- UPDATED_AT TRIGGER
-- ============================================================
CREATE OR REPLACE FUNCTION public.update_tenant_integrations_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SET search_path = public;

CREATE TRIGGER update_tenant_integrations_updated_at
  BEFORE UPDATE ON public.tenant_integrations
  FOR EACH ROW EXECUTE FUNCTION public.update_tenant_integrations_updated_at();
