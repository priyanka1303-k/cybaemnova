
-- RLS HARDENING: Replace permissive USING(true)/WITH CHECK(true)

-- Helper: get current user's tenant_id
CREATE OR REPLACE FUNCTION public.get_user_tenant_id()
RETURNS uuid LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public
AS $$ SELECT tenant_id FROM public.profiles WHERE id = auth.uid() $$;

-- AUDIT TABLES
DROP POLICY IF EXISTS "System can insert audit logs" ON public.access_control_audit;
CREATE POLICY "Auth users insert own audit logs" ON public.access_control_audit FOR INSERT TO authenticated WITH CHECK (changed_by = auth.uid());

DROP POLICY IF EXISTS "System can insert audit" ON public.ai_access_audit;
CREATE POLICY "Auth users insert ai audit" ON public.ai_access_audit FOR INSERT TO authenticated WITH CHECK (actor_id = auth.uid());

DROP POLICY IF EXISTS "System can create audit logs" ON public.audit_logs;
CREATE POLICY "Auth users insert audit logs" ON public.audit_logs FOR INSERT TO authenticated WITH CHECK (user_id = auth.uid());

DROP POLICY IF EXISTS "Admins can insert audit logs" ON public.incentive_audit_logs;
CREATE POLICY "Auth users insert incentive audit" ON public.incentive_audit_logs FOR INSERT TO authenticated WITH CHECK (actor_id = auth.uid());

DROP POLICY IF EXISTS "System can insert audit" ON public.linkedin_compliance_audit;
CREATE POLICY "Tenant users insert linkedin audit" ON public.linkedin_compliance_audit FOR INSERT TO authenticated WITH CHECK (tenant_id = public.get_user_tenant_id());

DROP POLICY IF EXISTS "System can create ownership logs" ON public.ownership_change_logs;
CREATE POLICY "Auth users insert ownership logs" ON public.ownership_change_logs FOR INSERT TO authenticated WITH CHECK (changed_by = auth.uid());

DROP POLICY IF EXISTS "System can insert audit logs" ON public.prospect_audit_logs;
CREATE POLICY "Tenant users insert prospect audit" ON public.prospect_audit_logs FOR INSERT TO authenticated WITH CHECK (tenant_id = public.get_user_tenant_id());

DROP POLICY IF EXISTS "Users can create proposal audit" ON public.proposal_audit_log;
CREATE POLICY "Tenant users insert proposal audit" ON public.proposal_audit_log FOR INSERT TO authenticated WITH CHECK (tenant_id = public.get_user_tenant_id());

DROP POLICY IF EXISTS "System can insert audit" ON public.quotation_acceptance_audit;
CREATE POLICY "Tenant users insert quotation audit" ON public.quotation_acceptance_audit FOR INSERT TO authenticated WITH CHECK (tenant_id = public.get_user_tenant_id());

-- USER-SCOPED TABLES
DROP POLICY IF EXISTS "System can manage coaching" ON public.ai_coaching_suggestions;
CREATE POLICY "Users manage own coaching" ON public.ai_coaching_suggestions FOR ALL TO authenticated USING (user_id = auth.uid()) WITH CHECK (user_id = auth.uid());

DROP POLICY IF EXISTS "System can manage predictions" ON public.ai_performance_predictions;
CREATE POLICY "Users manage own predictions" ON public.ai_performance_predictions FOR ALL TO authenticated USING (user_id = auth.uid()) WITH CHECK (user_id = auth.uid());

DROP POLICY IF EXISTS "System can create notifications" ON public.notifications;
CREATE POLICY "Users receive own notifications" ON public.notifications FOR INSERT TO authenticated WITH CHECK (user_id = auth.uid());

DROP POLICY IF EXISTS "Service role access" ON public.notification_queue;
CREATE POLICY "Users manage own notification queue" ON public.notification_queue FOR ALL TO authenticated USING (user_id = auth.uid()) WITH CHECK (user_id = auth.uid());

DROP POLICY IF EXISTS "Users can manage own theme preferences" ON public.user_theme_preferences;
CREATE POLICY "Users manage own theme prefs" ON public.user_theme_preferences FOR ALL TO authenticated USING (user_id = auth.uid()) WITH CHECK (user_id = auth.uid());

DROP POLICY IF EXISTS "System can insert profiles" ON public.profiles;
CREATE POLICY "Users insert own profile" ON public.profiles FOR INSERT TO authenticated WITH CHECK (id = auth.uid());

-- TENANT-SCOPED TABLES
DROP POLICY IF EXISTS "Users can create AI pricing history" ON public.ai_pricing_history;
CREATE POLICY "Tenant users insert pricing history" ON public.ai_pricing_history FOR INSERT TO authenticated WITH CHECK (tenant_id = public.get_user_tenant_id());

DROP POLICY IF EXISTS "Users can create AI pricing suggestions" ON public.ai_pricing_suggestions;
DROP POLICY IF EXISTS "Users can update AI pricing suggestions" ON public.ai_pricing_suggestions;
CREATE POLICY "Tenant users insert pricing suggestions" ON public.ai_pricing_suggestions FOR INSERT TO authenticated WITH CHECK (tenant_id = public.get_user_tenant_id());
CREATE POLICY "Tenant users update pricing suggestions" ON public.ai_pricing_suggestions FOR UPDATE TO authenticated USING (tenant_id = public.get_user_tenant_id());

DROP POLICY IF EXISTS "System can manage client details" ON public.client_details;
CREATE POLICY "Tenant users manage client details" ON public.client_details FOR ALL TO authenticated USING (tenant_id = public.get_user_tenant_id()) WITH CHECK (tenant_id = public.get_user_tenant_id());

DROP POLICY IF EXISTS "System can manage feedback" ON public.client_feedback;
CREATE POLICY "Tenant users manage client feedback" ON public.client_feedback FOR ALL TO authenticated USING (tenant_id = public.get_user_tenant_id()) WITH CHECK (tenant_id = public.get_user_tenant_id());

DROP POLICY IF EXISTS "System can insert pricing history" ON public.client_pricing_history;
CREATE POLICY "Tenant users insert client pricing" ON public.client_pricing_history FOR INSERT TO authenticated WITH CHECK (tenant_id = public.get_user_tenant_id());

DROP POLICY IF EXISTS "System can create SLA entries" ON public.delivery_sla;
CREATE POLICY "Tenant users insert SLA" ON public.delivery_sla FOR INSERT TO authenticated WITH CHECK (tenant_id = public.get_user_tenant_id());

DROP POLICY IF EXISTS "System can manage emails" ON public.email_logs;
CREATE POLICY "Tenant users manage emails" ON public.email_logs FOR ALL TO authenticated USING (tenant_id = public.get_user_tenant_id()) WITH CHECK (tenant_id = public.get_user_tenant_id());

DROP POLICY IF EXISTS "System can manage exchange rates" ON public.exchange_rate_cache;
CREATE POLICY "Tenant users manage exchange rates" ON public.exchange_rate_cache FOR ALL TO authenticated USING (tenant_id = public.get_user_tenant_id()) WITH CHECK (tenant_id = public.get_user_tenant_id());

DROP POLICY IF EXISTS "Authenticated users can insert external invoice status" ON public.external_invoice_status;
CREATE POLICY "Tenant users insert invoice status" ON public.external_invoice_status FOR INSERT TO authenticated WITH CHECK (tenant_id = public.get_user_tenant_id());

DROP POLICY IF EXISTS "System can manage lead sync logs" ON public.lead_sync_logs;
CREATE POLICY "Tenant users manage lead sync" ON public.lead_sync_logs FOR ALL TO authenticated USING (tenant_id = public.get_user_tenant_id()) WITH CHECK (tenant_id = public.get_user_tenant_id());

DROP POLICY IF EXISTS "System can manage transactions" ON public.payment_transactions;
CREATE POLICY "Tenant users manage payments" ON public.payment_transactions FOR ALL TO authenticated USING (tenant_id = public.get_user_tenant_id()) WITH CHECK (tenant_id = public.get_user_tenant_id());

DROP POLICY IF EXISTS "Authenticated users can create proforma invoices" ON public.proforma_invoices;
CREATE POLICY "Tenant users insert proforma" ON public.proforma_invoices FOR INSERT TO authenticated WITH CHECK (tenant_id = public.get_user_tenant_id());

DROP POLICY IF EXISTS "Users can manage proposal templates" ON public.proposal_templates;
CREATE POLICY "Tenant users manage templates" ON public.proposal_templates FOR ALL TO authenticated USING (tenant_id = public.get_user_tenant_id()) WITH CHECK (tenant_id = public.get_user_tenant_id());

DROP POLICY IF EXISTS "Users can create proposal versions" ON public.proposal_versions;
CREATE POLICY "Tenant users insert proposal versions" ON public.proposal_versions FOR INSERT TO authenticated WITH CHECK (tenant_id = public.get_user_tenant_id());

DROP POLICY IF EXISTS "System can manage unified intent" ON public.prospect_unified_intent;
CREATE POLICY "Tenant users manage unified intent" ON public.prospect_unified_intent FOR ALL TO authenticated USING (tenant_id = public.get_user_tenant_id()) WITH CHECK (tenant_id = public.get_user_tenant_id());

DROP POLICY IF EXISTS "Users can create acceptances" ON public.quotation_acceptances;
DROP POLICY IF EXISTS "Users can update acceptances" ON public.quotation_acceptances;
CREATE POLICY "Tenant users insert acceptances" ON public.quotation_acceptances FOR INSERT TO authenticated WITH CHECK (tenant_id = public.get_user_tenant_id());
CREATE POLICY "Tenant users update acceptances" ON public.quotation_acceptances FOR UPDATE TO authenticated USING (tenant_id = public.get_user_tenant_id());

DROP POLICY IF EXISTS "Authenticated users can create approval requests" ON public.quotation_approvals;
CREATE POLICY "Tenant users insert approvals" ON public.quotation_approvals FOR INSERT TO authenticated WITH CHECK (tenant_id = public.get_user_tenant_id());

DROP POLICY IF EXISTS "Authenticated users can create quotation versions" ON public.quotation_versions;
CREATE POLICY "Tenant users insert quotation versions" ON public.quotation_versions FOR INSERT TO authenticated WITH CHECK (tenant_id = public.get_user_tenant_id());

DROP POLICY IF EXISTS "Users can delete proposals" ON public.sales_proposals;
CREATE POLICY "Tenant users delete proposals" ON public.sales_proposals FOR DELETE TO authenticated USING (tenant_id = public.get_user_tenant_id());

-- SYSTEM TABLES
DROP POLICY IF EXISTS "System can insert executions" ON public.automation_executions;
CREATE POLICY "Tenant users insert executions" ON public.automation_executions FOR INSERT TO authenticated WITH CHECK (tenant_id = public.get_user_tenant_id());

DROP POLICY IF EXISTS "System can manage jobs" ON public.background_jobs;
CREATE POLICY "Tenant users manage jobs" ON public.background_jobs FOR ALL TO authenticated USING (tenant_id = public.get_user_tenant_id()) WITH CHECK (tenant_id = public.get_user_tenant_id());

DROP POLICY IF EXISTS "System can manage sync logs" ON public.integration_sync_logs;
CREATE POLICY "Users manage own sync logs" ON public.integration_sync_logs FOR ALL TO authenticated USING (created_by = auth.uid()) WITH CHECK (created_by = auth.uid());

DROP POLICY IF EXISTS "System can manage assignment tracker" ON public.lead_assignment_tracker;
CREATE POLICY "Auth users manage assignment tracker" ON public.lead_assignment_tracker FOR ALL TO authenticated USING (auth.uid() IS NOT NULL) WITH CHECK (auth.uid() IS NOT NULL);

DROP POLICY IF EXISTS "System can manage OTP tokens" ON public.client_otp_tokens;
CREATE POLICY "Auth users manage OTP tokens" ON public.client_otp_tokens FOR ALL TO authenticated USING (auth.uid() IS NOT NULL) WITH CHECK (auth.uid() IS NOT NULL);

DROP POLICY IF EXISTS "Rate limits are system managed" ON public.rate_limits;
DROP POLICY IF EXISTS "System can manage rate limits" ON public.rate_limits;
CREATE POLICY "Tenant users manage rate limits" ON public.rate_limits FOR ALL TO authenticated USING (tenant_id = public.get_user_tenant_id()) WITH CHECK (tenant_id = public.get_user_tenant_id());

DROP POLICY IF EXISTS "Admins can manage permissions" ON public.role_module_permissions;
CREATE POLICY "Admins manage module permissions" ON public.role_module_permissions FOR ALL TO authenticated USING (public.has_role(auth.uid(), 'admin')) WITH CHECK (public.has_role(auth.uid(), 'admin'));
