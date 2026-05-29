-- Per-tenant Smart Data Capture settings & OCR usage tracking

CREATE TABLE IF NOT EXISTS public.data_capture_settings (
  tenant_id UUID PRIMARY KEY,
  is_enabled BOOLEAN NOT NULL DEFAULT true,
  monthly_quota INTEGER NOT NULL DEFAULT 500,
  auto_approve_threshold INTEGER NOT NULL DEFAULT 90,
  require_geo BOOLEAN NOT NULL DEFAULT false,
  enabled_doc_types TEXT[] NOT NULL DEFAULT ARRAY['business_card','invoice','resume','visitor_form','customer_form','other'],
  updated_by UUID,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.data_capture_settings TO authenticated;
GRANT ALL ON public.data_capture_settings TO service_role;

ALTER TABLE public.data_capture_settings ENABLE ROW LEVEL SECURITY;

CREATE POLICY "dcs_select_tenant" ON public.data_capture_settings
  FOR SELECT TO authenticated
  USING (tenant_id IN (SELECT tenant_id FROM public.tenant_memberships WHERE user_id = auth.uid()));

CREATE POLICY "dcs_upsert_admin" ON public.data_capture_settings
  FOR INSERT TO authenticated
  WITH CHECK (
    tenant_id IN (SELECT tenant_id FROM public.tenant_memberships WHERE user_id = auth.uid())
    AND (public.has_role(auth.uid(), 'admin'::app_role) OR public.has_role(auth.uid(), 'super_admin'::app_role))
  );

CREATE POLICY "dcs_update_admin" ON public.data_capture_settings
  FOR UPDATE TO authenticated
  USING (
    tenant_id IN (SELECT tenant_id FROM public.tenant_memberships WHERE user_id = auth.uid())
    AND (public.has_role(auth.uid(), 'admin'::app_role) OR public.has_role(auth.uid(), 'super_admin'::app_role))
  );

CREATE TRIGGER trg_dcs_updated_at
  BEFORE UPDATE ON public.data_capture_settings
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();


CREATE TABLE IF NOT EXISTS public.data_capture_usage (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID NOT NULL,
  upload_id UUID REFERENCES public.data_capture_uploads(id) ON DELETE SET NULL,
  user_id UUID NOT NULL,
  doc_type public.data_capture_doc_type NOT NULL DEFAULT 'other',
  model TEXT NOT NULL DEFAULT 'google/gemini-2.5-flash',
  success BOOLEAN NOT NULL DEFAULT true,
  error TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_dcus_tenant_time ON public.data_capture_usage(tenant_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_dcus_upload ON public.data_capture_usage(upload_id);

GRANT SELECT, INSERT ON public.data_capture_usage TO authenticated;
GRANT ALL ON public.data_capture_usage TO service_role;

ALTER TABLE public.data_capture_usage ENABLE ROW LEVEL SECURITY;

CREATE POLICY "dcus_select_tenant" ON public.data_capture_usage
  FOR SELECT TO authenticated
  USING (tenant_id IN (SELECT tenant_id FROM public.tenant_memberships WHERE user_id = auth.uid()));

CREATE POLICY "dcus_insert_self" ON public.data_capture_usage
  FOR INSERT TO authenticated
  WITH CHECK (
    user_id = auth.uid()
    AND tenant_id IN (SELECT tenant_id FROM public.tenant_memberships WHERE user_id = auth.uid())
  );

-- Convenience function: current month OCR call count for a tenant
CREATE OR REPLACE FUNCTION public.data_capture_month_usage(_tenant_id UUID)
RETURNS INTEGER
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT COUNT(*)::int
  FROM public.data_capture_usage
  WHERE tenant_id = _tenant_id
    AND success = true
    AND created_at >= date_trunc('month', now());
$$;
