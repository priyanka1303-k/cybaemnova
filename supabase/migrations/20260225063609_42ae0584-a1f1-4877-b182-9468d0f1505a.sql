
-- Drop the existing policy that lacks WITH CHECK
DROP POLICY IF EXISTS "Tenant isolation for research jobs" ON public.ai_research_jobs;

-- Create separate SELECT and INSERT/UPDATE/DELETE policies
CREATE POLICY "Tenant read research jobs"
ON public.ai_research_jobs FOR SELECT
TO authenticated
USING (has_tenant_access(auth.uid(), tenant_id));

CREATE POLICY "Tenant insert research jobs"
ON public.ai_research_jobs FOR INSERT
TO authenticated
WITH CHECK (has_tenant_access(auth.uid(), tenant_id));

CREATE POLICY "Tenant update research jobs"
ON public.ai_research_jobs FOR UPDATE
TO authenticated
USING (has_tenant_access(auth.uid(), tenant_id))
WITH CHECK (has_tenant_access(auth.uid(), tenant_id));

CREATE POLICY "Tenant delete research jobs"
ON public.ai_research_jobs FOR DELETE
TO authenticated
USING (has_tenant_access(auth.uid(), tenant_id));
