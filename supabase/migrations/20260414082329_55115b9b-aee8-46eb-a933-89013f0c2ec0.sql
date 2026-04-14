CREATE OR REPLACE FUNCTION public.fn_audit_trigger()
RETURNS trigger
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

  -- Skip audit log if no user context (service role / automation operations)
  IF v_user_id IS NULL THEN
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