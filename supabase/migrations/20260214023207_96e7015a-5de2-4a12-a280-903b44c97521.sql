
-- FIX REMAINING 11 PERMISSIVE RLS POLICIES + 3 MUTABLE SEARCH PATH FUNCTIONS

-- 1. sales_proposals
DROP POLICY IF EXISTS "Users can create proposals" ON public.sales_proposals;
CREATE POLICY "Tenant users insert proposals" ON public.sales_proposals FOR INSERT TO authenticated WITH CHECK (tenant_id = public.get_user_tenant_id());

DROP POLICY IF EXISTS "Users can update proposals" ON public.sales_proposals;
CREATE POLICY "Tenant users update proposals" ON public.sales_proposals FOR UPDATE TO authenticated USING (tenant_id = public.get_user_tenant_id());

-- 2. sla_alerts
DROP POLICY IF EXISTS "System can insert alerts" ON public.sla_alerts;
CREATE POLICY "Tenant users insert alerts" ON public.sla_alerts FOR INSERT TO authenticated WITH CHECK (tenant_id = public.get_user_tenant_id());

-- 3. subtasks
DROP POLICY IF EXISTS "subtask_update" ON public.subtasks;
CREATE POLICY "subtask_update" ON public.subtasks FOR UPDATE TO authenticated USING (tenant_id = public.get_user_tenant_id());

DROP POLICY IF EXISTS "subtask_delete" ON public.subtasks;
CREATE POLICY "subtask_delete" ON public.subtasks FOR DELETE TO authenticated USING (tenant_id = public.get_user_tenant_id());

-- 4. system_error_logs
DROP POLICY IF EXISTS "System can insert error logs" ON public.system_error_logs;
CREATE POLICY "Tenant users insert error logs" ON public.system_error_logs FOR INSERT TO authenticated WITH CHECK (tenant_id = public.get_user_tenant_id());

-- 5. task_dependencies
DROP POLICY IF EXISTS "td_delete" ON public.task_dependencies;
CREATE POLICY "td_delete" ON public.task_dependencies FOR DELETE TO authenticated USING (tenant_id = public.get_user_tenant_id());

-- 6. tenant_memberships
DROP POLICY IF EXISTS "Allow registration insert on memberships" ON public.tenant_memberships;
CREATE POLICY "Users insert own membership" ON public.tenant_memberships FOR INSERT TO authenticated WITH CHECK (user_id = auth.uid());

-- 7. tenants
DROP POLICY IF EXISTS "Allow registration insert on tenants" ON public.tenants;
CREATE POLICY "Admins insert tenants" ON public.tenants FOR INSERT TO authenticated WITH CHECK (public.has_role(auth.uid(), 'admin'));

-- 8. usage_analytics
DROP POLICY IF EXISTS "System can insert" ON public.usage_analytics;
CREATE POLICY "Tenant users insert analytics" ON public.usage_analytics FOR INSERT TO authenticated WITH CHECK (tenant_id = public.get_user_tenant_id());

-- 9. user_status
DROP POLICY IF EXISTS "System can manage status" ON public.user_status;
CREATE POLICY "Users manage own status" ON public.user_status FOR ALL TO authenticated USING (user_id = auth.uid()) WITH CHECK (user_id = auth.uid());

-- FIX 3 FUNCTIONS WITH MUTABLE SEARCH PATH
DROP FUNCTION IF EXISTS public.calculate_performance_status(numeric);
CREATE FUNCTION public.calculate_performance_status(achievement numeric)
RETURNS public.performance_status LANGUAGE plpgsql IMMUTABLE SET search_path = public AS $$
BEGIN
  IF achievement >= 90 THEN RETURN 'excellent';
  ELSIF achievement >= 70 THEN RETURN 'good';
  ELSIF achievement >= 50 THEN RETURN 'average';
  ELSE RETURN 'needs_improvement';
  END IF;
END;
$$;

CREATE OR REPLACE FUNCTION public.record_client_pricing_history()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  INSERT INTO public.client_pricing_history (client_id, service_id, old_price, new_price, changed_by, tenant_id)
  VALUES (NEW.client_id, NEW.service_id, OLD.agreed_price, NEW.agreed_price, auth.uid(), NEW.tenant_id);
  RETURN NEW;
END;
$$;

CREATE OR REPLACE FUNCTION public.update_quotation_on_acceptance()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  UPDATE public.quotations SET status = 'accepted', accepted_at = now() WHERE id = NEW.quotation_id;
  RETURN NEW;
END;
$$;
