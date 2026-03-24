
-- ===================================================
-- Add tenant_id to critical business tables missing it
-- ===================================================

-- 1. ticket_comments
ALTER TABLE public.ticket_comments 
ADD COLUMN IF NOT EXISTS tenant_id uuid REFERENCES public.tenants(id);

-- 2. founder_pipeline
ALTER TABLE public.founder_pipeline 
ADD COLUMN IF NOT EXISTS tenant_id uuid REFERENCES public.tenants(id);

-- 3. investor_metrics
ALTER TABLE public.investor_metrics 
ADD COLUMN IF NOT EXISTS tenant_id uuid REFERENCES public.tenants(id);

-- 4. lead_assignment_tracker
ALTER TABLE public.lead_assignment_tracker 
ADD COLUMN IF NOT EXISTS tenant_id uuid REFERENCES public.tenants(id);

-- 5. performance_warnings
ALTER TABLE public.performance_warnings 
ADD COLUMN IF NOT EXISTS tenant_id uuid REFERENCES public.tenants(id);

-- 6. period_incentive_records
ALTER TABLE public.period_incentive_records 
ADD COLUMN IF NOT EXISTS tenant_id uuid REFERENCES public.tenants(id);

-- 7. period_incentive_rules
ALTER TABLE public.period_incentive_rules 
ADD COLUMN IF NOT EXISTS tenant_id uuid REFERENCES public.tenants(id);

-- 8. pip_records
ALTER TABLE public.pip_records 
ADD COLUMN IF NOT EXISTS tenant_id uuid REFERENCES public.tenants(id);

-- 9. sales_team_members
ALTER TABLE public.sales_team_members 
ADD COLUMN IF NOT EXISTS tenant_id uuid REFERENCES public.tenants(id);

-- 10. service_performance
ALTER TABLE public.service_performance 
ADD COLUMN IF NOT EXISTS tenant_id uuid REFERENCES public.tenants(id);

-- 11. team_incentive_rules
ALTER TABLE public.team_incentive_rules 
ADD COLUMN IF NOT EXISTS tenant_id uuid REFERENCES public.tenants(id);

-- 12. team_member_distributions
ALTER TABLE public.team_member_distributions 
ADD COLUMN IF NOT EXISTS tenant_id uuid REFERENCES public.tenants(id);

-- 13. user_dashboard_widgets
ALTER TABLE public.user_dashboard_widgets 
ADD COLUMN IF NOT EXISTS tenant_id uuid REFERENCES public.tenants(id);

-- 14. user_status
ALTER TABLE public.user_status 
ADD COLUMN IF NOT EXISTS tenant_id uuid REFERENCES public.tenants(id);

-- 15. zoho_settings
ALTER TABLE public.zoho_settings 
ADD COLUMN IF NOT EXISTS tenant_id uuid REFERENCES public.tenants(id);

-- 16. integration_sync_logs
ALTER TABLE public.integration_sync_logs 
ADD COLUMN IF NOT EXISTS tenant_id uuid REFERENCES public.tenants(id);

-- 17. reference_tracking
ALTER TABLE public.reference_tracking 
ADD COLUMN IF NOT EXISTS tenant_id uuid REFERENCES public.tenants(id);

-- 18. security_audit_logs (tenant-scoped auditing)
ALTER TABLE public.security_audit_logs 
ADD COLUMN IF NOT EXISTS tenant_id uuid REFERENCES public.tenants(id);

-- ===================================================
-- Backfill existing records with default tenant
-- ===================================================
UPDATE public.ticket_comments SET tenant_id = '00000000-0000-0000-0000-000000000001' WHERE tenant_id IS NULL;
UPDATE public.founder_pipeline SET tenant_id = '00000000-0000-0000-0000-000000000001' WHERE tenant_id IS NULL;
UPDATE public.investor_metrics SET tenant_id = '00000000-0000-0000-0000-000000000001' WHERE tenant_id IS NULL;
UPDATE public.lead_assignment_tracker SET tenant_id = '00000000-0000-0000-0000-000000000001' WHERE tenant_id IS NULL;
UPDATE public.performance_warnings SET tenant_id = '00000000-0000-0000-0000-000000000001' WHERE tenant_id IS NULL;
UPDATE public.period_incentive_records SET tenant_id = '00000000-0000-0000-0000-000000000001' WHERE tenant_id IS NULL;
UPDATE public.period_incentive_rules SET tenant_id = '00000000-0000-0000-0000-000000000001' WHERE tenant_id IS NULL;
UPDATE public.pip_records SET tenant_id = '00000000-0000-0000-0000-000000000001' WHERE tenant_id IS NULL;
UPDATE public.sales_team_members SET tenant_id = '00000000-0000-0000-0000-000000000001' WHERE tenant_id IS NULL;
UPDATE public.service_performance SET tenant_id = '00000000-0000-0000-0000-000000000001' WHERE tenant_id IS NULL;
UPDATE public.team_incentive_rules SET tenant_id = '00000000-0000-0000-0000-000000000001' WHERE tenant_id IS NULL;
UPDATE public.team_member_distributions SET tenant_id = '00000000-0000-0000-0000-000000000001' WHERE tenant_id IS NULL;
UPDATE public.user_dashboard_widgets SET tenant_id = '00000000-0000-0000-0000-000000000001' WHERE tenant_id IS NULL;
UPDATE public.user_status SET tenant_id = '00000000-0000-0000-0000-000000000001' WHERE tenant_id IS NULL;
UPDATE public.zoho_settings SET tenant_id = '00000000-0000-0000-0000-000000000001' WHERE tenant_id IS NULL;
UPDATE public.integration_sync_logs SET tenant_id = '00000000-0000-0000-0000-000000000001' WHERE tenant_id IS NULL;
UPDATE public.reference_tracking SET tenant_id = '00000000-0000-0000-0000-000000000001' WHERE tenant_id IS NULL;
UPDATE public.security_audit_logs SET tenant_id = '00000000-0000-0000-0000-000000000001' WHERE tenant_id IS NULL;

-- ===================================================
-- Create tenant-isolated RLS policies
-- ===================================================

-- ticket_comments
DROP POLICY IF EXISTS "tenant_ticket_comments_select" ON public.ticket_comments;
DROP POLICY IF EXISTS "tenant_ticket_comments_insert" ON public.ticket_comments;
CREATE POLICY "tenant_ticket_comments_select" ON public.ticket_comments FOR SELECT USING (tenant_id = get_user_tenant_id());
CREATE POLICY "tenant_ticket_comments_insert" ON public.ticket_comments FOR INSERT WITH CHECK (tenant_id = get_user_tenant_id());

-- founder_pipeline
ALTER TABLE public.founder_pipeline ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "tenant_founder_pipeline_select" ON public.founder_pipeline;
DROP POLICY IF EXISTS "tenant_founder_pipeline_insert" ON public.founder_pipeline;
DROP POLICY IF EXISTS "tenant_founder_pipeline_update" ON public.founder_pipeline;
DROP POLICY IF EXISTS "tenant_founder_pipeline_delete" ON public.founder_pipeline;
CREATE POLICY "tenant_founder_pipeline_select" ON public.founder_pipeline FOR SELECT USING (tenant_id = get_user_tenant_id());
CREATE POLICY "tenant_founder_pipeline_insert" ON public.founder_pipeline FOR INSERT WITH CHECK (tenant_id = get_user_tenant_id());
CREATE POLICY "tenant_founder_pipeline_update" ON public.founder_pipeline FOR UPDATE USING (tenant_id = get_user_tenant_id());
CREATE POLICY "tenant_founder_pipeline_delete" ON public.founder_pipeline FOR DELETE USING (tenant_id = get_user_tenant_id());

-- investor_metrics
ALTER TABLE public.investor_metrics ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "tenant_investor_metrics_select" ON public.investor_metrics;
DROP POLICY IF EXISTS "tenant_investor_metrics_insert" ON public.investor_metrics;
DROP POLICY IF EXISTS "tenant_investor_metrics_update" ON public.investor_metrics;
DROP POLICY IF EXISTS "tenant_investor_metrics_delete" ON public.investor_metrics;
CREATE POLICY "tenant_investor_metrics_select" ON public.investor_metrics FOR SELECT USING (tenant_id = get_user_tenant_id());
CREATE POLICY "tenant_investor_metrics_insert" ON public.investor_metrics FOR INSERT WITH CHECK (tenant_id = get_user_tenant_id());
CREATE POLICY "tenant_investor_metrics_update" ON public.investor_metrics FOR UPDATE USING (tenant_id = get_user_tenant_id());
CREATE POLICY "tenant_investor_metrics_delete" ON public.investor_metrics FOR DELETE USING (tenant_id = get_user_tenant_id());

-- lead_assignment_tracker
ALTER TABLE public.lead_assignment_tracker ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "tenant_lead_assignment_tracker_select" ON public.lead_assignment_tracker;
DROP POLICY IF EXISTS "tenant_lead_assignment_tracker_insert" ON public.lead_assignment_tracker;
CREATE POLICY "tenant_lead_assignment_tracker_select" ON public.lead_assignment_tracker FOR SELECT USING (tenant_id = get_user_tenant_id());
CREATE POLICY "tenant_lead_assignment_tracker_insert" ON public.lead_assignment_tracker FOR INSERT WITH CHECK (tenant_id = get_user_tenant_id());

-- performance_warnings
ALTER TABLE public.performance_warnings ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "tenant_performance_warnings_select" ON public.performance_warnings;
DROP POLICY IF EXISTS "tenant_performance_warnings_insert" ON public.performance_warnings;
CREATE POLICY "tenant_performance_warnings_select" ON public.performance_warnings FOR SELECT USING (tenant_id = get_user_tenant_id());
CREATE POLICY "tenant_performance_warnings_insert" ON public.performance_warnings FOR INSERT WITH CHECK (tenant_id = get_user_tenant_id());

-- period_incentive_records
ALTER TABLE public.period_incentive_records ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "tenant_period_incentive_records_select" ON public.period_incentive_records;
DROP POLICY IF EXISTS "tenant_period_incentive_records_insert" ON public.period_incentive_records;
CREATE POLICY "tenant_period_incentive_records_select" ON public.period_incentive_records FOR SELECT USING (tenant_id = get_user_tenant_id());
CREATE POLICY "tenant_period_incentive_records_insert" ON public.period_incentive_records FOR INSERT WITH CHECK (tenant_id = get_user_tenant_id());

-- period_incentive_rules
ALTER TABLE public.period_incentive_rules ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "tenant_period_incentive_rules_select" ON public.period_incentive_rules;
DROP POLICY IF EXISTS "tenant_period_incentive_rules_insert" ON public.period_incentive_rules;
DROP POLICY IF EXISTS "tenant_period_incentive_rules_update" ON public.period_incentive_rules;
CREATE POLICY "tenant_period_incentive_rules_select" ON public.period_incentive_rules FOR SELECT USING (tenant_id = get_user_tenant_id());
CREATE POLICY "tenant_period_incentive_rules_insert" ON public.period_incentive_rules FOR INSERT WITH CHECK (tenant_id = get_user_tenant_id());
CREATE POLICY "tenant_period_incentive_rules_update" ON public.period_incentive_rules FOR UPDATE USING (tenant_id = get_user_tenant_id());

-- pip_records
ALTER TABLE public.pip_records ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "tenant_pip_records_select" ON public.pip_records;
DROP POLICY IF EXISTS "tenant_pip_records_insert" ON public.pip_records;
DROP POLICY IF EXISTS "tenant_pip_records_update" ON public.pip_records;
CREATE POLICY "tenant_pip_records_select" ON public.pip_records FOR SELECT USING (tenant_id = get_user_tenant_id());
CREATE POLICY "tenant_pip_records_insert" ON public.pip_records FOR INSERT WITH CHECK (tenant_id = get_user_tenant_id());
CREATE POLICY "tenant_pip_records_update" ON public.pip_records FOR UPDATE USING (tenant_id = get_user_tenant_id());

-- sales_team_members
ALTER TABLE public.sales_team_members ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "tenant_sales_team_members_select" ON public.sales_team_members;
DROP POLICY IF EXISTS "tenant_sales_team_members_insert" ON public.sales_team_members;
DROP POLICY IF EXISTS "tenant_sales_team_members_update" ON public.sales_team_members;
DROP POLICY IF EXISTS "tenant_sales_team_members_delete" ON public.sales_team_members;
CREATE POLICY "tenant_sales_team_members_select" ON public.sales_team_members FOR SELECT USING (tenant_id = get_user_tenant_id());
CREATE POLICY "tenant_sales_team_members_insert" ON public.sales_team_members FOR INSERT WITH CHECK (tenant_id = get_user_tenant_id());
CREATE POLICY "tenant_sales_team_members_update" ON public.sales_team_members FOR UPDATE USING (tenant_id = get_user_tenant_id());
CREATE POLICY "tenant_sales_team_members_delete" ON public.sales_team_members FOR DELETE USING (tenant_id = get_user_tenant_id());

-- service_performance
ALTER TABLE public.service_performance ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "tenant_service_performance_select" ON public.service_performance;
DROP POLICY IF EXISTS "tenant_service_performance_insert" ON public.service_performance;
CREATE POLICY "tenant_service_performance_select" ON public.service_performance FOR SELECT USING (tenant_id = get_user_tenant_id());
CREATE POLICY "tenant_service_performance_insert" ON public.service_performance FOR INSERT WITH CHECK (tenant_id = get_user_tenant_id());

-- team_incentive_rules
ALTER TABLE public.team_incentive_rules ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "tenant_team_incentive_rules_select" ON public.team_incentive_rules;
DROP POLICY IF EXISTS "tenant_team_incentive_rules_insert" ON public.team_incentive_rules;
DROP POLICY IF EXISTS "tenant_team_incentive_rules_update" ON public.team_incentive_rules;
CREATE POLICY "tenant_team_incentive_rules_select" ON public.team_incentive_rules FOR SELECT USING (tenant_id = get_user_tenant_id());
CREATE POLICY "tenant_team_incentive_rules_insert" ON public.team_incentive_rules FOR INSERT WITH CHECK (tenant_id = get_user_tenant_id());
CREATE POLICY "tenant_team_incentive_rules_update" ON public.team_incentive_rules FOR UPDATE USING (tenant_id = get_user_tenant_id());

-- team_member_distributions
ALTER TABLE public.team_member_distributions ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "tenant_team_member_distributions_select" ON public.team_member_distributions;
DROP POLICY IF EXISTS "tenant_team_member_distributions_insert" ON public.team_member_distributions;
CREATE POLICY "tenant_team_member_distributions_select" ON public.team_member_distributions FOR SELECT USING (tenant_id = get_user_tenant_id());
CREATE POLICY "tenant_team_member_distributions_insert" ON public.team_member_distributions FOR INSERT WITH CHECK (tenant_id = get_user_tenant_id());

-- user_dashboard_widgets (user-scoped but tenant-isolated)
ALTER TABLE public.user_dashboard_widgets ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "tenant_user_dashboard_widgets_select" ON public.user_dashboard_widgets;
DROP POLICY IF EXISTS "tenant_user_dashboard_widgets_insert" ON public.user_dashboard_widgets;
DROP POLICY IF EXISTS "tenant_user_dashboard_widgets_update" ON public.user_dashboard_widgets;
DROP POLICY IF EXISTS "tenant_user_dashboard_widgets_delete" ON public.user_dashboard_widgets;
CREATE POLICY "tenant_user_dashboard_widgets_select" ON public.user_dashboard_widgets FOR SELECT USING (tenant_id = get_user_tenant_id());
CREATE POLICY "tenant_user_dashboard_widgets_insert" ON public.user_dashboard_widgets FOR INSERT WITH CHECK (tenant_id = get_user_tenant_id());
CREATE POLICY "tenant_user_dashboard_widgets_update" ON public.user_dashboard_widgets FOR UPDATE USING (tenant_id = get_user_tenant_id());
CREATE POLICY "tenant_user_dashboard_widgets_delete" ON public.user_dashboard_widgets FOR DELETE USING (tenant_id = get_user_tenant_id());

-- user_status
ALTER TABLE public.user_status ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "tenant_user_status_select" ON public.user_status;
DROP POLICY IF EXISTS "tenant_user_status_insert" ON public.user_status;
DROP POLICY IF EXISTS "tenant_user_status_update" ON public.user_status;
CREATE POLICY "tenant_user_status_select" ON public.user_status FOR SELECT USING (tenant_id = get_user_tenant_id());
CREATE POLICY "tenant_user_status_insert" ON public.user_status FOR INSERT WITH CHECK (tenant_id = get_user_tenant_id());
CREATE POLICY "tenant_user_status_update" ON public.user_status FOR UPDATE USING (tenant_id = get_user_tenant_id());

-- zoho_settings
ALTER TABLE public.zoho_settings ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "tenant_zoho_settings_select" ON public.zoho_settings;
DROP POLICY IF EXISTS "tenant_zoho_settings_insert" ON public.zoho_settings;
DROP POLICY IF EXISTS "tenant_zoho_settings_update" ON public.zoho_settings;
CREATE POLICY "tenant_zoho_settings_select" ON public.zoho_settings FOR SELECT USING (tenant_id = get_user_tenant_id());
CREATE POLICY "tenant_zoho_settings_insert" ON public.zoho_settings FOR INSERT WITH CHECK (tenant_id = get_user_tenant_id());
CREATE POLICY "tenant_zoho_settings_update" ON public.zoho_settings FOR UPDATE USING (tenant_id = get_user_tenant_id());

-- integration_sync_logs
ALTER TABLE public.integration_sync_logs ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "tenant_integration_sync_logs_select" ON public.integration_sync_logs;
DROP POLICY IF EXISTS "tenant_integration_sync_logs_insert" ON public.integration_sync_logs;
CREATE POLICY "tenant_integration_sync_logs_select" ON public.integration_sync_logs FOR SELECT USING (tenant_id = get_user_tenant_id());
CREATE POLICY "tenant_integration_sync_logs_insert" ON public.integration_sync_logs FOR INSERT WITH CHECK (tenant_id = get_user_tenant_id());

-- reference_tracking
ALTER TABLE public.reference_tracking ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "tenant_reference_tracking_select" ON public.reference_tracking;
DROP POLICY IF EXISTS "tenant_reference_tracking_insert" ON public.reference_tracking;
DROP POLICY IF EXISTS "tenant_reference_tracking_update" ON public.reference_tracking;
CREATE POLICY "tenant_reference_tracking_select" ON public.reference_tracking FOR SELECT USING (tenant_id = get_user_tenant_id());
CREATE POLICY "tenant_reference_tracking_insert" ON public.reference_tracking FOR INSERT WITH CHECK (tenant_id = get_user_tenant_id());
CREATE POLICY "tenant_reference_tracking_update" ON public.reference_tracking FOR UPDATE USING (tenant_id = get_user_tenant_id());

-- security_audit_logs
ALTER TABLE public.security_audit_logs ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "tenant_security_audit_logs_select" ON public.security_audit_logs;
DROP POLICY IF EXISTS "tenant_security_audit_logs_insert" ON public.security_audit_logs;
CREATE POLICY "tenant_security_audit_logs_select" ON public.security_audit_logs FOR SELECT USING (tenant_id = get_user_tenant_id());
CREATE POLICY "tenant_security_audit_logs_insert" ON public.security_audit_logs FOR INSERT WITH CHECK (tenant_id = get_user_tenant_id());
