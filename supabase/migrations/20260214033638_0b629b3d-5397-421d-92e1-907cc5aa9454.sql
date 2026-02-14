
-- ================================================================
-- CRITICAL: MULTI-TENANT ISOLATION HARDENING
-- ================================================================

-- 1. PROFILES
DROP POLICY IF EXISTS "Users can view all profiles" ON public.profiles;
CREATE POLICY "Users view tenant profiles" ON public.profiles
  FOR SELECT TO authenticated
  USING (tenant_id = public.get_user_tenant_id(auth.uid()));

-- 2. BRANCHES
DROP POLICY IF EXISTS "All users can view branches" ON public.branches;
CREATE POLICY "Users view tenant branches" ON public.branches
  FOR SELECT TO authenticated
  USING (tenant_id = public.get_user_tenant_id(auth.uid()));

DROP POLICY IF EXISTS "Admin can manage branches" ON public.branches;
CREATE POLICY "Tenant admin manages branches" ON public.branches
  FOR ALL TO authenticated
  USING (tenant_id = public.get_user_tenant_id(auth.uid()) AND public.has_role(auth.uid(), 'admin'))
  WITH CHECK (tenant_id = public.get_user_tenant_id(auth.uid()) AND public.has_role(auth.uid(), 'admin'));

-- 3. LEADS
DROP POLICY IF EXISTS "leads_select_policy" ON public.leads;
DROP POLICY IF EXISTS "Sales exec sees own and shared leads, admin sees all" ON public.leads;
CREATE POLICY "Tenant isolated leads SELECT" ON public.leads
  FOR SELECT TO authenticated
  USING (
    tenant_id = public.get_user_tenant_id(auth.uid())
    AND (
      sales_executive_id = auth.uid()
      OR secondary_user_id = auth.uid()
      OR public.has_role(auth.uid(), 'admin')
      OR public.has_role(auth.uid(), 'founder')
    )
  );

DROP POLICY IF EXISTS "leads_insert_policy" ON public.leads;
DROP POLICY IF EXISTS "Sales exec can create leads" ON public.leads;
CREATE POLICY "Tenant isolated leads INSERT" ON public.leads
  FOR INSERT TO authenticated
  WITH CHECK (tenant_id = public.get_user_tenant_id(auth.uid()));

DROP POLICY IF EXISTS "leads_update_policy" ON public.leads;
DROP POLICY IF EXISTS "Sales exec can update own and shared leads" ON public.leads;
CREATE POLICY "Tenant isolated leads UPDATE" ON public.leads
  FOR UPDATE TO authenticated
  USING (
    tenant_id = public.get_user_tenant_id(auth.uid())
    AND (
      sales_executive_id = auth.uid()
      OR (secondary_user_id = auth.uid() AND secondary_user_access = 'write')
      OR public.has_role(auth.uid(), 'admin')
      OR public.has_role(auth.uid(), 'founder')
    )
  );

DROP POLICY IF EXISTS "leads_delete_policy" ON public.leads;
DROP POLICY IF EXISTS "Admin can delete leads" ON public.leads;
CREATE POLICY "Tenant isolated leads DELETE" ON public.leads
  FOR DELETE TO authenticated
  USING (
    tenant_id = public.get_user_tenant_id(auth.uid())
    AND (public.has_role(auth.uid(), 'admin') OR public.has_role(auth.uid(), 'founder'))
  );

-- 4. CLIENTS
DROP POLICY IF EXISTS "clients_select_policy" ON public.clients;
DROP POLICY IF EXISTS "Users can view clients in their tenant" ON public.clients;
CREATE POLICY "Tenant isolated clients SELECT" ON public.clients
  FOR SELECT TO authenticated
  USING (tenant_id = public.get_user_tenant_id(auth.uid()));

DROP POLICY IF EXISTS "clients_insert_policy" ON public.clients;
DROP POLICY IF EXISTS "Users can insert clients in their tenant" ON public.clients;
CREATE POLICY "Tenant isolated clients INSERT" ON public.clients
  FOR INSERT TO authenticated
  WITH CHECK (tenant_id = public.get_user_tenant_id(auth.uid()));

DROP POLICY IF EXISTS "clients_update_policy" ON public.clients;
DROP POLICY IF EXISTS "Users can update clients in their tenant" ON public.clients;
CREATE POLICY "Tenant isolated clients UPDATE" ON public.clients
  FOR UPDATE TO authenticated
  USING (tenant_id = public.get_user_tenant_id(auth.uid()));

DROP POLICY IF EXISTS "clients_delete_policy" ON public.clients;
CREATE POLICY "Tenant isolated clients DELETE" ON public.clients
  FOR DELETE TO authenticated
  USING (
    tenant_id = public.get_user_tenant_id(auth.uid())
    AND (public.has_role(auth.uid(), 'admin') OR public.has_role(auth.uid(), 'founder'))
  );

-- 5. QUOTATIONS
DROP POLICY IF EXISTS "Users can view quotations they own or created" ON public.quotations;
CREATE POLICY "Tenant isolated quotations SELECT" ON public.quotations
  FOR SELECT TO authenticated
  USING (
    tenant_id = public.get_user_tenant_id(auth.uid())
    AND (
      created_by = auth.uid()
      OR quotation_owner_id = auth.uid()
      OR public.has_role(auth.uid(), 'admin')
      OR public.has_role(auth.uid(), 'founder')
    )
  );

DROP POLICY IF EXISTS "Users can create quotations" ON public.quotations;
CREATE POLICY "Tenant isolated quotations INSERT" ON public.quotations
  FOR INSERT TO authenticated
  WITH CHECK (tenant_id = public.get_user_tenant_id(auth.uid()));

DROP POLICY IF EXISTS "Quotation owners and admins can update" ON public.quotations;
CREATE POLICY "Tenant isolated quotations UPDATE" ON public.quotations
  FOR UPDATE TO authenticated
  USING (
    tenant_id = public.get_user_tenant_id(auth.uid())
    AND (
      quotation_owner_id = auth.uid()
      OR created_by = auth.uid()
      OR public.has_role(auth.uid(), 'admin')
      OR public.has_role(auth.uid(), 'founder')
    )
  );

DROP POLICY IF EXISTS "Only admins can delete quotations" ON public.quotations;
CREATE POLICY "Tenant isolated quotations DELETE" ON public.quotations
  FOR DELETE TO authenticated
  USING (
    tenant_id = public.get_user_tenant_id(auth.uid())
    AND (public.has_role(auth.uid(), 'admin') OR public.has_role(auth.uid(), 'founder'))
  );

-- 6. TASKS
DROP POLICY IF EXISTS "Users can manage own tasks" ON public.tasks;
DROP POLICY IF EXISTS "Admins can manage all tasks" ON public.tasks;
DROP POLICY IF EXISTS "Managers can view team tasks" ON public.tasks;

CREATE POLICY "Tenant isolated tasks SELECT" ON public.tasks
  FOR SELECT TO authenticated
  USING (tenant_id = public.get_user_tenant_id(auth.uid()));

CREATE POLICY "Tenant isolated tasks INSERT" ON public.tasks
  FOR INSERT TO authenticated
  WITH CHECK (tenant_id = public.get_user_tenant_id(auth.uid()));

CREATE POLICY "Tenant isolated tasks UPDATE" ON public.tasks
  FOR UPDATE TO authenticated
  USING (
    tenant_id = public.get_user_tenant_id(auth.uid())
    AND (owner_id = auth.uid() OR public.has_role(auth.uid(), 'admin') OR public.has_role(auth.uid(), 'founder'))
  );

CREATE POLICY "Tenant isolated tasks DELETE" ON public.tasks
  FOR DELETE TO authenticated
  USING (
    tenant_id = public.get_user_tenant_id(auth.uid())
    AND (owner_id = auth.uid() OR public.has_role(auth.uid(), 'admin') OR public.has_role(auth.uid(), 'founder'))
  );

-- 7. SERVICES
DROP POLICY IF EXISTS "Anyone can view active services" ON public.services;
CREATE POLICY "Tenant can view services" ON public.services
  FOR SELECT TO authenticated
  USING (
    tenant_id = public.get_user_tenant_id(auth.uid())
    AND (is_active = true OR public.has_role(auth.uid(), 'admin'))
  );

DROP POLICY IF EXISTS "Admin can manage services" ON public.services;
CREATE POLICY "Tenant admin manages services" ON public.services
  FOR ALL TO authenticated
  USING (tenant_id = public.get_user_tenant_id(auth.uid()) AND public.has_role(auth.uid(), 'admin'))
  WITH CHECK (tenant_id = public.get_user_tenant_id(auth.uid()) AND public.has_role(auth.uid(), 'admin'));

-- 8. TENANTS - Add SA access
DROP POLICY IF EXISTS "Users can view their own tenant" ON public.tenants;
CREATE POLICY "Users view own tenant, SA views all" ON public.tenants
  FOR SELECT TO authenticated
  USING (
    id = public.get_user_tenant_id(auth.uid())
    OR public.has_role(auth.uid(), 'super_admin')
  );

DROP POLICY IF EXISTS "Tenant admins can update their tenant" ON public.tenants;
CREATE POLICY "Tenant admins update own, SA updates all" ON public.tenants
  FOR UPDATE TO authenticated
  USING (
    (id = public.get_user_tenant_id(auth.uid()) AND primary_admin_id = auth.uid())
    OR public.has_role(auth.uid(), 'super_admin')
  );

CREATE POLICY "SA can create tenants" ON public.tenants
  FOR INSERT TO authenticated
  WITH CHECK (public.has_role(auth.uid(), 'super_admin'));

-- 9. TENANT_MEMBERSHIPS - Add SA
DROP POLICY IF EXISTS "Members can view tenant memberships" ON public.tenant_memberships;
CREATE POLICY "Members view memberships, SA views all" ON public.tenant_memberships
  FOR SELECT TO authenticated
  USING (
    tenant_id = public.get_user_tenant_id(auth.uid())
    OR public.has_role(auth.uid(), 'super_admin')
  );

-- 10. TENANT_SUBSCRIPTIONS - Add SA
DROP POLICY IF EXISTS "Members can view subscriptions" ON public.tenant_subscriptions;
CREATE POLICY "Members view subs, SA views all" ON public.tenant_subscriptions
  FOR SELECT TO authenticated
  USING (
    tenant_id = public.get_user_tenant_id(auth.uid())
    OR public.has_role(auth.uid(), 'super_admin')
  );

DROP POLICY IF EXISTS "Owners can manage subscriptions" ON public.tenant_subscriptions;
CREATE POLICY "Owners and SA manage subscriptions" ON public.tenant_subscriptions
  FOR ALL TO authenticated
  USING (
    (tenant_id = public.get_user_tenant_id(auth.uid()))
    OR public.has_role(auth.uid(), 'super_admin')
  )
  WITH CHECK (
    (tenant_id = public.get_user_tenant_id(auth.uid()))
    OR public.has_role(auth.uid(), 'super_admin')
  );

-- 11. TENANT_INVOICES - Add SA
DROP POLICY IF EXISTS "Members can view invoices" ON public.tenant_invoices;
CREATE POLICY "Members view invoices, SA views all" ON public.tenant_invoices
  FOR SELECT TO authenticated
  USING (
    tenant_id = public.get_user_tenant_id(auth.uid())
    OR public.has_role(auth.uid(), 'super_admin')
  );

-- 12. AUDIT_LOGS
DROP POLICY IF EXISTS "Users can view own audit" ON public.audit_logs;
DROP POLICY IF EXISTS "Admins see all audit logs" ON public.audit_logs;
DROP POLICY IF EXISTS "Authenticated can view audit" ON public.audit_logs;
CREATE POLICY "Tenant isolated audit logs" ON public.audit_logs
  FOR SELECT TO authenticated
  USING (tenant_id = public.get_user_tenant_id(auth.uid()));

-- 13. TAGS (text tenant_id - needs cast)
DROP POLICY IF EXISTS "Authenticated users can view tags" ON public.tags;
CREATE POLICY "Tenant isolated tags" ON public.tags
  FOR SELECT TO authenticated
  USING (tenant_id = public.get_user_tenant_id(auth.uid())::text);

-- 14. ENTITY_TAGS (text tenant_id)
DROP POLICY IF EXISTS "Authenticated users can view entity tags" ON public.entity_tags;
CREATE POLICY "Tenant isolated entity tags" ON public.entity_tags
  FOR SELECT TO authenticated
  USING (tenant_id = public.get_user_tenant_id(auth.uid())::text);

-- 15. BULK_EDIT_AUDIT (text tenant_id)
DROP POLICY IF EXISTS "Authenticated users can view bulk edit audit" ON public.bulk_edit_audit;
CREATE POLICY "Tenant isolated bulk_edit_audit" ON public.bulk_edit_audit
  FOR SELECT TO authenticated
  USING (tenant_id = public.get_user_tenant_id(auth.uid())::text);

-- 16. Other business tables with UUID tenant_id
DROP POLICY IF EXISTS "Authenticated users can view templates" ON public.message_templates;
CREATE POLICY "Tenant isolated templates" ON public.message_templates
  FOR SELECT TO authenticated
  USING (tenant_id = public.get_user_tenant_id(auth.uid()));

DROP POLICY IF EXISTS "All authenticated can view organization settings" ON public.organization_settings;
CREATE POLICY "Tenant isolated org settings" ON public.organization_settings
  FOR SELECT TO authenticated
  USING (tenant_id = public.get_user_tenant_id(auth.uid()));

DROP POLICY IF EXISTS "Authenticated users can view proforma invoices" ON public.proforma_invoices;
CREATE POLICY "Tenant isolated proforma invoices" ON public.proforma_invoices
  FOR SELECT TO authenticated
  USING (tenant_id = public.get_user_tenant_id(auth.uid()));

DROP POLICY IF EXISTS "All can view commission rules" ON public.commission_rules;
CREATE POLICY "Tenant isolated commission rules" ON public.commission_rules
  FOR SELECT TO authenticated
  USING (tenant_id = public.get_user_tenant_id(auth.uid()));

DROP POLICY IF EXISTS "subtask_select" ON public.subtasks;
CREATE POLICY "Tenant isolated subtasks" ON public.subtasks
  FOR SELECT TO authenticated
  USING (tenant_id = public.get_user_tenant_id(auth.uid()));

DROP POLICY IF EXISTS "ta_select" ON public.task_activity;
CREATE POLICY "Tenant isolated task_activity" ON public.task_activity
  FOR SELECT TO authenticated
  USING (tenant_id = public.get_user_tenant_id(auth.uid()));

DROP POLICY IF EXISTS "tc_select" ON public.task_comments;
CREATE POLICY "Tenant isolated task_comments" ON public.task_comments
  FOR SELECT TO authenticated
  USING (tenant_id = public.get_user_tenant_id(auth.uid()));

DROP POLICY IF EXISTS "td_select" ON public.task_dependencies;
CREATE POLICY "Tenant isolated task_dependencies" ON public.task_dependencies
  FOR SELECT TO authenticated
  USING (tenant_id = public.get_user_tenant_id(auth.uid()));

DROP POLICY IF EXISTS "Users can view client pricing history" ON public.client_pricing_history;
CREATE POLICY "Tenant isolated client pricing" ON public.client_pricing_history
  FOR SELECT TO authenticated
  USING (tenant_id = public.get_user_tenant_id(auth.uid()));

DROP POLICY IF EXISTS "Users can view billing sop for their deals" ON public.billing_sop_checklist;
CREATE POLICY "Tenant isolated billing sop" ON public.billing_sop_checklist
  FOR SELECT TO authenticated
  USING (tenant_id = public.get_user_tenant_id(auth.uid()));

DROP POLICY IF EXISTS "Users can view own email logs" ON public.email_logs;
DROP POLICY IF EXISTS "Authenticated users view email logs" ON public.email_logs;
CREATE POLICY "Tenant isolated email logs" ON public.email_logs
  FOR SELECT TO authenticated
  USING (tenant_id = public.get_user_tenant_id(auth.uid()));

DROP POLICY IF EXISTS "Users can view proposals" ON public.sales_proposals;
CREATE POLICY "Tenant isolated sales proposals" ON public.sales_proposals
  FOR SELECT TO authenticated
  USING (tenant_id = public.get_user_tenant_id(auth.uid()));

DROP POLICY IF EXISTS "Authenticated users can view quotation versions" ON public.quotation_versions;
CREATE POLICY "Tenant isolated quotation versions" ON public.quotation_versions
  FOR SELECT TO authenticated
  USING (tenant_id = public.get_user_tenant_id(auth.uid()));

DROP POLICY IF EXISTS "Authenticated users can view quotation approvals" ON public.quotation_approvals;
CREATE POLICY "Tenant isolated quotation approvals" ON public.quotation_approvals
  FOR SELECT TO authenticated
  USING (tenant_id = public.get_user_tenant_id(auth.uid()));

DROP POLICY IF EXISTS "Users can view acceptances" ON public.quotation_acceptances;
CREATE POLICY "Tenant isolated quotation acceptances" ON public.quotation_acceptances
  FOR SELECT TO authenticated
  USING (tenant_id = public.get_user_tenant_id(auth.uid()));

DROP POLICY IF EXISTS "Users can view acceptance audit" ON public.quotation_acceptance_audit;
CREATE POLICY "Tenant isolated acceptance audit" ON public.quotation_acceptance_audit
  FOR SELECT TO authenticated
  USING (tenant_id = public.get_user_tenant_id(auth.uid()));

DROP POLICY IF EXISTS "Authenticated users can view discount matrix" ON public.discount_approval_matrix;
CREATE POLICY "Tenant isolated discount matrix" ON public.discount_approval_matrix
  FOR SELECT TO authenticated
  USING (tenant_id = public.get_user_tenant_id(auth.uid()));

DROP POLICY IF EXISTS "Users can view AI pricing suggestions" ON public.ai_pricing_suggestions;
CREATE POLICY "Tenant isolated AI pricing suggestions" ON public.ai_pricing_suggestions
  FOR SELECT TO authenticated
  USING (tenant_id = public.get_user_tenant_id(auth.uid()));

DROP POLICY IF EXISTS "Users can view AI pricing history" ON public.ai_pricing_history;
CREATE POLICY "Tenant isolated AI pricing history" ON public.ai_pricing_history
  FOR SELECT TO authenticated
  USING (tenant_id = public.get_user_tenant_id(auth.uid()));

DROP POLICY IF EXISTS "Users can view pricing guardrails" ON public.service_pricing_guardrails;
CREATE POLICY "Tenant isolated pricing guardrails" ON public.service_pricing_guardrails
  FOR SELECT TO authenticated
  USING (tenant_id = public.get_user_tenant_id(auth.uid()));

DROP POLICY IF EXISTS "Authenticated can view settings" ON public.gamification_settings;
CREATE POLICY "Tenant isolated gamification" ON public.gamification_settings
  FOR SELECT TO authenticated
  USING (tenant_id = public.get_user_tenant_id(auth.uid()));

DROP POLICY IF EXISTS "Authenticated can view leaderboards" ON public.leaderboard_config;
CREATE POLICY "Tenant isolated leaderboard" ON public.leaderboard_config
  FOR SELECT TO authenticated
  USING (tenant_id = public.get_user_tenant_id(auth.uid()));

DROP POLICY IF EXISTS "Authenticated can view milestones" ON public.milestone_rewards;
CREATE POLICY "Tenant isolated milestones" ON public.milestone_rewards
  FOR SELECT TO authenticated
  USING (tenant_id = public.get_user_tenant_id(auth.uid()));

DROP POLICY IF EXISTS "Authenticated can view badges" ON public.badges;
CREATE POLICY "Tenant isolated badges" ON public.badges
  FOR SELECT TO authenticated
  USING (tenant_id = public.get_user_tenant_id(auth.uid()));

DROP POLICY IF EXISTS "Authenticated can view all badges for leaderboard" ON public.user_badges;
CREATE POLICY "Tenant isolated user badges" ON public.user_badges
  FOR SELECT TO authenticated
  USING (tenant_id = public.get_user_tenant_id(auth.uid()));

DROP POLICY IF EXISTS "All authenticated can view assignment rules" ON public.delivery_assignment_rules;
CREATE POLICY "Tenant isolated assignment rules" ON public.delivery_assignment_rules
  FOR SELECT TO authenticated
  USING (tenant_id = public.get_user_tenant_id(auth.uid()));

DROP POLICY IF EXISTS "All authenticated can view efficiency settings" ON public.efficiency_settings;
CREATE POLICY "Tenant isolated efficiency" ON public.efficiency_settings
  FOR SELECT TO authenticated
  USING (tenant_id = public.get_user_tenant_id(auth.uid()));

DROP POLICY IF EXISTS "System can read integration settings" ON public.integration_settings;
CREATE POLICY "Tenant isolated integration settings" ON public.integration_settings
  FOR SELECT TO authenticated
  USING (tenant_id = public.get_user_tenant_id(auth.uid()));

DROP POLICY IF EXISTS "System can read lead integration settings" ON public.lead_integration_settings;
CREATE POLICY "Tenant isolated lead integration" ON public.lead_integration_settings
  FOR SELECT TO authenticated
  USING (tenant_id = public.get_user_tenant_id(auth.uid()));

DROP POLICY IF EXISTS "Users can see global views" ON public.saved_views;
DROP POLICY IF EXISTS "Users can manage their own views" ON public.saved_views;
CREATE POLICY "Tenant isolated saved views" ON public.saved_views
  FOR ALL TO authenticated
  USING (
    tenant_id = public.get_user_tenant_id(auth.uid())
    AND (auth.uid() = user_id OR is_global = true)
  )
  WITH CHECK (
    tenant_id = public.get_user_tenant_id(auth.uid())
    AND auth.uid() = user_id
  );

-- SA audit log
DROP POLICY IF EXISTS "super_admin_audit_select" ON public.super_admin_audit_log;
DROP POLICY IF EXISTS "SA can view audit" ON public.super_admin_audit_log;
CREATE POLICY "SA only audit log" ON public.super_admin_audit_log
  FOR SELECT TO authenticated
  USING (public.has_role(auth.uid(), 'super_admin'));
