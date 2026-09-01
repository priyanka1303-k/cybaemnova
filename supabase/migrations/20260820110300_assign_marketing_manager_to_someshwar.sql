-- Migration: Ensure marketing_manager role exists and assign it to user Someshwar Jalkotkar

ALTER TYPE public.app_role ADD VALUE IF NOT EXISTS 'marketing_manager';

DO $$
DECLARE
  v_user_id UUID;
BEGIN
  -- Search for user Someshwar Jalkotkar in profiles
  SELECT id INTO v_user_id
  FROM public.profiles
  WHERE lower(full_name) LIKE '%someshwar jalkotkar%'
     OR lower(full_name) LIKE '%someshwar%'
     OR lower(email) LIKE '%someshwar%'
  LIMIT 1;

  IF v_user_id IS NOT NULL THEN
    -- Clear existing role and assign marketing_manager
    DELETE FROM public.user_roles WHERE user_id = v_user_id;

    INSERT INTO public.user_roles (user_id, role)
    VALUES (v_user_id, 'marketing_manager'::public.app_role)
    ON CONFLICT (user_id, role) DO NOTHING;
  END IF;
END $$;
