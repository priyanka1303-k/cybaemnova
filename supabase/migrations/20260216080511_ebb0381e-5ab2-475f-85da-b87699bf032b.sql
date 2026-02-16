-- Add created_by_user_id column if missing
ALTER TABLE public.leads ADD COLUMN IF NOT EXISTS created_by_user_id UUID;

-- Drop existing lead_partner policies to recreate with tenant isolation
DROP POLICY IF EXISTS "lead_partner_select_own_leads" ON public.leads;
DROP POLICY IF EXISTS "lead_partner_insert_leads" ON public.leads;
DROP POLICY IF EXISTS "lead_partner_update_own_leads" ON public.leads;

-- Recreate with tenant_id + created_by_user_id enforcement
CREATE POLICY "lead_partner_select_own_leads"
ON public.leads FOR SELECT TO authenticated
USING (
  EXISTS (SELECT 1 FROM public.user_roles WHERE user_id = auth.uid() AND role = 'lead_partner')
  AND tenant_id = (SELECT tenant_id FROM public.profiles WHERE id = auth.uid())
  AND partner_id = auth.uid()
);

CREATE POLICY "lead_partner_insert_leads"
ON public.leads FOR INSERT TO authenticated
WITH CHECK (
  EXISTS (SELECT 1 FROM public.user_roles WHERE user_id = auth.uid() AND role = 'lead_partner')
  AND tenant_id = (SELECT tenant_id FROM public.profiles WHERE id = auth.uid())
  AND partner_id = auth.uid()
  AND created_by_user_id = auth.uid()
);

CREATE POLICY "lead_partner_update_own_leads"
ON public.leads FOR UPDATE TO authenticated
USING (
  EXISTS (SELECT 1 FROM public.user_roles WHERE user_id = auth.uid() AND role = 'lead_partner')
  AND tenant_id = (SELECT tenant_id FROM public.profiles WHERE id = auth.uid())
  AND partner_id = auth.uid()
);