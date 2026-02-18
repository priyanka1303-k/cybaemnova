
-- Add ai_score and intent_signal columns to prospects table
ALTER TABLE public.prospects
  ADD COLUMN IF NOT EXISTS ai_score integer DEFAULT NULL,
  ADD COLUMN IF NOT EXISTS intent_signal text DEFAULT NULL,
  ADD COLUMN IF NOT EXISTS created_by_user_id uuid DEFAULT NULL,
  ADD COLUMN IF NOT EXISTS tags text[] DEFAULT NULL,
  ADD COLUMN IF NOT EXISTS is_converted boolean DEFAULT false;

-- Drop old overly restrictive RLS policies for sales/non-admin roles
DROP POLICY IF EXISTS "Sales can view assigned prospects" ON public.prospects;
DROP POLICY IF EXISTS "Sales can update assigned prospects" ON public.prospects;

-- New SELECT policy: sales executives can see their assigned prospects 
-- AND all AI-discovered unassigned prospects (for the team to work on)
CREATE POLICY "Sales can view prospects"
  ON public.prospects
  FOR SELECT
  TO authenticated
  USING (
    -- Admins/branch_managers see all (handled by separate policy)
    -- Sales executives see: their assigned prospects OR unassigned AI-discovered prospects
    (
      NOT (has_role(auth.uid(), 'admin'::app_role) OR has_role(auth.uid(), 'branch_manager'::app_role))
      AND (
        assigned_sales_executive_id = auth.uid()
        OR (assigned_sales_executive_id IS NULL AND source = 'ai_auto_discovery')
      )
    )
  );

-- Update policy for sales: can update their assigned prospects
CREATE POLICY "Sales can update assigned prospects"
  ON public.prospects
  FOR UPDATE
  TO authenticated
  USING (assigned_sales_executive_id = auth.uid());

-- Insert policy for authenticated users (sales executives adding manual prospects)
CREATE POLICY "Authenticated users can insert prospects"
  ON public.prospects
  FOR INSERT
  TO authenticated
  WITH CHECK (
    has_role(auth.uid(), 'admin'::app_role)
    OR has_role(auth.uid(), 'branch_manager'::app_role)
    OR has_role(auth.uid(), 'sales_executive'::app_role)
  );
