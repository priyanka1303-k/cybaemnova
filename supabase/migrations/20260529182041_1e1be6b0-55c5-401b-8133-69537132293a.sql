INSERT INTO public.custom_roles (role_key, role_name, description, role_type, is_system_role, is_active, display_order)
VALUES
  ('itsm_team_lead', 'ITSM Team Lead', 'Leads an ITSM team; manages team tickets, visits and SLAs', 'support', true, true, 110),
  ('itsm_system_admin', 'ITSM System Admin', 'Full ITSM administrative access across tickets, engineers, assets and reports', 'support', true, true, 111)
ON CONFLICT (role_key) DO UPDATE SET
  role_name = EXCLUDED.role_name,
  description = EXCLUDED.description,
  role_type = EXCLUDED.role_type,
  is_active = true;