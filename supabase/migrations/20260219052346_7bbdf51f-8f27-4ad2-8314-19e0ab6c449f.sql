
-- Step 1: Create Cybaem Tech tenant with required slug
INSERT INTO public.tenants (id, name, slug, status, plan, created_at, updated_at)
VALUES ('a1b2c3d4-e5f6-7890-abcd-ef1234567890', 'Cybaem Tech', 'cybaemtech', 'active', 'free', now(), now())
ON CONFLICT (id) DO NOTHING;

-- Step 2: Restore all profiles from auth.users (only for users that exist in auth.users)
INSERT INTO public.profiles (id, email, full_name, tenant_id, is_active, user_status, created_at, updated_at)
SELECT v.id::uuid, v.email, v.full_name, v.tenant_id::uuid, v.is_active, v.user_status, now(), now()
FROM (VALUES
  -- Cybaem Tech users
  ('ae6890af-f456-44b4-b5af-20aa05bfd43c', 'rohan@cybaemtech.com', 'rohan', 'a1b2c3d4-e5f6-7890-abcd-ef1234567890', true, 'active'),
  ('7e41f4b5-7ae0-4b1c-b897-163b866f21ed', 'sysadmin@cybaemtech.com', 'priyanka', 'a1b2c3d4-e5f6-7890-abcd-ef1234567890', true, 'active'),
  ('c35ada5a-25ee-49e8-982d-dc3158e48c26', 'sysadmin1@cybaemtech.com', 'priyanka1', 'a1b2c3d4-e5f6-7890-abcd-ef1234567890', true, 'active'),
  ('17cc1900-af8c-4bf5-973c-8bdc35ef96e7', 'priyanka.k@cybaemtech.com', 'Priyanka', 'a1b2c3d4-e5f6-7890-abcd-ef1234567890', true, 'active'),
  ('e2e70a1f-4f29-4d42-b1b0-79813a958f63', 'akshay.navle@cybaemtech.com', 'Akshay', 'a1b2c3d4-e5f6-7890-abcd-ef1234567890', true, 'active'),
  ('ae897cc6-aa3b-4665-8ab2-a52ea80fb10e', 'rohanbhosale@cybaemtech.com', 'Rohan Bhosale', 'a1b2c3d4-e5f6-7890-abcd-ef1234567890', true, 'active'),
  ('f3f7cae7-10ee-410e-adbb-019a53f5a0fe', 'sachin.aghao@cybaemtech.com', 'Sachin Aghao', 'a1b2c3d4-e5f6-7890-abcd-ef1234567890', true, 'active'),
  ('795213d3-494c-4f3e-8709-d43c90bb2ce0', 'yogesh.joshi@cybaemtech.com', 'Yogesh Joshi', 'a1b2c3d4-e5f6-7890-abcd-ef1234567890', true, 'active'),
  ('e7a45d23-c310-410d-8d19-a9c9aa210ab8', 'pratiksha.gawali@cybaemtech.com', 'Pratiksha Gawali', 'a1b2c3d4-e5f6-7890-abcd-ef1234567890', true, 'active'),
  ('cb21ba1a-418f-4f33-ad29-b76794fb8a04', 'lead@cybaemtech.com', 'lead partner', 'a1b2c3d4-e5f6-7890-abcd-ef1234567890', true, 'active'),
  -- Default/demo company users
  ('4fab7103-9fe1-4bfb-8759-50cb639e5741', 'admin@company.com', 'admin', '00000000-0000-0000-0000-000000000001', true, 'active'),
  ('887f4384-9df1-4491-9106-0d4da6835276', 'sales@company.com', 'sales', '00000000-0000-0000-0000-000000000001', true, 'active'),
  ('94a6c209-e21b-4293-afa5-71540dc52ddc', 'team@company.com', 'team', '00000000-0000-0000-0000-000000000001', true, 'active'),
  ('bc0b2105-fc0e-4f0e-8bf4-139cd2ae7e05', 'client@company.com', 'Client', '00000000-0000-0000-0000-000000000001', true, 'active'),
  ('e01f20e5-348b-412d-bd82-47181f19e8dc', 'demo@company.com', 'demo', '00000000-0000-0000-0000-000000000001', true, 'active'),
  -- Other tenant users
  ('1e252aa2-126b-477f-ae2c-6cdeb840b410', 'sales@skilltonit.com', 'ROHAN', 'eefd4084-314a-4521-a500-d65836b892aa', true, 'active'),
  ('67f5ed07-e10f-4ad7-9eeb-db340b56c212', 'admin@brightpath.co', 'James Wilson', '65c4d43f-896d-4a4f-8fad-ab8c9539f509', true, 'active'),
  ('28c09e74-8464-4586-879d-010dae76f5cc', 'admin@globaledge.com', 'Sarah Johnson', '935f3e12-ce99-4a18-ba23-5165dfb4d4a0', true, 'active'),
  ('75108746-547e-4034-a3b2-2caa5c12c076', 'admin@technova.io', 'Amit Sharma', '7890b6af-5629-4d4a-ad13-b941bf7ee6d5', true, 'active'),
  ('b374761a-4b46-40d2-9a50-26fe2b6bb063', 'eeoo@2343.in', 'rioaj', '00000000-0000-0000-0000-000000000001', true, 'active'),
  ('b87364ba-b040-44b7-977b-6d4e4c13c0e5', 'sadefw@121133.in', 'werw', '00000000-0000-0000-0000-000000000001', true, 'active'),
  ('8d63e6c5-a3c6-4aaf-9cd9-fcfda340830f', 'test@example.com', 'Test User', '00000000-0000-0000-0000-000000000001', true, 'active'),
  ('4d24ee22-8dd4-40fc-97bb-8dc95b6ab5a1', 'admin@reqgen.com', 'priyankak', '00000000-0000-0000-0000-000000000001', true, 'active')
) AS v(id, email, full_name, tenant_id, is_active, user_status)
WHERE EXISTS (SELECT 1 FROM auth.users u WHERE u.id = v.id::uuid)
ON CONFLICT (id) DO UPDATE SET
  email = EXCLUDED.email,
  full_name = EXCLUDED.full_name,
  tenant_id = COALESCE(profiles.tenant_id, EXCLUDED.tenant_id),
  updated_at = now();

-- Step 3: Restore user_roles (only for users that exist in auth.users)
INSERT INTO public.user_roles (user_id, role)
SELECT v.user_id::uuid, v.role::app_role
FROM (VALUES
  ('ae6890af-f456-44b4-b5af-20aa05bfd43c', 'admin'),
  ('7e41f4b5-7ae0-4b1c-b897-163b866f21ed', 'admin'),
  ('c35ada5a-25ee-49e8-982d-dc3158e48c26', 'admin'),
  ('17cc1900-af8c-4bf5-973c-8bdc35ef96e7', 'admin'),
  ('e2e70a1f-4f29-4d42-b1b0-79813a958f63', 'admin'),
  ('ae897cc6-aa3b-4665-8ab2-a52ea80fb10e', 'founder'),
  ('f3f7cae7-10ee-410e-adbb-019a53f5a0fe', 'branch_manager'),
  ('795213d3-494c-4f3e-8709-d43c90bb2ce0', 'sales_executive'),
  ('e7a45d23-c310-410d-8d19-a9c9aa210ab8', 'sales_executive'),
  ('cb21ba1a-418f-4f33-ad29-b76794fb8a04', 'lead_partner'),
  ('4fab7103-9fe1-4bfb-8759-50cb639e5741', 'admin'),
  ('887f4384-9df1-4491-9106-0d4da6835276', 'sales_executive'),
  ('94a6c209-e21b-4293-afa5-71540dc52ddc', 'delivery'),
  ('bc0b2105-fc0e-4f0e-8bf4-139cd2ae7e05', 'client'),
  ('e01f20e5-348b-412d-bd82-47181f19e8dc', 'branch_manager'),
  ('1e252aa2-126b-477f-ae2c-6cdeb840b410', 'admin'),
  ('67f5ed07-e10f-4ad7-9eeb-db340b56c212', 'admin'),
  ('28c09e74-8464-4586-879d-010dae76f5cc', 'admin'),
  ('75108746-547e-4034-a3b2-2caa5c12c076', 'admin'),
  ('b374761a-4b46-40d2-9a50-26fe2b6bb063', 'sales_executive'),
  ('b87364ba-b040-44b7-977b-6d4e4c13c0e5', 'delivery'),
  ('8d63e6c5-a3c6-4aaf-9cd9-fcfda340830f', 'sales_executive'),
  ('4d24ee22-8dd4-40fc-97bb-8dc95b6ab5a1', 'admin')
) AS v(user_id, role)
WHERE EXISTS (SELECT 1 FROM auth.users u WHERE u.id = v.user_id::uuid)
ON CONFLICT (user_id, role) DO NOTHING;

-- Step 4: Fix auth trigger to auto-create profiles on new signups
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_tenant_id UUID;
  v_role TEXT;
BEGIN
  v_tenant_id := COALESCE(
    (NEW.raw_user_meta_data->>'tenant_id')::UUID,
    '00000000-0000-0000-0000-000000000001'::UUID
  );
  v_role := COALESCE(NEW.raw_user_meta_data->>'role', 'sales_executive');

  INSERT INTO public.profiles (id, email, full_name, tenant_id, is_active, user_status, created_at, updated_at)
  VALUES (
    NEW.id,
    NEW.email,
    COALESCE(NEW.raw_user_meta_data->>'full_name', NEW.email),
    v_tenant_id,
    true,
    'active',
    now(),
    now()
  )
  ON CONFLICT (id) DO NOTHING;

  INSERT INTO public.user_roles (user_id, role)
  VALUES (NEW.id, v_role::app_role)
  ON CONFLICT (user_id, role) DO NOTHING;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();
