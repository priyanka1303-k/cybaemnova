
-- Phase 2.2: enforce tenant_id integrity at the DB layer.

CREATE OR REPLACE FUNCTION public.enforce_tenant_id()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  caller_tenant uuid;
BEGIN
  caller_tenant := public.get_user_tenant_id(auth.uid());

  IF TG_OP = 'INSERT' THEN
    -- Auto-fill missing tenant_id from caller's profile (when caller is authenticated)
    IF NEW.tenant_id IS NULL AND caller_tenant IS NOT NULL THEN
      NEW.tenant_id := caller_tenant;
    END IF;
    RETURN NEW;
  END IF;

  IF TG_OP = 'UPDATE' THEN
    -- Block silent tenant migration. Super-admin may override.
    IF OLD.tenant_id IS DISTINCT FROM NEW.tenant_id
       AND NOT public.is_super_admin(auth.uid()) THEN
      RAISE EXCEPTION 'tenant_id is immutable on % (record %)', TG_TABLE_NAME, OLD.id
        USING ERRCODE = '42501';
    END IF;
    RETURN NEW;
  END IF;

  RETURN NEW;
END;
$$;

DO $$
DECLARE
  t text;
  tables text[] := ARRAY[
    'leads','closures','sub_deals','clients','support_tickets','invoices',
    'gst_invoices','quotations','proposals','hr_employees','projects',
    'ai_prospects','assets','portal_companies','portal_users'
  ];
BEGIN
  FOREACH t IN ARRAY tables LOOP
    EXECUTE format('DROP TRIGGER IF EXISTS trg_enforce_tenant_id ON public.%I', t);
    EXECUTE format($f$
      CREATE TRIGGER trg_enforce_tenant_id
      BEFORE INSERT OR UPDATE ON public.%I
      FOR EACH ROW EXECUTE FUNCTION public.enforce_tenant_id()
    $f$, t);
  END LOOP;
END $$;
