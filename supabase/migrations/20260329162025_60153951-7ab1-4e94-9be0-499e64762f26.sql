-- Fix overly permissive INSERT policies
DROP POLICY IF EXISTS "auth_insert_proposal_approvals" ON public.proposal_approvals;
CREATE POLICY "proposal_approvals_insert_tenant" ON public.proposal_approvals
FOR INSERT TO authenticated
WITH CHECK (tenant_id = get_user_tenant_id(auth.uid()));

DROP POLICY IF EXISTS "auth_update_proposal_approvals" ON public.proposal_approvals;
CREATE POLICY "proposal_approvals_update_tenant" ON public.proposal_approvals
FOR UPDATE TO authenticated
USING (tenant_id = get_user_tenant_id(auth.uid()));

DROP POLICY IF EXISTS "auth_insert_proposal_esign" ON public.proposal_esign;
CREATE POLICY "proposal_esign_insert_tenant" ON public.proposal_esign
FOR INSERT TO authenticated
WITH CHECK (tenant_id = get_user_tenant_id(auth.uid()));

DROP POLICY IF EXISTS "auth_update_proposal_esign" ON public.proposal_esign;
CREATE POLICY "proposal_esign_update_tenant" ON public.proposal_esign
FOR UPDATE TO authenticated
USING (tenant_id = get_user_tenant_id(auth.uid()));

-- Create comprehensive audit trigger function
CREATE OR REPLACE FUNCTION public.fn_audit_trigger()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_tenant_id uuid;
  v_user_id uuid;
  v_old_data jsonb;
  v_new_data jsonb;
BEGIN
  -- Get current user
  v_user_id := auth.uid();
  
  -- Determine tenant_id from record
  IF TG_OP = 'DELETE' THEN
    v_old_data := to_jsonb(OLD);
    v_tenant_id := (v_old_data->>'tenant_id')::uuid;
  ELSE
    v_new_data := to_jsonb(NEW);
    v_tenant_id := (v_new_data->>'tenant_id')::uuid;
  END IF;

  IF TG_OP = 'UPDATE' THEN
    v_old_data := to_jsonb(OLD);
  END IF;

  -- Skip if no tenant context
  IF v_tenant_id IS NULL THEN
    IF TG_OP = 'DELETE' THEN RETURN OLD; ELSE RETURN NEW; END IF;
  END IF;

  INSERT INTO public.audit_logs (
    tenant_id, user_id, action, entity_type, entity_id,
    old_values, new_values, ip_address
  ) VALUES (
    v_tenant_id,
    v_user_id,
    lower(TG_OP),
    TG_TABLE_NAME,
    CASE 
      WHEN TG_OP = 'DELETE' THEN (v_old_data->>'id')::uuid
      ELSE (v_new_data->>'id')::uuid
    END,
    v_old_data,
    v_new_data,
    current_setting('request.headers', true)::json->>'x-forwarded-for'
  );

  IF TG_OP = 'DELETE' THEN RETURN OLD; ELSE RETURN NEW; END IF;
END;
$$;

-- Apply audit triggers to critical tables
DO $$
DECLARE
  tbl text;
  tables text[] := ARRAY[
    'leads', 'closures', 'clients', 'prospects', 'quotations',
    'projects', 'tasks', 'invoices', 'assets', 'services'
  ];
BEGIN
  FOREACH tbl IN ARRAY tables
  LOOP
    EXECUTE format('DROP TRIGGER IF EXISTS trg_audit_%s ON public.%I', tbl, tbl);
    EXECUTE format(
      'CREATE TRIGGER trg_audit_%s AFTER INSERT OR UPDATE OR DELETE ON public.%I FOR EACH ROW EXECUTE FUNCTION fn_audit_trigger()',
      tbl, tbl
    );
  END LOOP;
END $$;

-- Add role visibility column to audit_logs for RBAC filtering
ALTER TABLE public.audit_logs ADD COLUMN IF NOT EXISTS performed_by_role text;
ALTER TABLE public.audit_logs ADD COLUMN IF NOT EXISTS user_agent text;
ALTER TABLE public.audit_logs ADD COLUMN IF NOT EXISTS session_id text;
ALTER TABLE public.audit_logs ADD COLUMN IF NOT EXISTS severity text DEFAULT 'info';