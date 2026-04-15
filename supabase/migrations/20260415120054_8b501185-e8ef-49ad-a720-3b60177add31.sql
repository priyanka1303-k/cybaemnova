
-- Industry content templates for email personalization
CREATE TABLE public.industry_content_templates (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  tenant_id UUID NOT NULL,
  industry_key TEXT NOT NULL,
  industry_label TEXT NOT NULL,
  intro_text TEXT NOT NULL DEFAULT '',
  services_text TEXT NOT NULL DEFAULT '',
  cta_text TEXT NOT NULL DEFAULT '',
  is_active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE(tenant_id, industry_key)
);

ALTER TABLE public.industry_content_templates ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Tenant members can view industry templates"
  ON public.industry_content_templates FOR SELECT
  TO authenticated
  USING (tenant_id IN (SELECT tenant_id FROM public.profiles WHERE id = auth.uid()));

CREATE POLICY "Tenant members can insert industry templates"
  ON public.industry_content_templates FOR INSERT
  TO authenticated
  WITH CHECK (tenant_id IN (SELECT tenant_id FROM public.profiles WHERE id = auth.uid()));

CREATE POLICY "Tenant members can update industry templates"
  ON public.industry_content_templates FOR UPDATE
  TO authenticated
  USING (tenant_id IN (SELECT tenant_id FROM public.profiles WHERE id = auth.uid()));

CREATE POLICY "Tenant members can delete industry templates"
  ON public.industry_content_templates FOR DELETE
  TO authenticated
  USING (tenant_id IN (SELECT tenant_id FROM public.profiles WHERE id = auth.uid()));

CREATE TRIGGER update_industry_content_templates_updated_at
  BEFORE UPDATE ON public.industry_content_templates
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();

-- Add columns to prospect_automation_settings
ALTER TABLE public.prospect_automation_settings
  ADD COLUMN IF NOT EXISTS industry_personalization_enabled BOOLEAN DEFAULT false,
  ADD COLUMN IF NOT EXISTS default_signature_id UUID DEFAULT NULL,
  ADD COLUMN IF NOT EXISTS ai_enhancement_enabled BOOLEAN DEFAULT false;

-- Seed default industry content templates (will be per-tenant, inserted via UI)
