-- Fix ITSM support_tickets RLS policies so all admin/management roles can view and manage tickets across the tenant.

-- Extend app_role enum values if missing
ALTER TYPE public.app_role ADD VALUE IF NOT EXISTS 'itsm_system_admin';
ALTER TYPE public.app_role ADD VALUE IF NOT EXISTS 'itsm_team_lead';

-- 1. Update SELECT policy on support_tickets
DROP POLICY IF EXISTS "Users can view tickets in scope" ON public.support_tickets;
DROP POLICY IF EXISTS "Users can view own tickets" ON public.support_tickets;
CREATE POLICY "Users can view tickets in scope" ON public.support_tickets
  FOR SELECT USING (
    tenant_id = get_user_tenant_id() AND (
      has_role(auth.uid(), 'admin'::app_role)
      OR has_role(auth.uid(), 'super_admin'::app_role)
      OR has_role(auth.uid(), 'tenant_admin'::app_role)
      OR has_role(auth.uid(), 'founder'::app_role)
      OR has_role(auth.uid(), 'itsm_system_admin'::app_role)
      OR has_role(auth.uid(), 'it_manager'::app_role)
      OR has_role(auth.uid(), 'operations_manager'::app_role)
      OR has_role(auth.uid(), 'itsm_team_lead'::app_role)
      OR raised_by = auth.uid()
      OR assigned_to = auth.uid()
      OR EXISTS (
        SELECT 1 FROM public.support_ticket_assignees sta
        WHERE sta.ticket_id = support_tickets.id AND sta.user_id = auth.uid()
      )
    )
  );

-- 2. Update UPDATE policy on support_tickets
DROP POLICY IF EXISTS "Engineers can update their tickets" ON public.support_tickets;
CREATE POLICY "Engineers can update their tickets" ON public.support_tickets
  FOR UPDATE USING (
    tenant_id = get_user_tenant_id() AND (
      assigned_to = auth.uid()
      OR raised_by = auth.uid()
      OR has_role(auth.uid(), 'admin'::app_role)
      OR has_role(auth.uid(), 'super_admin'::app_role)
      OR has_role(auth.uid(), 'tenant_admin'::app_role)
      OR has_role(auth.uid(), 'founder'::app_role)
      OR has_role(auth.uid(), 'itsm_system_admin'::app_role)
      OR has_role(auth.uid(), 'it_manager'::app_role)
      OR has_role(auth.uid(), 'operations_manager'::app_role)
      OR has_role(auth.uid(), 'itsm_team_lead'::app_role)
      OR EXISTS (
        SELECT 1 FROM public.support_ticket_assignees sta
        WHERE sta.ticket_id = support_tickets.id AND sta.user_id = auth.uid()
      )
    )
  );

-- 3. Ensure Shivam, Aniket, Rohan, Sujay have admin role in user_roles
INSERT INTO public.user_roles (user_id, role)
SELECT p.id, 'admin'::app_role
FROM public.profiles p
WHERE p.email IN (
  'shivam.jagtap@cybaemtech.com',
  'aniket.bijwe@cybaemtech.com',
  'sujay.palande@cybaemtech.com'
)
ON CONFLICT (user_id, role) DO NOTHING;
