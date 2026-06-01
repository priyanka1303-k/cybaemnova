
-- Create the upload@cybaemtech.com user with data_uploader role
DO $$
DECLARE
  v_user_id uuid;
  v_tenant_id uuid := '59c3ebdf-bca2-47b1-ae74-34819a718946';
  v_email text := 'upload@cybaemtech.com';
  v_password text := 'UpCB@123';
BEGIN
  SELECT id INTO v_user_id FROM auth.users WHERE email = v_email;

  IF v_user_id IS NULL THEN
    v_user_id := gen_random_uuid();
    INSERT INTO auth.users (
      instance_id, id, aud, role, email, encrypted_password,
      email_confirmed_at, raw_app_meta_data, raw_user_meta_data,
      created_at, updated_at, confirmation_token, email_change,
      email_change_token_new, recovery_token
    ) VALUES (
      '00000000-0000-0000-0000-000000000000', v_user_id, 'authenticated', 'authenticated',
      v_email, crypt(v_password, gen_salt('bf')),
      now(), '{"provider":"email","providers":["email"]}'::jsonb,
      jsonb_build_object('full_name','Data Upload User','role','data_uploader'),
      now(), now(), '', '', '', ''
    );

    INSERT INTO auth.identities (id, user_id, identity_data, provider, provider_id, last_sign_in_at, created_at, updated_at)
    VALUES (gen_random_uuid(), v_user_id,
      jsonb_build_object('sub', v_user_id::text, 'email', v_email, 'email_verified', true),
      'email', v_user_id::text, now(), now(), now());
  END IF;

  INSERT INTO public.profiles (id, email, full_name, tenant_id, is_active, lifecycle_state, user_status)
  VALUES (v_user_id, v_email, 'Data Upload User', v_tenant_id, true, 'active', 'active')
  ON CONFLICT (id) DO UPDATE SET tenant_id = EXCLUDED.tenant_id, is_active = true;

  INSERT INTO public.user_roles (user_id, role)
  VALUES (v_user_id, 'data_uploader'::public.app_role)
  ON CONFLICT (user_id, role) DO NOTHING;
END $$;
