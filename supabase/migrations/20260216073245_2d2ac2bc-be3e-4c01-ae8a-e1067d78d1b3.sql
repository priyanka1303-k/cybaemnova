
-- 1. Add partner columns to leads (may already exist from earlier failed attempt)
ALTER TABLE public.leads ADD COLUMN IF NOT EXISTS partner_id UUID REFERENCES auth.users(id);
ALTER TABLE public.leads ADD COLUMN IF NOT EXISTS created_by_role TEXT;
CREATE INDEX IF NOT EXISTS idx_leads_partner_id ON public.leads(partner_id);

-- 2. Update check constraint for custom_roles
ALTER TABLE public.custom_roles DROP CONSTRAINT IF EXISTS custom_roles_role_type_check;
ALTER TABLE public.custom_roles ADD CONSTRAINT custom_roles_role_type_check 
  CHECK (role_type IN ('manager', 'client', 'founder', 'executive', 'support', 'partner'));

-- 3. Insert lead_partner custom role
INSERT INTO public.custom_roles (role_key, role_name, description, role_type, is_system_role, is_active, tenant_id)
VALUES ('lead_partner', 'Lead Partner', 'External lead generation partner with restricted access', 'partner', true, true, '00000000-0000-0000-0000-000000000001')
ON CONFLICT (role_key) DO NOTHING;

-- 4. Insert role_module_permissions
INSERT INTO public.role_module_permissions (role_id, module_key, module_label, can_view, can_create, can_edit, can_delete, can_approve, can_export, can_bulk_update, can_execute_ai)
SELECT cr.id, 'leads', 'Leads', true, true, false, false, false, false, false, false
FROM public.custom_roles cr
WHERE cr.role_key = 'lead_partner'
  AND NOT EXISTS (
    SELECT 1 FROM public.role_module_permissions rmp WHERE rmp.role_id = cr.id AND rmp.module_key = 'leads'
  );

-- 5. Insert role_module_access
INSERT INTO public.role_module_access (role_id, module_key, module_name, has_access, tenant_id)
SELECT cr.id, 'dashboard', 'Dashboard', true, '00000000-0000-0000-0000-000000000001'
FROM public.custom_roles cr WHERE cr.role_key = 'lead_partner'
  AND NOT EXISTS (SELECT 1 FROM public.role_module_access rma WHERE rma.role_id = cr.id AND rma.module_key = 'dashboard');

INSERT INTO public.role_module_access (role_id, module_key, module_name, has_access, tenant_id)
SELECT cr.id, 'leads', 'Leads', true, '00000000-0000-0000-0000-000000000001'
FROM public.custom_roles cr WHERE cr.role_key = 'lead_partner'
  AND NOT EXISTS (SELECT 1 FROM public.role_module_access rma WHERE rma.role_id = cr.id AND rma.module_key = 'leads');

-- 6. RLS policies for lead_partner
CREATE POLICY "lead_partner_select_own_leads"
ON public.leads FOR SELECT TO authenticated
USING (
  EXISTS (SELECT 1 FROM public.user_roles WHERE user_id = auth.uid() AND role = 'lead_partner')
  AND partner_id = auth.uid()
);

CREATE POLICY "lead_partner_insert_leads"
ON public.leads FOR INSERT TO authenticated
WITH CHECK (
  EXISTS (SELECT 1 FROM public.user_roles WHERE user_id = auth.uid() AND role = 'lead_partner')
  AND partner_id = auth.uid()
);

CREATE POLICY "lead_partner_update_own_leads"
ON public.leads FOR UPDATE TO authenticated
USING (
  EXISTS (SELECT 1 FROM public.user_roles WHERE user_id = auth.uid() AND role = 'lead_partner')
  AND partner_id = auth.uid()
);
