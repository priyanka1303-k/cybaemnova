
-- Add lead_id column to proposals table
ALTER TABLE public.proposals ADD COLUMN IF NOT EXISTS lead_id uuid REFERENCES public.leads(id) ON DELETE SET NULL;

-- Create index for lead_id lookups
CREATE INDEX IF NOT EXISTS idx_proposals_lead_id ON public.proposals(lead_id);

-- Update RLS policies for proposals to enforce ownership for non-manager roles
-- Drop existing select policy if any
DROP POLICY IF EXISTS "proposals_select_policy" ON public.proposals;
DROP POLICY IF EXISTS "Authenticated users can view proposals" ON public.proposals;
DROP POLICY IF EXISTS "Users can view proposals" ON public.proposals;

-- Create role-based select policy: managers see all tenant proposals, others see only their own
CREATE POLICY "proposals_select_v2" ON public.proposals FOR SELECT TO authenticated
USING (
  tenant_id = get_user_tenant_id(auth.uid())
  AND (
    created_by = auth.uid()
    OR is_manager_role(auth.uid())
  )
);

-- Drop existing insert policy if any
DROP POLICY IF EXISTS "proposals_insert_policy" ON public.proposals;
DROP POLICY IF EXISTS "Authenticated users can create proposals" ON public.proposals;
DROP POLICY IF EXISTS "Users can create proposals" ON public.proposals;

-- Create insert policy
CREATE POLICY "proposals_insert_v2" ON public.proposals FOR INSERT TO authenticated
WITH CHECK (
  tenant_id = get_user_tenant_id(auth.uid())
  AND created_by = auth.uid()
);

-- Drop existing update policy if any
DROP POLICY IF EXISTS "proposals_update_policy" ON public.proposals;
DROP POLICY IF EXISTS "Authenticated users can update proposals" ON public.proposals;
DROP POLICY IF EXISTS "Users can update proposals" ON public.proposals;

-- Create update policy: own proposals or manager
CREATE POLICY "proposals_update_v2" ON public.proposals FOR UPDATE TO authenticated
USING (
  tenant_id = get_user_tenant_id(auth.uid())
  AND (
    created_by = auth.uid()
    OR is_manager_role(auth.uid())
  )
);

-- Drop existing delete policy if any
DROP POLICY IF EXISTS "proposals_delete_policy" ON public.proposals;
DROP POLICY IF EXISTS "Authenticated users can delete proposals" ON public.proposals;
DROP POLICY IF EXISTS "Users can delete proposals" ON public.proposals;

-- Create delete policy: own proposals or manager
CREATE POLICY "proposals_delete_v2" ON public.proposals FOR DELETE TO authenticated
USING (
  tenant_id = get_user_tenant_id(auth.uid())
  AND (
    created_by = auth.uid()
    OR is_manager_role(auth.uid())
  )
);
