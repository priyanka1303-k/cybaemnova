-- Create a function to check service dependencies before disable/delete
CREATE OR REPLACE FUNCTION public.check_service_dependencies(p_service_id uuid)
RETURNS TABLE (
  entity_type text,
  entity_count bigint,
  sample_ids uuid[]
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  -- Check leads with this service in interested_services
  RETURN QUERY
  SELECT 
    'leads'::text as entity_type,
    COUNT(*)::bigint as entity_count,
    ARRAY_AGG(id ORDER BY created_at DESC)::uuid[] as sample_ids
  FROM public.leads
  WHERE p_service_id = ANY(interested_services)
    AND is_archived = false
    AND is_converted = false
  HAVING COUNT(*) > 0;

  -- Check closures with this service in selected_services  
  RETURN QUERY
  SELECT 
    'closures'::text as entity_type,
    COUNT(*)::bigint as entity_count,
    ARRAY_AGG(id ORDER BY created_at DESC)::uuid[] as sample_ids
  FROM public.closures
  WHERE p_service_id = ANY(selected_services)
    AND is_archived = false
    AND payment_status != 'received'
  HAVING COUNT(*) > 0;

  -- Check delivery SLA records (active projects)
  RETURN QUERY
  SELECT 
    'active_sla'::text as entity_type,
    COUNT(*)::bigint as entity_count,
    ARRAY_AGG(ds.id ORDER BY ds.created_at DESC)::uuid[] as sample_ids
  FROM public.delivery_sla ds
  JOIN public.closures c ON c.id = ds.closure_id
  WHERE p_service_id = ANY(c.selected_services)
    AND ds.website_live_time IS NULL
    AND ds.sla_status != 'completed'
  HAVING COUNT(*) > 0;

  -- Check delivery assignment rules
  RETURN QUERY
  SELECT 
    'assignment_rules'::text as entity_type,
    COUNT(*)::bigint as entity_count,
    ARRAY_AGG(id ORDER BY created_at DESC)::uuid[] as sample_ids
  FROM public.delivery_assignment_rules
  WHERE service_id = p_service_id
    AND is_active = true
  HAVING COUNT(*) > 0;

  -- Check commission rules
  RETURN QUERY
  SELECT 
    'commission_rules'::text as entity_type,
    COUNT(*)::bigint as entity_count,
    ARRAY_AGG(id ORDER BY created_at DESC)::uuid[] as sample_ids
  FROM public.commission_rules
  WHERE service_id = p_service_id
    AND is_active = true
  HAVING COUNT(*) > 0;
END;
$$;

-- Create a function to check industry/category dependencies before disable/delete
CREATE OR REPLACE FUNCTION public.check_industry_dependencies(p_industry_id uuid)
RETURNS TABLE (
  entity_type text,
  entity_count bigint,
  sample_ids uuid[]
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  -- Check leads with this industry
  RETURN QUERY
  SELECT 
    'leads'::text as entity_type,
    COUNT(*)::bigint as entity_count,
    ARRAY_AGG(id ORDER BY created_at DESC)::uuid[] as sample_ids
  FROM public.leads
  WHERE industry_id = p_industry_id
    AND is_archived = false
    AND is_converted = false
  HAVING COUNT(*) > 0;

  -- Check closures with this industry
  RETURN QUERY
  SELECT 
    'closures'::text as entity_type,
    COUNT(*)::bigint as entity_count,
    ARRAY_AGG(id ORDER BY created_at DESC)::uuid[] as sample_ids
  FROM public.closures
  WHERE industry_id = p_industry_id
    AND is_archived = false
  HAVING COUNT(*) > 0;
END;
$$;