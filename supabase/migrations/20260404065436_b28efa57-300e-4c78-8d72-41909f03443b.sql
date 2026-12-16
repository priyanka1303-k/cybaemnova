INSERT INTO public.user_roles (user_id, role)
SELECT '4fab7103-9fe1-4bfb-8759-50cb639e5741'::uuid, 'super_admin'::app_role
WHERE EXISTS (SELECT 1 FROM auth.users WHERE id = '4fab7103-9fe1-4bfb-8759-50cb639e5741'::uuid)
ON CONFLICT (user_id, role) DO NOTHING;