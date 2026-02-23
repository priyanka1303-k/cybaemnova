
-- Add critical missing tenant_id indexes for performance
CREATE INDEX IF NOT EXISTS idx_activity_logs_tenant ON public.activity_logs (tenant_id);
CREATE INDEX IF NOT EXISTS idx_audit_logs_tenant ON public.audit_logs (tenant_id);
CREATE INDEX IF NOT EXISTS idx_ai_insights_tenant ON public.ai_insights (tenant_id);
CREATE INDEX IF NOT EXISTS idx_ai_prospects_tenant ON public.ai_prospects (tenant_id);
CREATE INDEX IF NOT EXISTS idx_badges_tenant ON public.badges (tenant_id);
CREATE INDEX IF NOT EXISTS idx_call_logs_tenant ON public.call_logs (tenant_id);
CREATE INDEX IF NOT EXISTS idx_chat_messages_tenant ON public.chat_messages (tenant_id);
CREATE INDEX IF NOT EXISTS idx_commission_records_tenant ON public.commission_records (tenant_id);
CREATE INDEX IF NOT EXISTS idx_email_logs_tenant ON public.email_logs (tenant_id);
CREATE INDEX IF NOT EXISTS idx_email_queue_tenant ON public.email_queue (tenant_id);
CREATE INDEX IF NOT EXISTS idx_incentive_calculations_tenant ON public.incentive_calculations (tenant_id);
CREATE INDEX IF NOT EXISTS idx_invoices_tenant ON public.invoices (tenant_id);
CREATE INDEX IF NOT EXISTS idx_notifications_tenant ON public.notifications (tenant_id);
CREATE INDEX IF NOT EXISTS idx_quotations_tenant ON public.quotations (tenant_id);
CREATE INDEX IF NOT EXISTS idx_proposals_tenant ON public.proposals (tenant_id);
