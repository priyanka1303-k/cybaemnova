
-- Fix infinite recursion in sales_teams and sales_team_members RLS policies
-- The issue is that the policies reference each other causing infinite recursion

-- First, create a security definer function to check team membership without triggering RLS
CREATE OR REPLACE FUNCTION public.is_team_member(_user_id uuid, _team_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.sales_team_members
    WHERE user_id = _user_id
      AND team_id = _team_id
  )
$$;

-- Create a function to check if user is team lead
CREATE OR REPLACE FUNCTION public.is_team_lead(_user_id uuid, _team_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.sales_teams
    WHERE id = _team_id
      AND team_lead_id = _user_id
  )
$$;

-- Drop existing problematic policies on sales_teams
DROP POLICY IF EXISTS "Team members can view their teams" ON public.sales_teams;
DROP POLICY IF EXISTS "Admins can manage sales teams" ON public.sales_teams;

-- Create new non-recursive policies for sales_teams
CREATE POLICY "Admins can manage sales teams"
ON public.sales_teams
FOR ALL
TO authenticated
USING (public.has_role(auth.uid(), 'admin'))
WITH CHECK (public.has_role(auth.uid(), 'admin'));

CREATE POLICY "Team leads can view their teams"
ON public.sales_teams
FOR SELECT
TO authenticated
USING (team_lead_id = auth.uid());

CREATE POLICY "Team members can view their teams"
ON public.sales_teams
FOR SELECT
TO authenticated
USING (public.is_team_member(auth.uid(), id));

-- Drop existing problematic policies on sales_team_members
DROP POLICY IF EXISTS "Team leads can view their team" ON public.sales_team_members;
DROP POLICY IF EXISTS "Users can view their team membership" ON public.sales_team_members;
DROP POLICY IF EXISTS "Admins can manage team members" ON public.sales_team_members;

-- Create new non-recursive policies for sales_team_members
CREATE POLICY "Admins can manage team members"
ON public.sales_team_members
FOR ALL
TO authenticated
USING (public.has_role(auth.uid(), 'admin'))
WITH CHECK (public.has_role(auth.uid(), 'admin'));

CREATE POLICY "Users can view own team membership"
ON public.sales_team_members
FOR SELECT
TO authenticated
USING (user_id = auth.uid());

CREATE POLICY "Team leads can view their team members"
ON public.sales_team_members
FOR SELECT
TO authenticated
USING (public.is_team_lead(auth.uid(), team_id));

-- Fix quotation_tc_templates RLS - need insert policy for authenticated users
DROP POLICY IF EXISTS "Admins can manage TC templates" ON public.quotation_tc_templates;
DROP POLICY IF EXISTS "Users can view TC templates in their tenant" ON public.quotation_tc_templates;

-- Create proper policies for quotation_tc_templates
CREATE POLICY "Users can view TC templates in their tenant"
ON public.quotation_tc_templates
FOR SELECT
TO authenticated
USING (tenant_id = (SELECT tenant_id FROM profiles WHERE id = auth.uid()));

CREATE POLICY "Admins can insert TC templates"
ON public.quotation_tc_templates
FOR INSERT
TO authenticated
WITH CHECK (
  public.has_role(auth.uid(), 'admin') 
  AND tenant_id = (SELECT tenant_id FROM profiles WHERE id = auth.uid())
);

CREATE POLICY "Admins can update TC templates"
ON public.quotation_tc_templates
FOR UPDATE
TO authenticated
USING (
  public.has_role(auth.uid(), 'admin')
  AND tenant_id = (SELECT tenant_id FROM profiles WHERE id = auth.uid())
)
WITH CHECK (
  public.has_role(auth.uid(), 'admin')
  AND tenant_id = (SELECT tenant_id FROM profiles WHERE id = auth.uid())
);

CREATE POLICY "Admins can delete TC templates"
ON public.quotation_tc_templates
FOR DELETE
TO authenticated
USING (
  public.has_role(auth.uid(), 'admin')
  AND tenant_id = (SELECT tenant_id FROM profiles WHERE id = auth.uid())
);
