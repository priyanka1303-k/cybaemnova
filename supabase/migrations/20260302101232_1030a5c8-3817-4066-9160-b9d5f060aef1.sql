
-- ============================================================
-- 1. Teams table
-- ============================================================
CREATE TABLE public.teams (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID NOT NULL,
  branch_id UUID REFERENCES public.branches(id) ON DELETE SET NULL,
  department_id UUID REFERENCES public.departments(id) ON DELETE SET NULL,
  team_name TEXT NOT NULL,
  team_lead_id UUID,
  is_active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.teams ENABLE ROW LEVEL SECURITY;

CREATE POLICY "teams_select" ON public.teams FOR SELECT
  USING (tenant_id = get_user_tenant_id(auth.uid()));
CREATE POLICY "teams_insert" ON public.teams FOR INSERT
  WITH CHECK (tenant_id = get_user_tenant_id(auth.uid()) AND (has_role(auth.uid(), 'admin') OR has_role(auth.uid(), 'tenant_admin') OR has_role(auth.uid(), 'founder')));
CREATE POLICY "teams_update" ON public.teams FOR UPDATE
  USING (tenant_id = get_user_tenant_id(auth.uid()) AND (has_role(auth.uid(), 'admin') OR has_role(auth.uid(), 'tenant_admin') OR has_role(auth.uid(), 'founder')));
CREATE POLICY "teams_delete" ON public.teams FOR DELETE
  USING (tenant_id = get_user_tenant_id(auth.uid()) AND (has_role(auth.uid(), 'admin') OR has_role(auth.uid(), 'tenant_admin') OR has_role(auth.uid(), 'founder')));

-- Add branch_id to departments
ALTER TABLE public.departments ADD COLUMN IF NOT EXISTS branch_id UUID REFERENCES public.branches(id) ON DELETE SET NULL;

-- Add team_id to profiles
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS team_id UUID REFERENCES public.teams(id) ON DELETE SET NULL;

-- ============================================================
-- 2. Role Inheritance table
-- ============================================================
CREATE TABLE public.role_inheritance (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID NOT NULL,
  parent_role_key TEXT NOT NULL,
  child_role_key TEXT NOT NULL,
  is_active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE(tenant_id, parent_role_key, child_role_key)
);

ALTER TABLE public.role_inheritance ENABLE ROW LEVEL SECURITY;

CREATE POLICY "ri_select" ON public.role_inheritance FOR SELECT
  USING (tenant_id = get_user_tenant_id(auth.uid()));
CREATE POLICY "ri_insert" ON public.role_inheritance FOR INSERT
  WITH CHECK (tenant_id = get_user_tenant_id(auth.uid()) AND (has_role(auth.uid(), 'admin') OR has_role(auth.uid(), 'tenant_admin') OR has_role(auth.uid(), 'founder')));
CREATE POLICY "ri_update" ON public.role_inheritance FOR UPDATE
  USING (tenant_id = get_user_tenant_id(auth.uid()) AND (has_role(auth.uid(), 'admin') OR has_role(auth.uid(), 'tenant_admin') OR has_role(auth.uid(), 'founder')));
CREATE POLICY "ri_delete" ON public.role_inheritance FOR DELETE
  USING (tenant_id = get_user_tenant_id(auth.uid()) AND (has_role(auth.uid(), 'admin') OR has_role(auth.uid(), 'tenant_admin') OR has_role(auth.uid(), 'founder')));

-- Resolve full permission tree: returns all role_keys a given role inherits from
CREATE OR REPLACE FUNCTION public.resolve_role_inheritance(_tenant_id UUID, _role_key TEXT)
RETURNS TEXT[]
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  WITH RECURSIVE role_tree AS (
    SELECT _role_key AS role_key, 0 AS depth
    UNION ALL
    SELECT ri.parent_role_key, rt.depth + 1
    FROM public.role_inheritance ri
    JOIN role_tree rt ON ri.child_role_key = rt.role_key
    WHERE ri.tenant_id = _tenant_id AND ri.is_active = true AND rt.depth < 5
  )
  SELECT ARRAY_AGG(DISTINCT role_key) FROM role_tree;
$$;

-- ============================================================
-- 3. Access Violation Logs
-- ============================================================
CREATE TABLE public.access_violation_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID NOT NULL,
  user_id UUID NOT NULL,
  attempted_action TEXT NOT NULL,
  module_key TEXT,
  resource_id UUID,
  resource_type TEXT,
  ip_address TEXT,
  user_agent TEXT,
  violation_type TEXT NOT NULL DEFAULT 'unauthorized_access',
  details TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.access_violation_logs ENABLE ROW LEVEL SECURITY;

CREATE POLICY "avl_select" ON public.access_violation_logs FOR SELECT
  USING (tenant_id = get_user_tenant_id(auth.uid()) AND (has_role(auth.uid(), 'admin') OR has_role(auth.uid(), 'tenant_admin') OR has_role(auth.uid(), 'founder')));
CREATE POLICY "avl_insert" ON public.access_violation_logs FOR INSERT
  WITH CHECK (tenant_id = get_user_tenant_id(auth.uid()));

-- ============================================================
-- 4. Access Lockdown Config
-- ============================================================
CREATE TABLE public.access_lockdown_config (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID NOT NULL UNIQUE,
  is_locked BOOLEAN NOT NULL DEFAULT false,
  locked_by UUID,
  locked_at TIMESTAMPTZ,
  lock_reason TEXT,
  auto_lock_on_violations BOOLEAN NOT NULL DEFAULT false,
  violation_threshold INTEGER NOT NULL DEFAULT 10,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.access_lockdown_config ENABLE ROW LEVEL SECURITY;

CREATE POLICY "alc_select" ON public.access_lockdown_config FOR SELECT
  USING (tenant_id = get_user_tenant_id(auth.uid()));
CREATE POLICY "alc_upsert" ON public.access_lockdown_config FOR INSERT
  WITH CHECK (tenant_id = get_user_tenant_id(auth.uid()) AND (has_role(auth.uid(), 'admin') OR has_role(auth.uid(), 'tenant_admin') OR has_role(auth.uid(), 'founder')));
CREATE POLICY "alc_update" ON public.access_lockdown_config FOR UPDATE
  USING (tenant_id = get_user_tenant_id(auth.uid()) AND (has_role(auth.uid(), 'admin') OR has_role(auth.uid(), 'tenant_admin') OR has_role(auth.uid(), 'founder')));

-- ============================================================
-- 5. Update project_access_control: add inherited_from_role column
-- ============================================================
ALTER TABLE public.project_access_control ADD COLUMN IF NOT EXISTS inherited_from_role BOOLEAN NOT NULL DEFAULT false;

-- ============================================================
-- 6. Add manage_access permission to role_module_access
-- ============================================================
ALTER TABLE public.role_module_access ADD COLUMN IF NOT EXISTS can_manage_access BOOLEAN NOT NULL DEFAULT false;

-- ============================================================
-- 7. Get user team ID helper
-- ============================================================
CREATE OR REPLACE FUNCTION public.get_user_team_id(_user_id UUID DEFAULT auth.uid())
RETURNS UUID
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT team_id FROM public.profiles WHERE id = _user_id LIMIT 1;
$$;

-- Indexes
CREATE INDEX idx_teams_tenant ON public.teams(tenant_id);
CREATE INDEX idx_teams_branch ON public.teams(branch_id);
CREATE INDEX idx_role_inheritance_tenant ON public.role_inheritance(tenant_id);
CREATE INDEX idx_avl_tenant ON public.access_violation_logs(tenant_id);
CREATE INDEX idx_avl_user ON public.access_violation_logs(user_id);
CREATE INDEX idx_alc_tenant ON public.access_lockdown_config(tenant_id);
