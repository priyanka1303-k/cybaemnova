-- Add new infrastructure agreement type values to the enum
ALTER TYPE agreement_type ADD VALUE IF NOT EXISTS 'amc_computer';
ALTER TYPE agreement_type ADD VALUE IF NOT EXISTS 'amc_network';
ALTER TYPE agreement_type ADD VALUE IF NOT EXISTS 'amc_server_cloud';

-- Junction table linking agreements to assets (existing IT assets) and/or inline asset rows
CREATE TABLE IF NOT EXISTS public.agreement_assets (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  tenant_id UUID NOT NULL,
  agreement_id UUID NOT NULL REFERENCES public.agreements(id) ON DELETE CASCADE,
  -- Optional link to managed asset row in public.assets
  asset_id UUID REFERENCES public.assets(id) ON DELETE SET NULL,
  -- Inline asset details (used when asset_id is null OR to override)
  asset_name TEXT NOT NULL,
  asset_type TEXT,            -- desktop / laptop / server / network_device / cloud_instance
  serial_number TEXT,
  configuration TEXT,
  location TEXT,
  assigned_user TEXT,
  quantity INTEGER NOT NULL DEFAULT 1,
  -- AMC coverage
  coverage_type TEXT,         -- onsite / remote / hybrid
  coverage_scope TEXT[],      -- {hardware, software, network, security}
  unit_price NUMERIC(14,2) DEFAULT 0,
  notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_agreement_assets_agreement ON public.agreement_assets(agreement_id);
CREATE INDEX IF NOT EXISTS idx_agreement_assets_asset ON public.agreement_assets(asset_id);
CREATE INDEX IF NOT EXISTS idx_agreement_assets_tenant ON public.agreement_assets(tenant_id);

ALTER TABLE public.agreement_assets ENABLE ROW LEVEL SECURITY;

-- Read: any tenant member can view assets attached to their tenant's agreements
CREATE POLICY "agreement_assets_tenant_select"
  ON public.agreement_assets
  FOR SELECT
  TO authenticated
  USING (tenant_id = public.get_user_tenant_id(auth.uid()));

-- Mutations restricted to roles who manage agreements (admin / legal / tenant_admin / founder / super_admin)
CREATE POLICY "agreement_assets_manage_insert"
  ON public.agreement_assets
  FOR INSERT
  TO authenticated
  WITH CHECK (
    tenant_id = public.get_user_tenant_id(auth.uid())
    AND (
      public.has_role(auth.uid(), 'admin'::app_role)
      OR public.has_role(auth.uid(), 'legal'::app_role)
      OR public.has_role(auth.uid(), 'tenant_admin'::app_role)
      OR public.has_role(auth.uid(), 'founder'::app_role)
      OR public.has_role(auth.uid(), 'super_admin'::app_role)
    )
  );

CREATE POLICY "agreement_assets_manage_update"
  ON public.agreement_assets
  FOR UPDATE
  TO authenticated
  USING (
    tenant_id = public.get_user_tenant_id(auth.uid())
    AND (
      public.has_role(auth.uid(), 'admin'::app_role)
      OR public.has_role(auth.uid(), 'legal'::app_role)
      OR public.has_role(auth.uid(), 'tenant_admin'::app_role)
      OR public.has_role(auth.uid(), 'founder'::app_role)
      OR public.has_role(auth.uid(), 'super_admin'::app_role)
    )
  );

CREATE POLICY "agreement_assets_manage_delete"
  ON public.agreement_assets
  FOR DELETE
  TO authenticated
  USING (
    tenant_id = public.get_user_tenant_id(auth.uid())
    AND (
      public.has_role(auth.uid(), 'admin'::app_role)
      OR public.has_role(auth.uid(), 'legal'::app_role)
      OR public.has_role(auth.uid(), 'tenant_admin'::app_role)
      OR public.has_role(auth.uid(), 'founder'::app_role)
      OR public.has_role(auth.uid(), 'super_admin'::app_role)
    )
  );

CREATE TRIGGER trg_agreement_assets_updated_at
  BEFORE UPDATE ON public.agreement_assets
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();