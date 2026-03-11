
-- Tighten RLS policies for purchase_activities
DROP POLICY IF EXISTS "purchase_activities_insert" ON public.purchase_activities;
DROP POLICY IF EXISTS "purchase_activities_update" ON public.purchase_activities;
DROP POLICY IF EXISTS "purchase_activities_delete" ON public.purchase_activities;

CREATE POLICY "purchase_activities_insert" ON public.purchase_activities
  FOR INSERT TO authenticated WITH CHECK (auth.uid() IS NOT NULL);

CREATE POLICY "purchase_activities_update" ON public.purchase_activities
  FOR UPDATE TO authenticated USING (
    created_by = auth.uid() OR assigned_to = auth.uid() OR
    EXISTS (SELECT 1 FROM public.user_roles WHERE user_id = auth.uid() AND role IN ('admin', 'tenant_admin', 'purchase_manager'))
  );

CREATE POLICY "purchase_activities_delete" ON public.purchase_activities
  FOR DELETE TO authenticated USING (
    created_by = auth.uid() OR
    EXISTS (SELECT 1 FROM public.user_roles WHERE user_id = auth.uid() AND role IN ('admin', 'tenant_admin', 'purchase_manager'))
  );
