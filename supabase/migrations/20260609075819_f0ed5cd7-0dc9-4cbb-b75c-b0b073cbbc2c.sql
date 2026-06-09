-- Allow co-assigned engineers (via support_ticket_assignees junction) to view their tickets

CREATE OR REPLACE FUNCTION public.is_support_ticket_assignee(_ticket_id uuid, _user_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.support_ticket_assignees
    WHERE ticket_id = _ticket_id AND user_id = _user_id
  );
$$;

DROP POLICY IF EXISTS "Users can view tickets in scope" ON public.support_tickets;

CREATE POLICY "Users can view tickets in scope"
ON public.support_tickets
FOR SELECT
TO authenticated
USING (
  tenant_id = get_user_tenant_id()
  AND (
    has_role(auth.uid(), 'admin'::app_role)
    OR has_role(auth.uid(), 'tenant_admin'::app_role)
    OR has_role(auth.uid(), 'it_manager'::app_role)
    OR has_role(auth.uid(), 'operations_manager'::app_role)
    OR raised_by = auth.uid()
    OR assigned_to = auth.uid()
    OR public.is_support_ticket_assignee(id, auth.uid())
  )
);