
-- =========================================================
-- ITSM Phase 1: CMDB, Service Catalog, Maintenance Windows
-- =========================================================

-- Helper: timestamp updater (reuse if exists)
CREATE OR REPLACE FUNCTION public.itsm_set_updated_at()
RETURNS TRIGGER LANGUAGE plpgsql SET search_path = public AS $$
BEGIN NEW.updated_at = now(); RETURN NEW; END; $$;

-- Helper: is current user an IT/ops manager-or-above (uses existing has_role)
CREATE OR REPLACE FUNCTION public.is_itsm_manager(_user_id uuid)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.user_roles
    WHERE user_id = _user_id
      AND role::text IN ('admin','super_admin','tenant_admin','founder','it_manager','operations_manager')
  );
$$;

-- ---------------------------------------------------------
-- CMDB Configuration Items
-- ---------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.cmdb_configuration_items (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id uuid NOT NULL,
  name text NOT NULL,
  ci_type text NOT NULL CHECK (ci_type IN (
    'server','firewall','router','switch','cloud_resource','database',
    'application','endpoint','virtual_machine','saas_service','other'
  )),
  environment text NOT NULL DEFAULT 'production' CHECK (environment IN ('production','staging','development','dr','other')),
  criticality text NOT NULL DEFAULT 'medium' CHECK (criticality IN ('low','medium','high','critical')),
  lifecycle_status text NOT NULL DEFAULT 'in_service' CHECK (lifecycle_status IN ('planned','in_service','retired','decommissioned')),
  description text,
  ip_address text,
  hostname text,
  vendor text,
  model text,
  serial_number text,
  location text,
  asset_id uuid,
  owner_id uuid,
  metadata jsonb DEFAULT '{}'::jsonb,
  created_by uuid,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_cmdb_ci_tenant ON public.cmdb_configuration_items(tenant_id);
CREATE INDEX IF NOT EXISTS idx_cmdb_ci_type ON public.cmdb_configuration_items(tenant_id, ci_type);
CREATE INDEX IF NOT EXISTS idx_cmdb_ci_asset ON public.cmdb_configuration_items(asset_id);

ALTER TABLE public.cmdb_configuration_items ENABLE ROW LEVEL SECURITY;

CREATE POLICY cmdb_ci_select ON public.cmdb_configuration_items FOR SELECT TO authenticated
USING (tenant_id = public.get_user_tenant_id());
CREATE POLICY cmdb_ci_modify ON public.cmdb_configuration_items FOR ALL TO authenticated
USING (tenant_id = public.get_user_tenant_id() AND public.is_itsm_manager(auth.uid()))
WITH CHECK (tenant_id = public.get_user_tenant_id() AND public.is_itsm_manager(auth.uid()));

CREATE TRIGGER trg_cmdb_ci_updated BEFORE UPDATE ON public.cmdb_configuration_items
FOR EACH ROW EXECUTE FUNCTION public.itsm_set_updated_at();

-- ---------------------------------------------------------
-- CMDB Relationships
-- ---------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.cmdb_relationships (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id uuid NOT NULL,
  parent_ci_id uuid NOT NULL REFERENCES public.cmdb_configuration_items(id) ON DELETE CASCADE,
  child_ci_id uuid NOT NULL REFERENCES public.cmdb_configuration_items(id) ON DELETE CASCADE,
  relationship_type text NOT NULL DEFAULT 'depends_on' CHECK (relationship_type IN (
    'depends_on','hosted_on','runs_on','connects_to','member_of','contains'
  )),
  notes text,
  created_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT cmdb_rel_no_self CHECK (parent_ci_id <> child_ci_id),
  UNIQUE (parent_ci_id, child_ci_id, relationship_type)
);
CREATE INDEX IF NOT EXISTS idx_cmdb_rel_tenant ON public.cmdb_relationships(tenant_id);
CREATE INDEX IF NOT EXISTS idx_cmdb_rel_parent ON public.cmdb_relationships(parent_ci_id);
CREATE INDEX IF NOT EXISTS idx_cmdb_rel_child ON public.cmdb_relationships(child_ci_id);

ALTER TABLE public.cmdb_relationships ENABLE ROW LEVEL SECURITY;

CREATE POLICY cmdb_rel_select ON public.cmdb_relationships FOR SELECT TO authenticated
USING (tenant_id = public.get_user_tenant_id());
CREATE POLICY cmdb_rel_modify ON public.cmdb_relationships FOR ALL TO authenticated
USING (tenant_id = public.get_user_tenant_id() AND public.is_itsm_manager(auth.uid()))
WITH CHECK (tenant_id = public.get_user_tenant_id() AND public.is_itsm_manager(auth.uid()));

-- ---------------------------------------------------------
-- CMDB CI Health (rolling snapshot)
-- ---------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.cmdb_ci_health (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id uuid NOT NULL,
  ci_id uuid NOT NULL REFERENCES public.cmdb_configuration_items(id) ON DELETE CASCADE,
  status text NOT NULL DEFAULT 'unknown' CHECK (status IN ('healthy','degraded','down','unknown')),
  health_score integer NOT NULL DEFAULT 100 CHECK (health_score BETWEEN 0 AND 100),
  last_check_at timestamptz NOT NULL DEFAULT now(),
  details jsonb DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE UNIQUE INDEX IF NOT EXISTS idx_cmdb_ci_health_unique ON public.cmdb_ci_health(ci_id);
CREATE INDEX IF NOT EXISTS idx_cmdb_ci_health_tenant ON public.cmdb_ci_health(tenant_id);

ALTER TABLE public.cmdb_ci_health ENABLE ROW LEVEL SECURITY;

CREATE POLICY cmdb_health_select ON public.cmdb_ci_health FOR SELECT TO authenticated
USING (tenant_id = public.get_user_tenant_id());
CREATE POLICY cmdb_health_modify ON public.cmdb_ci_health FOR ALL TO authenticated
USING (tenant_id = public.get_user_tenant_id() AND public.is_itsm_manager(auth.uid()))
WITH CHECK (tenant_id = public.get_user_tenant_id() AND public.is_itsm_manager(auth.uid()));

CREATE TRIGGER trg_cmdb_health_updated BEFORE UPDATE ON public.cmdb_ci_health
FOR EACH ROW EXECUTE FUNCTION public.itsm_set_updated_at();

-- ---------------------------------------------------------
-- Service Catalog Items
-- ---------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.service_catalog_items (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id uuid NOT NULL,
  name text NOT NULL,
  category text NOT NULL CHECK (category IN (
    'software','access','vpn','cloud','hardware','onboarding','firewall','security','email','other'
  )),
  description text,
  icon text,
  sla_hours integer NOT NULL DEFAULT 24,
  requires_approval boolean NOT NULL DEFAULT false,
  approver_role text,
  form_schema jsonb DEFAULT '[]'::jsonb,
  is_active boolean NOT NULL DEFAULT true,
  display_order integer NOT NULL DEFAULT 0,
  created_by uuid,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_service_catalog_tenant ON public.service_catalog_items(tenant_id, is_active);

ALTER TABLE public.service_catalog_items ENABLE ROW LEVEL SECURITY;

CREATE POLICY svc_cat_select ON public.service_catalog_items FOR SELECT TO authenticated
USING (tenant_id = public.get_user_tenant_id());
CREATE POLICY svc_cat_modify ON public.service_catalog_items FOR ALL TO authenticated
USING (tenant_id = public.get_user_tenant_id() AND public.is_itsm_manager(auth.uid()))
WITH CHECK (tenant_id = public.get_user_tenant_id() AND public.is_itsm_manager(auth.uid()));

CREATE TRIGGER trg_service_catalog_updated BEFORE UPDATE ON public.service_catalog_items
FOR EACH ROW EXECUTE FUNCTION public.itsm_set_updated_at();

-- ---------------------------------------------------------
-- Maintenance Windows (scheduled)
-- ---------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.maintenance_windows (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id uuid NOT NULL,
  title text NOT NULL,
  description text,
  window_type text NOT NULL DEFAULT 'preventive' CHECK (window_type IN ('preventive','patch','backup','emergency','planned')),
  status text NOT NULL DEFAULT 'scheduled' CHECK (status IN ('scheduled','in_progress','completed','cancelled')),
  scheduled_start timestamptz NOT NULL,
  scheduled_end timestamptz NOT NULL,
  actual_start timestamptz,
  actual_end timestamptz,
  ci_ids uuid[] DEFAULT '{}',
  asset_ids uuid[] DEFAULT '{}',
  assigned_to uuid,
  created_by uuid,
  notes text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT maint_window_time_order CHECK (scheduled_end >= scheduled_start)
);
CREATE INDEX IF NOT EXISTS idx_maint_win_tenant ON public.maintenance_windows(tenant_id, scheduled_start);
CREATE INDEX IF NOT EXISTS idx_maint_win_status ON public.maintenance_windows(tenant_id, status);

ALTER TABLE public.maintenance_windows ENABLE ROW LEVEL SECURITY;

CREATE POLICY maint_win_select ON public.maintenance_windows FOR SELECT TO authenticated
USING (tenant_id = public.get_user_tenant_id());
CREATE POLICY maint_win_modify ON public.maintenance_windows FOR ALL TO authenticated
USING (tenant_id = public.get_user_tenant_id() AND public.is_itsm_manager(auth.uid()))
WITH CHECK (tenant_id = public.get_user_tenant_id() AND public.is_itsm_manager(auth.uid()));

CREATE TRIGGER trg_maint_win_updated BEFORE UPDATE ON public.maintenance_windows
FOR EACH ROW EXECUTE FUNCTION public.itsm_set_updated_at();

-- Enable realtime on key ITSM tables
ALTER TABLE public.support_tickets REPLICA IDENTITY FULL;
ALTER TABLE public.it_alerts REPLICA IDENTITY FULL;
DO $$ BEGIN
  PERFORM 1 FROM pg_publication_tables WHERE pubname = 'supabase_realtime' AND tablename = 'support_tickets';
  IF NOT FOUND THEN
    EXECUTE 'ALTER PUBLICATION supabase_realtime ADD TABLE public.support_tickets';
  END IF;
  PERFORM 1 FROM pg_publication_tables WHERE pubname = 'supabase_realtime' AND tablename = 'it_alerts';
  IF NOT FOUND THEN
    EXECUTE 'ALTER PUBLICATION supabase_realtime ADD TABLE public.it_alerts';
  END IF;
END $$;
