
-- Step 1: Drop policies that reference text tenant_id on affected tables
DROP POLICY IF EXISTS "Tenant isolated bulk_edit_audit" ON public.bulk_edit_audit;
DROP POLICY IF EXISTS "Tenant isolated entity tags" ON public.entity_tags;
DROP POLICY IF EXISTS "tenant_delete" ON public.role_module_permissions;
DROP POLICY IF EXISTS "tenant_insert" ON public.role_module_permissions;
DROP POLICY IF EXISTS "tenant_select" ON public.role_module_permissions;
DROP POLICY IF EXISTS "tenant_update" ON public.role_module_permissions;
DROP POLICY IF EXISTS "Authenticated users can view permissions" ON public.role_module_permissions;
DROP POLICY IF EXISTS "Tenant isolated tags" ON public.tags;

-- Step 2: Drop defaults
ALTER TABLE public.bulk_edit_audit ALTER COLUMN tenant_id DROP DEFAULT;
ALTER TABLE public.entity_tags ALTER COLUMN tenant_id DROP DEFAULT;
ALTER TABLE public.tags ALTER COLUMN tenant_id DROP DEFAULT;
ALTER TABLE public.role_module_permissions ALTER COLUMN tenant_id DROP DEFAULT;

-- Step 3: Cast text -> uuid
ALTER TABLE public.bulk_edit_audit ALTER COLUMN tenant_id TYPE uuid USING tenant_id::uuid;
ALTER TABLE public.deletion_audit_logs ALTER COLUMN tenant_id TYPE uuid USING tenant_id::uuid;
ALTER TABLE public.entity_tags ALTER COLUMN tenant_id TYPE uuid USING tenant_id::uuid;
ALTER TABLE public.project_categories ALTER COLUMN tenant_id TYPE uuid USING tenant_id::uuid;
ALTER TABLE public.role_module_permissions ALTER COLUMN tenant_id TYPE uuid USING tenant_id::uuid;
ALTER TABLE public.tags ALTER COLUMN tenant_id TYPE uuid USING tenant_id::uuid;

-- Step 4: Recreate policies with proper uuid comparison
CREATE POLICY "bulk_edit_audit_tenant_select" ON public.bulk_edit_audit FOR SELECT USING (tenant_id = public.get_user_tenant_id());
CREATE POLICY "entity_tags_tenant_select" ON public.entity_tags FOR SELECT USING (tenant_id = public.get_user_tenant_id());
CREATE POLICY "tags_tenant_select" ON public.tags FOR SELECT USING (tenant_id = public.get_user_tenant_id());
CREATE POLICY "role_module_permissions_tenant_select" ON public.role_module_permissions FOR SELECT USING (tenant_id = public.get_user_tenant_id());
CREATE POLICY "role_module_permissions_tenant_insert" ON public.role_module_permissions FOR INSERT WITH CHECK (tenant_id = public.get_user_tenant_id());
CREATE POLICY "role_module_permissions_tenant_update" ON public.role_module_permissions FOR UPDATE USING (tenant_id = public.get_user_tenant_id()) WITH CHECK (tenant_id = public.get_user_tenant_id());
CREATE POLICY "role_module_permissions_tenant_delete" ON public.role_module_permissions FOR DELETE USING (tenant_id = public.get_user_tenant_id());

-- Step 5: Add tenant_id to missing tables
ALTER TABLE public.automation_actions ADD COLUMN IF NOT EXISTS tenant_id uuid;
ALTER TABLE public.automation_conditions ADD COLUMN IF NOT EXISTS tenant_id uuid;
ALTER TABLE public.automation_triggers ADD COLUMN IF NOT EXISTS tenant_id uuid;
ALTER TABLE public.role_governance_audit ADD COLUMN IF NOT EXISTS tenant_id uuid;

-- Step 6: Backfill
UPDATE public.automation_actions aa SET tenant_id = a.tenant_id FROM public.automations a WHERE aa.automation_id = a.id AND aa.tenant_id IS NULL;
UPDATE public.automation_conditions ac SET tenant_id = a.tenant_id FROM public.automations a WHERE ac.automation_id = a.id AND ac.tenant_id IS NULL;
UPDATE public.automation_triggers at2 SET tenant_id = a.tenant_id FROM public.automations a WHERE at2.automation_id = a.id AND at2.tenant_id IS NULL;
UPDATE public.role_governance_audit rga SET tenant_id = p.tenant_id FROM public.profiles p WHERE rga.actor_id = p.id AND rga.tenant_id IS NULL;

-- Step 7: RLS on new tables
ALTER TABLE public.automation_actions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.automation_conditions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.automation_triggers ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.role_governance_audit ENABLE ROW LEVEL SECURITY;

CREATE POLICY "automation_actions_tenant_select" ON public.automation_actions FOR SELECT USING (tenant_id = public.get_user_tenant_id());
CREATE POLICY "automation_actions_tenant_insert" ON public.automation_actions FOR INSERT WITH CHECK (tenant_id = public.get_user_tenant_id());
CREATE POLICY "automation_actions_tenant_update" ON public.automation_actions FOR UPDATE USING (tenant_id = public.get_user_tenant_id());
CREATE POLICY "automation_actions_tenant_delete" ON public.automation_actions FOR DELETE USING (tenant_id = public.get_user_tenant_id());

CREATE POLICY "automation_conditions_tenant_select" ON public.automation_conditions FOR SELECT USING (tenant_id = public.get_user_tenant_id());
CREATE POLICY "automation_conditions_tenant_insert" ON public.automation_conditions FOR INSERT WITH CHECK (tenant_id = public.get_user_tenant_id());
CREATE POLICY "automation_conditions_tenant_update" ON public.automation_conditions FOR UPDATE USING (tenant_id = public.get_user_tenant_id());
CREATE POLICY "automation_conditions_tenant_delete" ON public.automation_conditions FOR DELETE USING (tenant_id = public.get_user_tenant_id());

CREATE POLICY "automation_triggers_tenant_select" ON public.automation_triggers FOR SELECT USING (tenant_id = public.get_user_tenant_id());
CREATE POLICY "automation_triggers_tenant_insert" ON public.automation_triggers FOR INSERT WITH CHECK (tenant_id = public.get_user_tenant_id());
CREATE POLICY "automation_triggers_tenant_update" ON public.automation_triggers FOR UPDATE USING (tenant_id = public.get_user_tenant_id());
CREATE POLICY "automation_triggers_tenant_delete" ON public.automation_triggers FOR DELETE USING (tenant_id = public.get_user_tenant_id());

CREATE POLICY "role_governance_audit_tenant_select" ON public.role_governance_audit FOR SELECT USING (tenant_id = public.get_user_tenant_id());
CREATE POLICY "role_governance_audit_tenant_insert" ON public.role_governance_audit FOR INSERT WITH CHECK (tenant_id = public.get_user_tenant_id());
