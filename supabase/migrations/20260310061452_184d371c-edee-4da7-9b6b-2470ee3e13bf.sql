-- Add new department roles to app_role enum
ALTER TYPE public.app_role ADD VALUE IF NOT EXISTS 'project_manager';
ALTER TYPE public.app_role ADD VALUE IF NOT EXISTS 'technical_engineer';
ALTER TYPE public.app_role ADD VALUE IF NOT EXISTS 'finance';
ALTER TYPE public.app_role ADD VALUE IF NOT EXISTS 'digital_marketing';
ALTER TYPE public.app_role ADD VALUE IF NOT EXISTS 'support_itsm';

-- Insert new roles into custom_roles table
INSERT INTO public.custom_roles (role_key, role_name, description, role_type, is_system_role, is_active, display_order)
VALUES
  ('project_manager', 'Project Manager', 'Manages project delivery, timelines, sprints, and team assignments', 'manager', true, true, 14),
  ('technical_engineer', 'Technical Engineer', 'Handles technical implementation, tasks, and engineering delivery', 'executive', true, true, 15),
  ('finance', 'Finance', 'Manages invoices, payments, billing, and financial reports', 'support', true, true, 16),
  ('digital_marketing', 'Digital Marketing Executive', 'Manages campaigns, lead generation analytics, and marketing dashboards', 'executive', true, true, 17),
  ('support_itsm', 'Support / ITSM', 'Handles support tickets, SLA monitoring, and IT service management', 'support', true, true, 18)
ON CONFLICT (role_key) DO NOTHING;