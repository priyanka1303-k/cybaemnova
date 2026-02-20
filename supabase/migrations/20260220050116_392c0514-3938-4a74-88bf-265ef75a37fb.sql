
-- ============================================================
-- Fix RLS for all settings/config tables
-- role_module_permissions uses text tenant_id, others use uuid
-- ============================================================

-- INDUSTRIES
ALTER TABLE public.industries ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "tenant_select" ON public.industries;
DROP POLICY IF EXISTS "tenant_insert" ON public.industries;
DROP POLICY IF EXISTS "tenant_update" ON public.industries;
DROP POLICY IF EXISTS "tenant_delete" ON public.industries;

CREATE POLICY "tenant_select" ON public.industries FOR SELECT TO authenticated
USING (tenant_id = public.get_user_tenant_id());
CREATE POLICY "tenant_insert" ON public.industries FOR INSERT TO authenticated
WITH CHECK (tenant_id = public.get_user_tenant_id());
CREATE POLICY "tenant_update" ON public.industries FOR UPDATE TO authenticated
USING (tenant_id = public.get_user_tenant_id()) WITH CHECK (tenant_id = public.get_user_tenant_id());
CREATE POLICY "tenant_delete" ON public.industries FOR DELETE TO authenticated
USING (tenant_id = public.get_user_tenant_id());

-- SERVICES
DROP POLICY IF EXISTS "tenant_select" ON public.services;
DROP POLICY IF EXISTS "tenant_insert" ON public.services;
DROP POLICY IF EXISTS "tenant_update" ON public.services;
DROP POLICY IF EXISTS "tenant_delete" ON public.services;

CREATE POLICY "tenant_select" ON public.services FOR SELECT TO authenticated
USING (tenant_id = public.get_user_tenant_id());
CREATE POLICY "tenant_insert" ON public.services FOR INSERT TO authenticated
WITH CHECK (tenant_id = public.get_user_tenant_id());
CREATE POLICY "tenant_update" ON public.services FOR UPDATE TO authenticated
USING (tenant_id = public.get_user_tenant_id()) WITH CHECK (tenant_id = public.get_user_tenant_id());
CREATE POLICY "tenant_delete" ON public.services FOR DELETE TO authenticated
USING (tenant_id = public.get_user_tenant_id() AND EXISTS (
  SELECT 1 FROM public.user_roles WHERE user_id = auth.uid() AND role IN ('admin', 'super_admin')
));

-- BRANCHES
ALTER TABLE public.branches ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "tenant_select" ON public.branches;
DROP POLICY IF EXISTS "tenant_insert" ON public.branches;
DROP POLICY IF EXISTS "tenant_update" ON public.branches;
DROP POLICY IF EXISTS "tenant_delete" ON public.branches;

CREATE POLICY "tenant_select" ON public.branches FOR SELECT TO authenticated
USING (tenant_id = public.get_user_tenant_id());
CREATE POLICY "tenant_insert" ON public.branches FOR INSERT TO authenticated
WITH CHECK (tenant_id = public.get_user_tenant_id());
CREATE POLICY "tenant_update" ON public.branches FOR UPDATE TO authenticated
USING (tenant_id = public.get_user_tenant_id()) WITH CHECK (tenant_id = public.get_user_tenant_id());
CREATE POLICY "tenant_delete" ON public.branches FOR DELETE TO authenticated
USING (tenant_id = public.get_user_tenant_id());

-- SALES_TEAMS
ALTER TABLE public.sales_teams ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "tenant_select" ON public.sales_teams;
DROP POLICY IF EXISTS "tenant_insert" ON public.sales_teams;
DROP POLICY IF EXISTS "tenant_update" ON public.sales_teams;
DROP POLICY IF EXISTS "tenant_delete" ON public.sales_teams;

CREATE POLICY "tenant_select" ON public.sales_teams FOR SELECT TO authenticated
USING (tenant_id = public.get_user_tenant_id());
CREATE POLICY "tenant_insert" ON public.sales_teams FOR INSERT TO authenticated
WITH CHECK (tenant_id = public.get_user_tenant_id());
CREATE POLICY "tenant_update" ON public.sales_teams FOR UPDATE TO authenticated
USING (tenant_id = public.get_user_tenant_id()) WITH CHECK (tenant_id = public.get_user_tenant_id());
CREATE POLICY "tenant_delete" ON public.sales_teams FOR DELETE TO authenticated
USING (tenant_id = public.get_user_tenant_id());

-- FAQ_KNOWLEDGE
ALTER TABLE public.faq_knowledge ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "tenant_select" ON public.faq_knowledge;
DROP POLICY IF EXISTS "tenant_insert" ON public.faq_knowledge;
DROP POLICY IF EXISTS "tenant_update" ON public.faq_knowledge;
DROP POLICY IF EXISTS "tenant_delete" ON public.faq_knowledge;

CREATE POLICY "tenant_select" ON public.faq_knowledge FOR SELECT TO authenticated
USING (tenant_id = public.get_user_tenant_id());
CREATE POLICY "tenant_insert" ON public.faq_knowledge FOR INSERT TO authenticated
WITH CHECK (tenant_id = public.get_user_tenant_id());
CREATE POLICY "tenant_update" ON public.faq_knowledge FOR UPDATE TO authenticated
USING (tenant_id = public.get_user_tenant_id()) WITH CHECK (tenant_id = public.get_user_tenant_id());
CREATE POLICY "tenant_delete" ON public.faq_knowledge FOR DELETE TO authenticated
USING (tenant_id = public.get_user_tenant_id());

-- CUSTOM_FIELD_DEFINITIONS
ALTER TABLE public.custom_field_definitions ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "tenant_select" ON public.custom_field_definitions;
DROP POLICY IF EXISTS "tenant_insert" ON public.custom_field_definitions;
DROP POLICY IF EXISTS "tenant_update" ON public.custom_field_definitions;
DROP POLICY IF EXISTS "tenant_delete" ON public.custom_field_definitions;

CREATE POLICY "tenant_select" ON public.custom_field_definitions FOR SELECT TO authenticated
USING (tenant_id = public.get_user_tenant_id());
CREATE POLICY "tenant_insert" ON public.custom_field_definitions FOR INSERT TO authenticated
WITH CHECK (tenant_id = public.get_user_tenant_id());
CREATE POLICY "tenant_update" ON public.custom_field_definitions FOR UPDATE TO authenticated
USING (tenant_id = public.get_user_tenant_id()) WITH CHECK (tenant_id = public.get_user_tenant_id());
CREATE POLICY "tenant_delete" ON public.custom_field_definitions FOR DELETE TO authenticated
USING (tenant_id = public.get_user_tenant_id());

-- INCENTIVE_PLANS
ALTER TABLE public.incentive_plans ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "tenant_select" ON public.incentive_plans;
DROP POLICY IF EXISTS "tenant_insert" ON public.incentive_plans;
DROP POLICY IF EXISTS "tenant_update" ON public.incentive_plans;
DROP POLICY IF EXISTS "tenant_delete" ON public.incentive_plans;

CREATE POLICY "tenant_select" ON public.incentive_plans FOR SELECT TO authenticated
USING (tenant_id = public.get_user_tenant_id());
CREATE POLICY "tenant_insert" ON public.incentive_plans FOR INSERT TO authenticated
WITH CHECK (tenant_id = public.get_user_tenant_id());
CREATE POLICY "tenant_update" ON public.incentive_plans FOR UPDATE TO authenticated
USING (tenant_id = public.get_user_tenant_id()) WITH CHECK (tenant_id = public.get_user_tenant_id());
CREATE POLICY "tenant_delete" ON public.incentive_plans FOR DELETE TO authenticated
USING (tenant_id = public.get_user_tenant_id());

-- AI_CONFIGURATION
DROP POLICY IF EXISTS "tenant_select" ON public.ai_configuration;
DROP POLICY IF EXISTS "tenant_insert" ON public.ai_configuration;
DROP POLICY IF EXISTS "tenant_update" ON public.ai_configuration;

CREATE POLICY "tenant_select" ON public.ai_configuration FOR SELECT TO authenticated
USING (tenant_id = public.get_user_tenant_id() OR tenant_id IS NULL);
CREATE POLICY "tenant_insert" ON public.ai_configuration FOR INSERT TO authenticated
WITH CHECK (tenant_id = public.get_user_tenant_id());
CREATE POLICY "tenant_update" ON public.ai_configuration FOR UPDATE TO authenticated
USING (tenant_id = public.get_user_tenant_id()) WITH CHECK (tenant_id = public.get_user_tenant_id());

-- ROLE_MODULE_ACCESS
ALTER TABLE public.role_module_access ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "tenant_select" ON public.role_module_access;
DROP POLICY IF EXISTS "tenant_insert" ON public.role_module_access;
DROP POLICY IF EXISTS "tenant_update" ON public.role_module_access;
DROP POLICY IF EXISTS "tenant_delete" ON public.role_module_access;

CREATE POLICY "tenant_select" ON public.role_module_access FOR SELECT TO authenticated
USING (tenant_id = public.get_user_tenant_id());
CREATE POLICY "tenant_insert" ON public.role_module_access FOR INSERT TO authenticated
WITH CHECK (tenant_id = public.get_user_tenant_id());
CREATE POLICY "tenant_update" ON public.role_module_access FOR UPDATE TO authenticated
USING (tenant_id = public.get_user_tenant_id()) WITH CHECK (tenant_id = public.get_user_tenant_id());
CREATE POLICY "tenant_delete" ON public.role_module_access FOR DELETE TO authenticated
USING (tenant_id = public.get_user_tenant_id());

-- ROLE_MODULE_PERMISSIONS (tenant_id is TEXT — use cast)
ALTER TABLE public.role_module_permissions ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "tenant_select" ON public.role_module_permissions;
DROP POLICY IF EXISTS "tenant_insert" ON public.role_module_permissions;
DROP POLICY IF EXISTS "tenant_update" ON public.role_module_permissions;
DROP POLICY IF EXISTS "tenant_delete" ON public.role_module_permissions;

CREATE POLICY "tenant_select" ON public.role_module_permissions FOR SELECT TO authenticated
USING (tenant_id = public.get_user_tenant_id()::text);
CREATE POLICY "tenant_insert" ON public.role_module_permissions FOR INSERT TO authenticated
WITH CHECK (tenant_id = public.get_user_tenant_id()::text);
CREATE POLICY "tenant_update" ON public.role_module_permissions FOR UPDATE TO authenticated
USING (tenant_id = public.get_user_tenant_id()::text) WITH CHECK (tenant_id = public.get_user_tenant_id()::text);
CREATE POLICY "tenant_delete" ON public.role_module_permissions FOR DELETE TO authenticated
USING (tenant_id = public.get_user_tenant_id()::text);
