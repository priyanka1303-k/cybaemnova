
-- Add email tracking columns to prospects
ALTER TABLE public.prospects
  ADD COLUMN IF NOT EXISTS intro_email_sent boolean DEFAULT false,
  ADD COLUMN IF NOT EXISTS intro_email_sent_at timestamptz;

-- Create automation settings table
CREATE TABLE public.prospect_automation_settings (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id uuid NOT NULL,
  is_enabled boolean DEFAULT false,
  auto_assign_enabled boolean DEFAULT true,
  default_assignee_id uuid,
  auto_email_enabled boolean DEFAULT true,
  email_subject text DEFAULT 'Introduction – {{company_name}}',
  email_body text DEFAULT E'Hi {{name}},\n\nThank you for connecting with us.\n\nWe are {{company_name}}, providing IT services including digital marketing, cloud, cybersecurity, and more.\n\nLooking forward to working with you.\n\nRegards,\n{{company_name}} Team',
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now(),
  UNIQUE(tenant_id)
);

ALTER TABLE public.prospect_automation_settings ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view own tenant automation settings"
  ON public.prospect_automation_settings FOR SELECT
  TO authenticated
  USING (tenant_id = (SELECT p.tenant_id::uuid FROM profiles p WHERE p.id = auth.uid()));

CREATE POLICY "Users can insert own tenant automation settings"
  ON public.prospect_automation_settings FOR INSERT
  TO authenticated
  WITH CHECK (tenant_id = (SELECT p.tenant_id::uuid FROM profiles p WHERE p.id = auth.uid()));

CREATE POLICY "Users can update own tenant automation settings"
  ON public.prospect_automation_settings FOR UPDATE
  TO authenticated
  USING (tenant_id = (SELECT p.tenant_id::uuid FROM profiles p WHERE p.id = auth.uid()));

CREATE INDEX idx_prospect_automation_tenant ON public.prospect_automation_settings(tenant_id);

CREATE TRIGGER update_prospect_automation_settings_updated_at
  BEFORE UPDATE ON public.prospect_automation_settings
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();
