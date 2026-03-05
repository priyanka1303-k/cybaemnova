
-- Drop the old restrictive INSERT policy
DROP POLICY IF EXISTS "Authenticated users can insert prospects" ON public.prospects;

-- Create new INSERT policy that includes all authorized roles
CREATE POLICY "Authenticated users can insert prospects" ON public.prospects
FOR INSERT TO authenticated
WITH CHECK (
  has_role(auth.uid(), 'admin'::app_role) OR
  has_role(auth.uid(), 'branch_manager'::app_role) OR
  has_role(auth.uid(), 'sales_executive'::app_role) OR
  has_role(auth.uid(), 'sales_manager'::app_role) OR
  has_role(auth.uid(), 'lead_partner'::app_role) OR
  has_role(auth.uid(), 'tenant_admin'::app_role)
);

-- Also fix UPDATE policy to allow managers and lead_partners to update their own created prospects
DROP POLICY IF EXISTS "Sales can update assigned prospects" ON public.prospects;

CREATE POLICY "Users can update prospects" ON public.prospects
FOR UPDATE TO authenticated
USING (
  has_role(auth.uid(), 'admin'::app_role) OR
  has_role(auth.uid(), 'branch_manager'::app_role) OR
  has_role(auth.uid(), 'tenant_admin'::app_role) OR
  has_role(auth.uid(), 'sales_manager'::app_role) OR
  assigned_sales_executive_id = auth.uid() OR
  created_by_user_id = auth.uid()
);

-- Fix SELECT for lead_partner: they should see prospects they created
DROP POLICY IF EXISTS "Sales can view prospects" ON public.prospects;

CREATE POLICY "Users can view prospects" ON public.prospects
FOR SELECT TO authenticated
USING (
  has_role(auth.uid(), 'admin'::app_role) OR
  has_role(auth.uid(), 'branch_manager'::app_role) OR
  has_role(auth.uid(), 'tenant_admin'::app_role) OR
  has_role(auth.uid(), 'sales_manager'::app_role) OR
  assigned_sales_executive_id = auth.uid() OR
  created_by_user_id = auth.uid() OR
  (assigned_sales_executive_id IS NULL AND source = 'ai_auto_discovery'::prospect_source)
);
