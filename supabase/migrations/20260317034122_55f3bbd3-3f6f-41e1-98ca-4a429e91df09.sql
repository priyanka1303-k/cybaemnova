
-- FIX 1: Remove duplicate policies on ai_prospects
DROP POLICY IF EXISTS "Users can view prospects in their tenant" ON public.ai_prospects;
DROP POLICY IF EXISTS "Users can insert prospects in their tenant" ON public.ai_prospects;
DROP POLICY IF EXISTS "Users can update prospects in their tenant" ON public.ai_prospects;
DROP POLICY IF EXISTS "Admins can delete prospects" ON public.ai_prospects;

-- FIX 2: Tighten ai_prospect_conversion_logs policies
DROP POLICY IF EXISTS "Users can insert conversion logs" ON public.ai_prospect_conversion_logs;
DROP POLICY IF EXISTS "Users can view conversion logs for their tenant" ON public.ai_prospect_conversion_logs;

CREATE POLICY "tenant_insert_conversion_logs"
  ON public.ai_prospect_conversion_logs FOR INSERT
  TO authenticated
  WITH CHECK (tenant_id = get_user_tenant_id());

CREATE POLICY "tenant_select_conversion_logs"
  ON public.ai_prospect_conversion_logs FOR SELECT
  TO authenticated
  USING (tenant_id = get_user_tenant_id());

-- FIX 3: Remove duplicate sub-table policies (ALL already covers SELECT)
DROP POLICY IF EXISTS "Users can view enrichment logs in their tenant" ON public.ai_prospect_enrichment_logs;
DROP POLICY IF EXISTS "Users can view events in their tenant" ON public.ai_prospect_events;
DROP POLICY IF EXISTS "Users can view intent signals in their tenant" ON public.ai_prospect_intent_signals;
DROP POLICY IF EXISTS "Users can view outreach in their tenant" ON public.ai_prospect_outreach;

-- FIX 4: Add UPDATE/DELETE for conversion_logs
CREATE POLICY "tenant_update_conversion_logs"
  ON public.ai_prospect_conversion_logs FOR UPDATE
  TO authenticated
  USING (tenant_id = get_user_tenant_id())
  WITH CHECK (tenant_id = get_user_tenant_id());

CREATE POLICY "tenant_delete_conversion_logs"
  ON public.ai_prospect_conversion_logs FOR DELETE
  TO authenticated
  USING (tenant_id = get_user_tenant_id());
