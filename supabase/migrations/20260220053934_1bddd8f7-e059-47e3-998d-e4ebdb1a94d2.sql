
-- Rename the new incentive_plans table to avoid conflict with existing one
-- The existing incentive_plans table has different schema (JSONB slabs, no applicable_role_key etc.)
-- We'll use enterprise_incentive_plans for the new engine

ALTER TABLE IF EXISTS public.incentive_plans RENAME TO enterprise_incentive_plans;
ALTER TABLE IF EXISTS public.incentive_slabs RENAME TO enterprise_incentive_slabs;

-- Update foreign key constraint
ALTER TABLE IF EXISTS public.enterprise_incentive_slabs
  DROP CONSTRAINT IF EXISTS incentive_slabs_plan_id_fkey,
  ADD CONSTRAINT enterprise_incentive_slabs_plan_id_fkey 
    FOREIGN KEY (plan_id) REFERENCES public.enterprise_incentive_plans(id) ON DELETE CASCADE;

-- Update user_incentive_tracking foreign key
ALTER TABLE IF EXISTS public.user_incentive_tracking
  DROP CONSTRAINT IF EXISTS user_incentive_tracking_plan_id_fkey,
  ADD CONSTRAINT user_incentive_tracking_plan_id_fkey
    FOREIGN KEY (plan_id) REFERENCES public.enterprise_incentive_plans(id) ON DELETE SET NULL;

-- Drop old RLS policies on old names and recreate for new table names
DROP POLICY IF EXISTS "ip_select" ON public.enterprise_incentive_plans;
DROP POLICY IF EXISTS "ip_insert" ON public.enterprise_incentive_plans;
DROP POLICY IF EXISTS "ip_update" ON public.enterprise_incentive_plans;
DROP POLICY IF EXISTS "ip_delete" ON public.enterprise_incentive_plans;

DROP POLICY IF EXISTS "is_select" ON public.enterprise_incentive_slabs;
DROP POLICY IF EXISTS "is_insert" ON public.enterprise_incentive_slabs;
DROP POLICY IF EXISTS "is_update" ON public.enterprise_incentive_slabs;
DROP POLICY IF EXISTS "is_delete" ON public.enterprise_incentive_slabs;

CREATE POLICY "eip_select" ON public.enterprise_incentive_plans
  FOR SELECT TO authenticated USING (tenant_id = public.get_user_tenant_id());
CREATE POLICY "eip_insert" ON public.enterprise_incentive_plans
  FOR INSERT TO authenticated WITH CHECK (tenant_id = public.get_user_tenant_id());
CREATE POLICY "eip_update" ON public.enterprise_incentive_plans
  FOR UPDATE TO authenticated USING (tenant_id = public.get_user_tenant_id()) WITH CHECK (tenant_id = public.get_user_tenant_id());
CREATE POLICY "eip_delete" ON public.enterprise_incentive_plans
  FOR DELETE TO authenticated USING (tenant_id = public.get_user_tenant_id());

CREATE POLICY "eis_select" ON public.enterprise_incentive_slabs
  FOR SELECT TO authenticated USING (tenant_id = public.get_user_tenant_id());
CREATE POLICY "eis_insert" ON public.enterprise_incentive_slabs
  FOR INSERT TO authenticated WITH CHECK (tenant_id = public.get_user_tenant_id());
CREATE POLICY "eis_update" ON public.enterprise_incentive_slabs
  FOR UPDATE TO authenticated USING (tenant_id = public.get_user_tenant_id()) WITH CHECK (tenant_id = public.get_user_tenant_id());
CREATE POLICY "eis_delete" ON public.enterprise_incentive_slabs
  FOR DELETE TO authenticated USING (tenant_id = public.get_user_tenant_id());

-- Drop old triggers referencing old names and recreate
DROP TRIGGER IF EXISTS trg_incentive_plans_updated_at ON public.enterprise_incentive_plans;
CREATE TRIGGER trg_enterprise_incentive_plans_updated_at
  BEFORE UPDATE ON public.enterprise_incentive_plans
  FOR EACH ROW EXECUTE FUNCTION public.update_incentive_updated_at();
