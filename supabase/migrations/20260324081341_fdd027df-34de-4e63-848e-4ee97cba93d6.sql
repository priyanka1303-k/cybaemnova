
-- Security definer function to check if a user is assigned to a prospect
-- via the prospect_assignments junction table
CREATE OR REPLACE FUNCTION public.is_prospect_assignee(_user_id uuid, _prospect_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.prospect_assignments
    WHERE user_id = _user_id
      AND prospect_id = _prospect_id
  )
$$;

-- Drop the overlapping/redundant SELECT policies to avoid conflicts
DROP POLICY IF EXISTS "Admin can view all prospects" ON public.prospects;
DROP POLICY IF EXISTS "Users can view prospects" ON public.prospects;
DROP POLICY IF EXISTS "Admin can manage prospects" ON public.prospects;
DROP POLICY IF EXISTS "Users can update prospects" ON public.prospects;

-- Unified SELECT policy: managers see all, others see owned/assigned/junction-assigned
CREATE POLICY "prospects_select_v2" ON public.prospects
FOR SELECT TO authenticated
USING (
  is_manager_role(auth.uid())
  OR assigned_sales_executive_id = auth.uid()
  OR created_by_user_id = auth.uid()
  OR is_prospect_assignee(auth.uid(), id)
  OR (assigned_sales_executive_id IS NULL AND source = 'ai_auto_discovery')
);

-- UPDATE policy: managers + owners/assignees
CREATE POLICY "prospects_update_v2" ON public.prospects
FOR UPDATE TO authenticated
USING (
  is_manager_role(auth.uid())
  OR assigned_sales_executive_id = auth.uid()
  OR created_by_user_id = auth.uid()
  OR is_prospect_assignee(auth.uid(), id)
);

-- DELETE policy: managers only
CREATE POLICY "prospects_delete_v2" ON public.prospects
FOR DELETE TO authenticated
USING (
  is_manager_role(auth.uid())
);
