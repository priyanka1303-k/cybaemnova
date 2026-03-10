INSERT INTO public.custom_roles (role_key, role_name, description, role_type, is_system_role, is_active, display_order)
VALUES ('hr_executive', 'HR Executive', 'HR department role with access to recruitment, onboarding, and HR task management', 'executive', true, true, 19)
ON CONFLICT (role_key) DO NOTHING;