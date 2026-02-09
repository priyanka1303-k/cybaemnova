
-- ============================================
-- TENANT ADD-ONS / FEATURE FLAGS
-- ============================================

CREATE TABLE IF NOT EXISTS public.tenant_addons (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID NOT NULL REFERENCES public.tenants(id) ON DELETE CASCADE,
  addon_key TEXT NOT NULL,
  is_enabled BOOLEAN NOT NULL DEFAULT false,
  enabled_at TIMESTAMPTZ,
  disabled_at TIMESTAMPTZ,
  price_per_user NUMERIC NOT NULL DEFAULT 0,
  trial_included BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE(tenant_id, addon_key)
);

ALTER TABLE public.tenant_addons ENABLE ROW LEVEL SECURITY;

-- RLS: members can view, owners can manage
CREATE POLICY "Members can view addons"
ON public.tenant_addons FOR SELECT TO authenticated
USING (tenant_id = public.get_user_tenant_id(auth.uid()));

CREATE POLICY "Owners can insert addons"
ON public.tenant_addons FOR INSERT TO authenticated
WITH CHECK (public.is_tenant_owner(auth.uid(), tenant_id));

CREATE POLICY "Owners can update addons"
ON public.tenant_addons FOR UPDATE TO authenticated
USING (public.is_tenant_owner(auth.uid(), tenant_id));

CREATE POLICY "Owners can delete addons"
ON public.tenant_addons FOR DELETE TO authenticated
USING (public.is_tenant_owner(auth.uid(), tenant_id));

-- Trigger for updated_at
CREATE TRIGGER update_tenant_addons_updated_at
BEFORE UPDATE ON public.tenant_addons
FOR EACH ROW
EXECUTE FUNCTION public.update_updated_at_column();

-- ============================================
-- SECURITY DEFINER: Check if tenant has addon
-- ============================================
CREATE OR REPLACE FUNCTION public.tenant_has_addon(_tenant_id UUID, _addon_key TEXT)
RETURNS BOOLEAN
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.tenant_addons
    WHERE tenant_id = _tenant_id AND addon_key = _addon_key AND is_enabled = true
  );
$$;
