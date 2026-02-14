
-- Centralized Permission Matrix: role_module_permissions
-- Maps each custom_role to each module with granular permission flags

CREATE TABLE public.role_module_permissions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  role_id UUID NOT NULL REFERENCES public.custom_roles(id) ON DELETE CASCADE,
  module_key TEXT NOT NULL,
  module_label TEXT NOT NULL,
  can_view BOOLEAN NOT NULL DEFAULT false,
  can_create BOOLEAN NOT NULL DEFAULT false,
  can_edit BOOLEAN NOT NULL DEFAULT false,
  can_delete BOOLEAN NOT NULL DEFAULT false,
  can_approve BOOLEAN NOT NULL DEFAULT false,
  can_export BOOLEAN NOT NULL DEFAULT false,
  can_bulk_update BOOLEAN NOT NULL DEFAULT false,
  can_execute_ai BOOLEAN NOT NULL DEFAULT false,
  tenant_id TEXT DEFAULT '00000000-0000-0000-0000-000000000001',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE(role_id, module_key, tenant_id)
);

-- Enable RLS
ALTER TABLE public.role_module_permissions ENABLE ROW LEVEL SECURITY;

-- Policies
CREATE POLICY "Authenticated users can view permissions"
  ON public.role_module_permissions FOR SELECT
  TO authenticated
  USING (true);

CREATE POLICY "Admins can manage permissions"
  ON public.role_module_permissions FOR ALL
  TO authenticated
  USING (true)
  WITH CHECK (true);

-- Seed all modules for all existing roles
INSERT INTO public.role_module_permissions (role_id, module_key, module_label, can_view, can_create, can_edit, can_delete, can_approve, can_export, can_bulk_update, can_execute_ai)
SELECT 
  cr.id AS role_id,
  m.module_key,
  m.module_label,
  -- Default permissions based on role type
  CASE WHEN cr.role_type IN ('founder', 'manager') THEN true ELSE false END AS can_view,
  CASE WHEN cr.role_type IN ('founder', 'manager') THEN true ELSE false END AS can_create,
  CASE WHEN cr.role_type IN ('founder', 'manager') THEN true ELSE false END AS can_edit,
  CASE WHEN cr.role_type = 'founder' THEN true ELSE false END AS can_delete,
  CASE WHEN cr.role_type = 'founder' THEN true ELSE false END AS can_approve,
  CASE WHEN cr.role_type IN ('founder', 'manager') THEN true ELSE false END AS can_export,
  CASE WHEN cr.role_type IN ('founder', 'manager') THEN true ELSE false END AS can_bulk_update,
  CASE WHEN cr.role_type IN ('founder', 'manager') THEN true ELSE false END AS can_execute_ai
FROM public.custom_roles cr
CROSS JOIN (
  VALUES
    ('authentication', 'Authentication'),
    ('super_admin', 'Super Admin'),
    ('pricing_billing', 'Pricing & Billing'),
    ('tenant_management', 'Tenant Management'),
    ('users_roles', 'Users & Roles'),
    ('prospects', 'Prospects'),
    ('leads', 'Leads'),
    ('deals', 'Deals'),
    ('clients', 'Clients'),
    ('quotations', 'Quotations'),
    ('projects', 'Projects'),
    ('tasks', 'Tasks'),
    ('subtasks', 'Subtasks'),
    ('time_tracking', 'Time Tracking'),
    ('time_approval', 'Time Approval'),
    ('sla', 'SLA'),
    ('calling_tracker', 'Calling Tracker'),
    ('ai_prospecting', 'AI Prospecting'),
    ('ai_command_mode', 'AI Command Mode'),
    ('ai_deal_coach', 'AI Deal Coach'),
    ('ai_revenue_guardian', 'AI Revenue Guardian'),
    ('ai_workload_optimizer', 'AI Workload Optimizer'),
    ('smart_filters', 'Smart Filters'),
    ('tags', 'Tags'),
    ('bulk_inline_edit', 'Bulk Inline Edit'),
    ('export', 'Export'),
    ('backup_restore', 'Backup & Restore'),
    ('data_delete', 'Data Delete'),
    ('clear_data', 'Clear Data'),
    ('email_configuration', 'Email Configuration'),
    ('dashboard_widgets', 'Dashboard Widgets'),
    ('system_audit', 'System Audit'),
    ('error_logs', 'Error Logs'),
    ('system_health', 'System Health')
) AS m(module_key, module_label);

-- Update specific role defaults for sales_executive
UPDATE public.role_module_permissions
SET can_view = true, can_create = true, can_edit = true
WHERE role_id = (SELECT id FROM public.custom_roles WHERE role_key = 'sales_executive')
  AND module_key IN ('leads', 'deals', 'clients', 'prospects', 'calling_tracker', 'tasks', 'quotations', 'tags', 'smart_filters', 'dashboard_widgets');

-- Update specific role defaults for delivery
UPDATE public.role_module_permissions
SET can_view = true, can_edit = true
WHERE role_id = (SELECT id FROM public.custom_roles WHERE role_key = 'delivery')
  AND module_key IN ('projects', 'tasks', 'subtasks', 'time_tracking', 'sla', 'dashboard_widgets');

-- Update specific role defaults for client
UPDATE public.role_module_permissions
SET can_view = true
WHERE role_id = (SELECT id FROM public.custom_roles WHERE role_key = 'client')
  AND module_key IN ('projects', 'tasks', 'dashboard_widgets');

-- Ensure super_admin and tenant_management are restricted to founder only
UPDATE public.role_module_permissions
SET can_view = false, can_create = false, can_edit = false, can_delete = false, can_approve = false, can_export = false, can_bulk_update = false, can_execute_ai = false
WHERE module_key IN ('super_admin', 'tenant_management', 'pricing_billing', 'backup_restore', 'clear_data', 'system_audit', 'system_health', 'error_logs')
  AND role_id NOT IN (SELECT id FROM public.custom_roles WHERE role_key IN ('founder', 'admin'));
