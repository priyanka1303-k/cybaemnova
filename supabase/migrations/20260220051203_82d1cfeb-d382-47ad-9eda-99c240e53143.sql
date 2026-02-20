
-- Fix RLS policies for clients table
DROP POLICY IF EXISTS "tenant_insert" ON public.clients;
DROP POLICY IF EXISTS "tenant_select" ON public.clients;
DROP POLICY IF EXISTS "tenant_update" ON public.clients;
DROP POLICY IF EXISTS "tenant_delete" ON public.clients;

ALTER TABLE public.clients ENABLE ROW LEVEL SECURITY;

CREATE POLICY "tenant_select" ON public.clients
FOR SELECT TO authenticated
USING (tenant_id = public.get_user_tenant_id());

CREATE POLICY "tenant_insert" ON public.clients
FOR INSERT TO authenticated
WITH CHECK (tenant_id = public.get_user_tenant_id());

CREATE POLICY "tenant_update" ON public.clients
FOR UPDATE TO authenticated
USING (tenant_id = public.get_user_tenant_id())
WITH CHECK (tenant_id = public.get_user_tenant_id());

CREATE POLICY "tenant_delete" ON public.clients
FOR DELETE TO authenticated
USING (tenant_id = public.get_user_tenant_id());
