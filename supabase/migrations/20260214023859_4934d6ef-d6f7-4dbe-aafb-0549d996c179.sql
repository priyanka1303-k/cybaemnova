
CREATE OR REPLACE FUNCTION public.log_client_data_change()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  INSERT INTO public.client_data_audit_log (
    tenant_id, client_id, changed_by, change_type, old_values, new_values, change_source
  ) VALUES (
    NEW.tenant_id,
    NEW.id,
    COALESCE(auth.uid(), NEW.primary_sales_executive_id),
    CASE TG_OP WHEN 'INSERT' THEN 'create' WHEN 'UPDATE' THEN 'update' WHEN 'DELETE' THEN 'delete' ELSE lower(TG_OP) END,
    CASE WHEN TG_OP = 'UPDATE' THEN to_jsonb(OLD) ELSE '{}' END,
    to_jsonb(NEW),
    'system'
  );
  RETURN NEW;
END;
$$;
