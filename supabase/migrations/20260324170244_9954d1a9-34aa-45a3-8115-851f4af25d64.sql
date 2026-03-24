
-- Security definer function for role-based audit log access
CREATE OR REPLACE FUNCTION public.get_compliance_audit_logs(
  p_category text DEFAULT NULL,
  p_action_type text DEFAULT NULL,
  p_from_date timestamptz DEFAULT NULL,
  p_to_date timestamptz DEFAULT NULL,
  p_user_filter uuid DEFAULT NULL,
  p_limit int DEFAULT 100,
  p_offset int DEFAULT 0
)
RETURNS TABLE(
  id uuid,
  user_id uuid,
  user_email text,
  user_name text,
  tenant_id uuid,
  action_category text,
  action_type text,
  description text,
  metadata jsonb,
  ip_address text,
  user_agent text,
  created_at timestamptz
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_caller_id uuid := auth.uid();
  v_caller_role text;
  v_caller_tenant uuid;
BEGIN
  -- Get caller's role and tenant
  SELECT ur.role INTO v_caller_role
  FROM public.user_roles ur WHERE ur.user_id = v_caller_id LIMIT 1;

  SELECT p.tenant_id INTO v_caller_tenant
  FROM public.profiles p WHERE p.id = v_caller_id;

  RETURN QUERY
  SELECT
    d.id,
    d.user_id,
    COALESCE(pr.email, '') AS user_email,
    COALESCE(pr.full_name, '') AS user_name,
    d.tenant_id,
    d.action_category,
    d.action_type,
    d.description,
    d.metadata,
    d.ip_address,
    d.user_agent,
    d.created_at
  FROM public.dpdp_audit_logs d
  LEFT JOIN public.profiles pr ON pr.id = d.user_id
  WHERE
    -- Role-based filtering
    CASE
      WHEN v_caller_role IN ('super_admin', 'admin', 'tenant_admin') THEN
        (d.tenant_id IS NULL OR d.tenant_id = v_caller_tenant)
      WHEN v_caller_role IN ('sales_manager', 'delivery_manager', 'hr_manager', 'branch_manager', 'operations_manager', 'finance_manager', 'marketing_manager', 'purchase_manager') THEN
        d.tenant_id = v_caller_tenant
      ELSE
        d.user_id = v_caller_id
    END
    AND (p_category IS NULL OR d.action_category = p_category)
    AND (p_action_type IS NULL OR d.action_type ILIKE '%' || p_action_type || '%')
    AND (p_from_date IS NULL OR d.created_at >= p_from_date)
    AND (p_to_date IS NULL OR d.created_at <= p_to_date)
    AND (p_user_filter IS NULL OR d.user_id = p_user_filter)
  ORDER BY d.created_at DESC
  LIMIT p_limit OFFSET p_offset;
END;
$$;

-- Data retention policy column
ALTER TABLE public.dpdp_audit_logs ADD COLUMN IF NOT EXISTS retention_expires_at timestamptz DEFAULT (now() + interval '2 years');
