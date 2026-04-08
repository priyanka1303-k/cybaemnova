
CREATE TABLE public.prospect_admin_settings (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  tenant_id UUID NOT NULL,
  keyword_mappings JSONB NOT NULL DEFAULT '{"seo,leads,marketing,advertising,social media,google ads,facebook ads":"Digital Marketing","server,it support,network,hardware,infrastructure":"IT Infrastructure","data breach,security audit,firewall,cybersecurity,compliance":"Cybersecurity","hiring,developer,recruitment,staffing,talent":"Staffing","software,crm,erp,automation,saas":"ERP/CRM","cloud,aws,azure,migration,hosting":"Cloud Services","web design,website,app development,mobile app":"Web & App Development"}'::jsonb,
  scoring_rules JSONB NOT NULL DEFAULT '{"requirement_posted":50,"hiring_signal":40,"running_ads":30,"weak_online_presence":20,"website_visit":10,"social_engagement":15,"form_submission":25}'::jsonb,
  intent_thresholds JSONB NOT NULL DEFAULT '{"hot":80,"warm":50,"cold":0}'::jsonb,
  auto_conversion_enabled BOOLEAN NOT NULL DEFAULT false,
  auto_conversion_threshold INTEGER NOT NULL DEFAULT 80,
  enabled_sources TEXT[] NOT NULL DEFAULT ARRAY['indiamart','justdial','sulekha','linkedin','job_portals'],
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE(tenant_id)
);

ALTER TABLE public.prospect_admin_settings ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view own tenant settings"
ON public.prospect_admin_settings FOR SELECT TO authenticated
USING (tenant_id = (SELECT p.tenant_id FROM public.profiles p WHERE p.id = auth.uid()));

CREATE POLICY "Users can insert own tenant settings"
ON public.prospect_admin_settings FOR INSERT TO authenticated
WITH CHECK (tenant_id = (SELECT p.tenant_id FROM public.profiles p WHERE p.id = auth.uid()));

CREATE POLICY "Users can update own tenant settings"
ON public.prospect_admin_settings FOR UPDATE TO authenticated
USING (tenant_id = (SELECT p.tenant_id FROM public.profiles p WHERE p.id = auth.uid()));

CREATE TRIGGER update_prospect_admin_settings_updated_at
BEFORE UPDATE ON public.prospect_admin_settings
FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
