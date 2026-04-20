CREATE TABLE IF NOT EXISTS public.discovery_settings (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id uuid NOT NULL UNIQUE,
  auto_import boolean NOT NULL DEFAULT false,
  default_assignee uuid NULL,
  min_score_threshold integer NOT NULL DEFAULT 80 CHECK (min_score_threshold BETWEEN 0 AND 100),
  default_tags text[] NOT NULL DEFAULT ARRAY['Lead Discovery']::text[],
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.discovery_settings ENABLE ROW LEVEL SECURITY;

CREATE POLICY "tenant_select_discovery_settings" ON public.discovery_settings
  FOR SELECT TO authenticated USING (tenant_id = public.get_user_tenant_id());

CREATE POLICY "tenant_insert_discovery_settings" ON public.discovery_settings
  FOR INSERT TO authenticated WITH CHECK (tenant_id = public.get_user_tenant_id());

CREATE POLICY "tenant_update_discovery_settings" ON public.discovery_settings
  FOR UPDATE TO authenticated USING (tenant_id = public.get_user_tenant_id()) WITH CHECK (tenant_id = public.get_user_tenant_id());

CREATE TRIGGER trg_discovery_settings_updated_at
  BEFORE UPDATE ON public.discovery_settings
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();