-- ================================================================
-- ACCESS CONTROL RESTRUCTURE: All Functions and Policies
-- ================================================================

-- 1. Create helper function to check if user can view all data (admin only)
CREATE OR REPLACE FUNCTION public.can_view_all_data(p_user_id uuid)
RETURNS boolean
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  RETURN EXISTS (
    SELECT 1 FROM public.user_roles
    WHERE user_id = p_user_id AND role = 'admin'
  );
END;
$$;

-- 2. Create helper function to check if user is branch manager
CREATE OR REPLACE FUNCTION public.is_branch_manager_role(p_user_id uuid)
RETURNS boolean
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  RETURN EXISTS (
    SELECT 1 FROM public.user_roles
    WHERE user_id = p_user_id AND role = 'branch_manager'
  );
END;
$$;

-- 3. Create helper function to get user's branch_id
CREATE OR REPLACE FUNCTION public.get_user_branch_id(p_user_id uuid)
RETURNS uuid
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_branch_id uuid;
BEGIN
  SELECT branch_id INTO v_branch_id FROM public.profiles WHERE id = p_user_id;
  RETURN v_branch_id;
END;
$$;

-- 4. Create can_access_lead function
CREATE OR REPLACE FUNCTION public.can_access_lead(p_user_id uuid, p_lead_sales_exec_id uuid, p_lead_secondary_user_id uuid DEFAULT NULL)
RETURNS boolean
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  -- Admin can see all
  IF public.can_view_all_data(p_user_id) THEN
    RETURN true;
  END IF;
  
  -- User is the assigned sales executive
  IF p_user_id = p_lead_sales_exec_id THEN
    RETURN true;
  END IF;
  
  -- User is the secondary user
  IF p_lead_secondary_user_id IS NOT NULL AND p_user_id = p_lead_secondary_user_id THEN
    RETURN true;
  END IF;
  
  -- Branch manager can see leads from their branch
  IF public.is_branch_manager_role(p_user_id) THEN
    DECLARE
      v_user_branch uuid;
      v_lead_owner_branch uuid;
    BEGIN
      v_user_branch := public.get_user_branch_id(p_user_id);
      v_lead_owner_branch := public.get_user_branch_id(p_lead_sales_exec_id);
      IF v_user_branch IS NOT NULL AND v_user_branch = v_lead_owner_branch THEN
        RETURN true;
      END IF;
    END;
  END IF;
  
  RETURN false;
END;
$$;

-- 5. Create can_access_closure function
CREATE OR REPLACE FUNCTION public.can_access_closure(p_user_id uuid, p_closure_sales_exec_id uuid, p_closure_delivery_owner_id uuid DEFAULT NULL)
RETURNS boolean
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  -- Admin can see all
  IF public.can_view_all_data(p_user_id) THEN
    RETURN true;
  END IF;
  
  -- User is the assigned sales executive
  IF p_user_id = p_closure_sales_exec_id THEN
    RETURN true;
  END IF;
  
  -- User is the delivery owner
  IF p_closure_delivery_owner_id IS NOT NULL AND p_user_id = p_closure_delivery_owner_id THEN
    RETURN true;
  END IF;
  
  -- Branch manager can see closures from their branch
  IF public.is_branch_manager_role(p_user_id) THEN
    DECLARE
      v_user_branch uuid;
      v_closure_owner_branch uuid;
    BEGIN
      v_user_branch := public.get_user_branch_id(p_user_id);
      v_closure_owner_branch := public.get_user_branch_id(p_closure_sales_exec_id);
      IF v_user_branch IS NOT NULL AND v_user_branch = v_closure_owner_branch THEN
        RETURN true;
      END IF;
    END;
  END IF;
  
  RETURN false;
END;
$$;

-- 6. Create can_access_client function
CREATE OR REPLACE FUNCTION public.can_access_client(p_user_id uuid, p_client_id uuid)
RETURNS boolean
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_user_branch uuid;
BEGIN
  -- Admin can see all
  IF public.can_view_all_data(p_user_id) THEN
    RETURN true;
  END IF;
  
  -- User is the primary sales executive for this client
  IF EXISTS (SELECT 1 FROM public.clients WHERE id = p_client_id AND primary_sales_executive_id = p_user_id) THEN
    RETURN true;
  END IF;
  
  -- User has a closure linked to this client
  IF EXISTS (SELECT 1 FROM public.closures WHERE client_id = p_client_id AND (sales_executive_id = p_user_id OR delivery_owner_id = p_user_id)) THEN
    RETURN true;
  END IF;
  
  -- Branch manager can see clients from their branch deals
  IF public.is_branch_manager_role(p_user_id) THEN
    v_user_branch := public.get_user_branch_id(p_user_id);
    IF v_user_branch IS NOT NULL THEN
      IF EXISTS (
        SELECT 1 FROM public.closures c
        JOIN public.profiles prof ON prof.id = c.sales_executive_id
        WHERE c.client_id = p_client_id AND prof.branch_id = v_user_branch
      ) THEN
        RETURN true;
      END IF;
    END IF;
  END IF;
  
  RETURN false;
END;
$$;

-- 7. Create Performance Leaderboard View
DROP VIEW IF EXISTS public.performance_leaderboard;

CREATE VIEW public.performance_leaderboard AS
SELECT 
  p.id as user_id,
  p.full_name,
  p.avatar_url,
  ur.role,
  pb.id as branch_id,
  pb.name as branch_name,
  COALESCE((SELECT COUNT(*) FROM closures c WHERE c.sales_executive_id = p.id AND c.payment_status = 'received' AND c.created_at >= date_trunc('month', CURRENT_DATE)), 0)::int as monthly_deals_count,
  COALESCE((SELECT COUNT(*) FROM closures c WHERE c.sales_executive_id = p.id AND c.payment_status = 'received' AND c.created_at >= CURRENT_DATE), 0)::int as today_deals_count,
  COALESCE((SELECT COUNT(*) FROM leads l WHERE l.sales_executive_id = p.id AND l.created_at >= date_trunc('month', CURRENT_DATE)), 0)::int as monthly_leads_count,
  COALESCE((SELECT COUNT(*) FROM call_logs cl WHERE cl.caller_id = p.id AND cl.created_at >= CURRENT_DATE), 0)::int as today_calls_count,
  CASE WHEN COALESCE((SELECT COUNT(*) FROM closures c WHERE c.sales_executive_id = p.id AND c.payment_status = 'received' AND c.created_at >= CURRENT_DATE), 0) >= 4 THEN true ELSE false END as daily_target_met
FROM profiles p
LEFT JOIN user_roles ur ON ur.user_id = p.id
LEFT JOIN branches pb ON pb.id = p.branch_id
WHERE ur.role = 'sales_executive' AND p.is_active = true AND p.lifecycle_state = 'active'
ORDER BY monthly_deals_count DESC;

GRANT SELECT ON public.performance_leaderboard TO authenticated;

-- 8. RLS policies for leads
DROP POLICY IF EXISTS "leads_select_policy" ON public.leads;
DROP POLICY IF EXISTS "leads_insert_policy" ON public.leads;
DROP POLICY IF EXISTS "leads_update_policy" ON public.leads;
DROP POLICY IF EXISTS "leads_delete_policy" ON public.leads;

CREATE POLICY "leads_select_policy" ON public.leads FOR SELECT USING (public.can_access_lead(auth.uid(), sales_executive_id, secondary_user_id));
CREATE POLICY "leads_insert_policy" ON public.leads FOR INSERT WITH CHECK (auth.uid() IS NOT NULL);
CREATE POLICY "leads_update_policy" ON public.leads FOR UPDATE USING (public.can_access_lead(auth.uid(), sales_executive_id, secondary_user_id));
CREATE POLICY "leads_delete_policy" ON public.leads FOR DELETE USING (public.can_view_all_data(auth.uid()));

-- 9. RLS policies for closures
DROP POLICY IF EXISTS "closures_select_policy" ON public.closures;
DROP POLICY IF EXISTS "closures_insert_policy" ON public.closures;
DROP POLICY IF EXISTS "closures_update_policy" ON public.closures;
DROP POLICY IF EXISTS "closures_delete_policy" ON public.closures;

CREATE POLICY "closures_select_policy" ON public.closures FOR SELECT USING (public.can_access_closure(auth.uid(), sales_executive_id, delivery_owner_id));
CREATE POLICY "closures_insert_policy" ON public.closures FOR INSERT WITH CHECK (auth.uid() IS NOT NULL);
CREATE POLICY "closures_update_policy" ON public.closures FOR UPDATE USING (public.can_access_closure(auth.uid(), sales_executive_id, delivery_owner_id));
CREATE POLICY "closures_delete_policy" ON public.closures FOR DELETE USING (public.can_view_all_data(auth.uid()));

-- 10. RLS policies for clients
DROP POLICY IF EXISTS "clients_select_policy" ON public.clients;
DROP POLICY IF EXISTS "clients_insert_policy" ON public.clients;
DROP POLICY IF EXISTS "clients_update_policy" ON public.clients;
DROP POLICY IF EXISTS "clients_delete_policy" ON public.clients;

CREATE POLICY "clients_select_policy" ON public.clients FOR SELECT USING (public.can_access_client(auth.uid(), id));
CREATE POLICY "clients_insert_policy" ON public.clients FOR INSERT WITH CHECK (auth.uid() IS NOT NULL);
CREATE POLICY "clients_update_policy" ON public.clients FOR UPDATE USING (public.can_access_client(auth.uid(), id));
CREATE POLICY "clients_delete_policy" ON public.clients FOR DELETE USING (public.can_view_all_data(auth.uid()));