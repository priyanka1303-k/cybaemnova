-- Add new lead sources for LinkedIn and Website
ALTER TYPE public.lead_source ADD VALUE IF NOT EXISTS 'linkedin';
ALTER TYPE public.lead_source ADD VALUE IF NOT EXISTS 'website';
ALTER TYPE public.lead_source ADD VALUE IF NOT EXISTS 'custom_api';

-- Add lead integration settings table for detailed configuration
CREATE TABLE IF NOT EXISTS public.lead_integration_settings (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  integration_name TEXT NOT NULL UNIQUE,
  display_name TEXT NOT NULL,
  is_enabled BOOLEAN DEFAULT false,
  oauth_access_token TEXT,
  oauth_refresh_token TEXT,
  oauth_expires_at TIMESTAMPTZ,
  webhook_secret TEXT DEFAULT encode(gen_random_bytes(32), 'hex'),
  api_key TEXT,
  account_id TEXT,
  form_ids TEXT[] DEFAULT '{}',
  settings JSONB DEFAULT '{}',
  connection_status TEXT DEFAULT 'not_connected',
  last_sync_at TIMESTAMPTZ,
  last_sync_status TEXT,
  error_message TEXT,
  created_at TIMESTAMPTZ DEFAULT now() NOT NULL,
  updated_at TIMESTAMPTZ DEFAULT now() NOT NULL
);

-- Add campaign tracking fields to leads table
ALTER TABLE public.leads ADD COLUMN IF NOT EXISTS campaign_name TEXT;
ALTER TABLE public.leads ADD COLUMN IF NOT EXISTS ad_name TEXT;
ALTER TABLE public.leads ADD COLUMN IF NOT EXISTS raw_source_payload JSONB;
ALTER TABLE public.leads ADD COLUMN IF NOT EXISTS external_lead_id TEXT;

-- Create lead sync logs table
CREATE TABLE IF NOT EXISTS public.lead_sync_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  integration_name TEXT NOT NULL,
  action TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'pending',
  lead_id UUID REFERENCES public.leads(id) ON DELETE SET NULL,
  external_lead_id TEXT,
  request_payload JSONB,
  response_payload JSONB,
  error_message TEXT,
  is_duplicate BOOLEAN DEFAULT false,
  created_at TIMESTAMPTZ DEFAULT now() NOT NULL
);

-- Enable RLS
ALTER TABLE public.lead_integration_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.lead_sync_logs ENABLE ROW LEVEL SECURITY;

-- RLS policies for lead_integration_settings
CREATE POLICY "Admin can manage lead integration settings" 
ON public.lead_integration_settings FOR ALL
USING (has_role(auth.uid(), 'admin'));

CREATE POLICY "System can read lead integration settings"
ON public.lead_integration_settings FOR SELECT
USING (true);

-- RLS policies for lead_sync_logs
CREATE POLICY "Admin can view lead sync logs"
ON public.lead_sync_logs FOR SELECT
USING (has_role(auth.uid(), 'admin'));

CREATE POLICY "System can manage lead sync logs"
ON public.lead_sync_logs FOR ALL
USING (true);

-- Insert default lead integration settings
INSERT INTO public.lead_integration_settings (integration_name, display_name, settings) VALUES
('meta', 'Meta Ads (Facebook/Instagram)', '{"ad_accounts": [], "lead_forms": []}'::jsonb),
('google_ads', 'Google Ads Lead Forms', '{"accounts": [], "forms": []}'::jsonb),
('linkedin', 'LinkedIn Lead Gen Forms', '{"accounts": [], "forms": []}'::jsonb),
('website', 'Website Forms', '{"allowed_origins": [], "require_captcha": false}'::jsonb),
('custom_api', 'Custom / Manual API', '{"allowed_ips": []}'::jsonb)
ON CONFLICT (integration_name) DO NOTHING;

-- Create trigger for updated_at
CREATE TRIGGER update_lead_integration_settings_updated_at 
BEFORE UPDATE ON public.lead_integration_settings 
FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- Create index for faster lead sync log queries
CREATE INDEX IF NOT EXISTS idx_lead_sync_logs_integration ON public.lead_sync_logs(integration_name);
CREATE INDEX IF NOT EXISTS idx_lead_sync_logs_created_at ON public.lead_sync_logs(created_at DESC);