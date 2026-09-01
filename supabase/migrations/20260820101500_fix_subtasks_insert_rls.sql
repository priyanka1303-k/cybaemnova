-- Migration: Add missing INSERT policy and default tenant_id on subtasks table

-- 1. Set default for tenant_id column if not already set
ALTER TABLE public.subtasks 
  ALTER COLUMN tenant_id SET DEFAULT get_user_tenant_id(auth.uid());

-- 2. Drop existing insert policies if any
DROP POLICY IF EXISTS "subtask_insert" ON public.subtasks;
DROP POLICY IF EXISTS "subtasks_insert" ON public.subtasks;
DROP POLICY IF EXISTS "subtasks_insert_v2" ON public.subtasks;
DROP POLICY IF EXISTS "Tenant isolated subtasks insert" ON public.subtasks;

-- 3. Create RLS INSERT policy for subtasks
CREATE POLICY "subtasks_insert_v2" ON public.subtasks
FOR INSERT TO authenticated
WITH CHECK (
  tenant_id = get_user_tenant_id(auth.uid())
  OR tenant_id IS NULL
);
