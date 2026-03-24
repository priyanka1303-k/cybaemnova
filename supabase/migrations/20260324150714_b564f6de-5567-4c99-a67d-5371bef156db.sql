
-- Fix remaining permissive INSERT/UPDATE/DELETE policies

-- amc_renewals
DROP POLICY IF EXISTS "amc_renewals_select" ON public.amc_renewals;
DROP POLICY IF EXISTS "amc_renewals_insert" ON public.amc_renewals;
DROP POLICY IF EXISTS "amc_renewals_update" ON public.amc_renewals;
CREATE POLICY "amc_renewals_tenant_select" ON public.amc_renewals FOR SELECT USING (tenant_id = public.get_user_tenant_id());
CREATE POLICY "amc_renewals_tenant_insert" ON public.amc_renewals FOR INSERT WITH CHECK (tenant_id = public.get_user_tenant_id());
CREATE POLICY "amc_renewals_tenant_update" ON public.amc_renewals FOR UPDATE USING (tenant_id = public.get_user_tenant_id()) WITH CHECK (tenant_id = public.get_user_tenant_id());

-- it_tickets
DROP POLICY IF EXISTS "it_tickets_select" ON public.it_tickets;
DROP POLICY IF EXISTS "it_tickets_insert" ON public.it_tickets;
DROP POLICY IF EXISTS "it_tickets_update" ON public.it_tickets;
CREATE POLICY "it_tickets_tenant_select" ON public.it_tickets FOR SELECT USING (tenant_id = public.get_user_tenant_id());
CREATE POLICY "it_tickets_tenant_insert" ON public.it_tickets FOR INSERT WITH CHECK (tenant_id = public.get_user_tenant_id());
CREATE POLICY "it_tickets_tenant_update" ON public.it_tickets FOR UPDATE USING (tenant_id = public.get_user_tenant_id()) WITH CHECK (tenant_id = public.get_user_tenant_id());

-- monitored_devices
DROP POLICY IF EXISTS "monitored_devices_select" ON public.monitored_devices;
DROP POLICY IF EXISTS "monitored_devices_insert" ON public.monitored_devices;
DROP POLICY IF EXISTS "monitored_devices_update" ON public.monitored_devices;
CREATE POLICY "monitored_devices_tenant_select" ON public.monitored_devices FOR SELECT USING (tenant_id = public.get_user_tenant_id());
CREATE POLICY "monitored_devices_tenant_insert" ON public.monitored_devices FOR INSERT WITH CHECK (tenant_id = public.get_user_tenant_id());
CREATE POLICY "monitored_devices_tenant_update" ON public.monitored_devices FOR UPDATE USING (tenant_id = public.get_user_tenant_id()) WITH CHECK (tenant_id = public.get_user_tenant_id());

-- monitoring_metrics
DROP POLICY IF EXISTS "monitoring_metrics_select" ON public.monitoring_metrics;
DROP POLICY IF EXISTS "monitoring_metrics_insert" ON public.monitoring_metrics;
CREATE POLICY "monitoring_metrics_tenant_select" ON public.monitoring_metrics FOR SELECT USING (tenant_id = public.get_user_tenant_id());
CREATE POLICY "monitoring_metrics_tenant_insert" ON public.monitoring_metrics FOR INSERT WITH CHECK (tenant_id = public.get_user_tenant_id());

-- network_scans
DROP POLICY IF EXISTS "network_scans_select" ON public.network_scans;
DROP POLICY IF EXISTS "network_scans_insert" ON public.network_scans;
DROP POLICY IF EXISTS "network_scans_update" ON public.network_scans;
CREATE POLICY "network_scans_tenant_select" ON public.network_scans FOR SELECT USING (tenant_id = public.get_user_tenant_id());
CREATE POLICY "network_scans_tenant_insert" ON public.network_scans FOR INSERT WITH CHECK (tenant_id = public.get_user_tenant_id());
CREATE POLICY "network_scans_tenant_update" ON public.network_scans FOR UPDATE USING (tenant_id = public.get_user_tenant_id()) WITH CHECK (tenant_id = public.get_user_tenant_id());

-- Fix remaining SELECT-only permissive policies on business tables
DROP POLICY IF EXISTS "Users can view global settings" ON public.ai_global_settings;
CREATE POLICY "ai_global_settings_tenant_select" ON public.ai_global_settings FOR SELECT USING (tenant_id = public.get_user_tenant_id());

DROP POLICY IF EXISTS "Users can view AI role access" ON public.ai_role_access;
CREATE POLICY "ai_role_access_tenant_select" ON public.ai_role_access FOR SELECT USING (tenant_id = public.get_user_tenant_id());

DROP POLICY IF EXISTS "Users can view AI team access" ON public.ai_team_access;
CREATE POLICY "ai_team_access_tenant_select" ON public.ai_team_access FOR SELECT USING (tenant_id = public.get_user_tenant_id());

DROP POLICY IF EXISTS "tenant_period_incentive_rules_select" ON public.period_incentive_rules;
CREATE POLICY "period_incentive_rules_tenant_select" ON public.period_incentive_rules FOR SELECT USING (tenant_id = public.get_user_tenant_id());

DROP POLICY IF EXISTS "Users can view proposal audit logs" ON public.proposal_audit_log;
CREATE POLICY "proposal_audit_log_tenant_select" ON public.proposal_audit_log FOR SELECT USING (tenant_id = public.get_user_tenant_id());

DROP POLICY IF EXISTS "Users can view proposal templates" ON public.proposal_templates;
CREATE POLICY "proposal_templates_tenant_select" ON public.proposal_templates FOR SELECT USING (tenant_id = public.get_user_tenant_id());

DROP POLICY IF EXISTS "Users can view proposal versions" ON public.proposal_versions;
CREATE POLICY "proposal_versions_tenant_select" ON public.proposal_versions FOR SELECT USING (tenant_id = public.get_user_tenant_id());

DROP POLICY IF EXISTS "purchase_approval_history_select" ON public.purchase_approval_history;
CREATE POLICY "purchase_approval_history_tenant_select" ON public.purchase_approval_history FOR SELECT USING (tenant_id = public.get_user_tenant_id());

DROP POLICY IF EXISTS "purchase_order_assignments_select" ON public.purchase_order_assignments;
CREATE POLICY "purchase_order_assignments_tenant_select" ON public.purchase_order_assignments FOR SELECT USING (tenant_id = public.get_user_tenant_id());

DROP POLICY IF EXISTS "purchase_request_assignments_select" ON public.purchase_request_assignments;
CREATE POLICY "purchase_request_assignments_tenant_select" ON public.purchase_request_assignments FOR SELECT USING (tenant_id = public.get_user_tenant_id());

DROP POLICY IF EXISTS "purchase_task_assignments_select" ON public.purchase_task_assignments;
CREATE POLICY "purchase_task_assignments_tenant_select" ON public.purchase_task_assignments FOR SELECT USING (tenant_id = public.get_user_tenant_id());

DROP POLICY IF EXISTS "Users can view quotation number config" ON public.quotation_number_config;
CREATE POLICY "quotation_number_config_tenant_select" ON public.quotation_number_config FOR SELECT USING (tenant_id = public.get_user_tenant_id());

DROP POLICY IF EXISTS "Users can view pricing violations" ON public.quotation_pricing_violations;
CREATE POLICY "quotation_pricing_violations_tenant_select" ON public.quotation_pricing_violations FOR SELECT USING (tenant_id = public.get_user_tenant_id());

DROP POLICY IF EXISTS "Users can view service templates" ON public.quotation_service_templates;
CREATE POLICY "quotation_service_templates_tenant_select" ON public.quotation_service_templates FOR SELECT USING (tenant_id = public.get_user_tenant_id());

DROP POLICY IF EXISTS "Users can view SLA config" ON public.quotation_sla_config;
CREATE POLICY "quotation_sla_config_tenant_select" ON public.quotation_sla_config FOR SELECT USING (tenant_id = public.get_user_tenant_id());

DROP POLICY IF EXISTS "tenant_reference_tracking_select" ON public.reference_tracking;
CREATE POLICY "reference_tracking_tenant_select" ON public.reference_tracking FOR SELECT USING (tenant_id = public.get_user_tenant_id());

DROP POLICY IF EXISTS "Users can view permissions" ON public.role_feature_permissions;
CREATE POLICY "role_feature_permissions_tenant_select" ON public.role_feature_permissions FOR SELECT USING (tenant_id = public.get_user_tenant_id());

DROP POLICY IF EXISTS "Users can view role field visibility" ON public.role_field_visibility;
CREATE POLICY "role_field_visibility_tenant_select" ON public.role_field_visibility FOR SELECT USING (tenant_id = public.get_user_tenant_id());

DROP POLICY IF EXISTS "tenant_user_status_select" ON public.user_status;
CREATE POLICY "user_status_tenant_select" ON public.user_status FOR SELECT USING (tenant_id = public.get_user_tenant_id());

DROP POLICY IF EXISTS "vendor_assignments_select" ON public.vendor_assignments;
CREATE POLICY "vendor_assignments_tenant_select" ON public.vendor_assignments FOR SELECT USING (tenant_id = public.get_user_tenant_id());
