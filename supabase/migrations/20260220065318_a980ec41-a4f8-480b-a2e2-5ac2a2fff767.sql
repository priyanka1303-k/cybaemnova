
CREATE OR REPLACE FUNCTION public.log_ownership_change()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  -- Log sales executive assignment change for leads
  IF TG_TABLE_NAME = 'leads' AND 
     OLD.sales_executive_id IS DISTINCT FROM NEW.sales_executive_id THEN
    INSERT INTO public.ownership_change_logs 
      (entity_type, entity_id, change_type, old_user_id, new_user_id, changed_by)
    VALUES 
      ('lead', NEW.id, 'assignment', OLD.sales_executive_id, NEW.sales_executive_id, auth.uid());
  END IF;

  -- Log secondary user change for leads
  IF TG_TABLE_NAME = 'leads' AND 
     OLD.secondary_user_id IS DISTINCT FROM NEW.secondary_user_id THEN
    INSERT INTO public.ownership_change_logs 
      (entity_type, entity_id, change_type, old_user_id, new_user_id, changed_by)
    VALUES 
      ('lead', NEW.id, 'secondary_user', OLD.secondary_user_id, NEW.secondary_user_id, auth.uid());
  END IF;

  -- Log sales executive assignment change for closures
  IF TG_TABLE_NAME = 'closures' AND 
     OLD.sales_executive_id IS DISTINCT FROM NEW.sales_executive_id THEN
    INSERT INTO public.ownership_change_logs 
      (entity_type, entity_id, change_type, old_user_id, new_user_id, changed_by)
    VALUES 
      ('closure', NEW.id, 'assignment', OLD.sales_executive_id, NEW.sales_executive_id, auth.uid());
  END IF;

  -- Log secondary user change for closures
  IF TG_TABLE_NAME = 'closures' AND 
     OLD.secondary_user_id IS DISTINCT FROM NEW.secondary_user_id THEN
    INSERT INTO public.ownership_change_logs 
      (entity_type, entity_id, change_type, old_user_id, new_user_id, changed_by)
    VALUES 
      ('closure', NEW.id, 'secondary_user', OLD.secondary_user_id, NEW.secondary_user_id, auth.uid());
  END IF;

  -- Log delivery owner change for closures ONLY (leads table has no delivery_owner_id)
  IF TG_TABLE_NAME = 'closures' THEN
    BEGIN
      IF OLD.delivery_owner_id IS DISTINCT FROM NEW.delivery_owner_id THEN
        INSERT INTO public.ownership_change_logs 
          (entity_type, entity_id, change_type, old_user_id, new_user_id, changed_by)
        VALUES 
          ('closure', NEW.id, 'delivery_owner', OLD.delivery_owner_id, NEW.delivery_owner_id, auth.uid());
      END IF;
    EXCEPTION WHEN undefined_column THEN
      -- Column doesn't exist, skip silently
      NULL;
    END;
  END IF;

  -- Log reference changes
  IF TG_TABLE_NAME IN ('leads', 'closures') THEN
    IF OLD.reference_type IS DISTINCT FROM NEW.reference_type OR
       OLD.reference_name IS DISTINCT FROM NEW.reference_name OR
       OLD.reference_mobile IS DISTINCT FROM NEW.reference_mobile THEN
      INSERT INTO public.ownership_change_logs 
        (entity_type, entity_id, change_type, old_value, new_value, changed_by)
      VALUES 
        (TG_TABLE_NAME, NEW.id, 'reference', 
         jsonb_build_object('type', OLD.reference_type, 'name', OLD.reference_name, 'mobile', OLD.reference_mobile),
         jsonb_build_object('type', NEW.reference_type, 'name', NEW.reference_name, 'mobile', NEW.reference_mobile),
         auth.uid());
    END IF;
  END IF;

  RETURN NEW;
END;
$$;
