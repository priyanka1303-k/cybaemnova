-- Fix performance_targets RLS: non-admins see ONLY their own person-level targets
-- Drop the broad tenant SELECT policy (replaced by targeted ones below)
DROP POLICY IF EXISTS "Tenant perf_targets SELECT" ON public.performance_targets;
DROP POLICY IF EXISTS "Users view own targets" ON public.performance_targets;

-- Users can view only their own person-level targets
CREATE POLICY "Users view own person targets"
  ON public.performance_targets
  FOR SELECT
  USING (
    has_role(auth.uid(), 'admin'::app_role)
    OR (
      target_level = 'person'
      AND user_id = auth.uid()
      AND tenant_id = get_user_tenant_id(auth.uid())
    )
  );

-- Fix sales_targets: ensure non-admins only see their own rows
DROP POLICY IF EXISTS "sales_targets_select" ON public.sales_targets;

CREATE POLICY "sales_targets_select"
  ON public.sales_targets
  FOR SELECT
  USING (
    has_role(auth.uid(), 'admin'::app_role)
    OR (
      tenant_id = (SELECT profiles.tenant_id FROM profiles WHERE profiles.id = auth.uid())
      AND (user_id = auth.uid() OR user_id IS NULL)
    )
  );