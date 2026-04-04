INSERT INTO public.user_roles (user_id, role)
VALUES ('4fab7103-9fe1-4bfb-8759-50cb639e5741', 'super_admin')
ON CONFLICT (user_id, role) DO NOTHING;