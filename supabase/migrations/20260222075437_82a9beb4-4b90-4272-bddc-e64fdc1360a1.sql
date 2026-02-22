-- Drop duplicate/conflicting RLS policies on clients table
DROP POLICY IF EXISTS "tenant_select" ON public.clients;
DROP POLICY IF EXISTS "tenant_insert" ON public.clients;
DROP POLICY IF EXISTS "tenant_update" ON public.clients;
DROP POLICY IF EXISTS "tenant_delete" ON public.clients;
