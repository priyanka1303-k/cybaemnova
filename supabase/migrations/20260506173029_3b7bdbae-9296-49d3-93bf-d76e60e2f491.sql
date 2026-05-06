
-- Helper note: some tables store tenant_id as TEXT; cast accordingly.

-- 1) password_reset_tokens
DROP POLICY IF EXISTS "Service role manages password reset tokens" ON public.password_reset_tokens;

-- 2) cloudflare_connections (tenant_id TEXT)
DROP POLICY IF EXISTS "Users can manage cloudflare connections" ON public.cloudflare_connections;
CREATE POLICY "cf_conn_tenant_select" ON public.cloudflare_connections FOR SELECT TO authenticated
  USING (tenant_id = public.get_user_tenant_id()::text);
CREATE POLICY "cf_conn_admin_write" ON public.cloudflare_connections FOR ALL TO authenticated
  USING (tenant_id = public.get_user_tenant_id()::text AND (public.has_role(auth.uid(),'admin') OR public.has_role(auth.uid(),'tenant_admin') OR public.has_role(auth.uid(),'super_admin') OR public.has_role(auth.uid(),'founder')))
  WITH CHECK (tenant_id = public.get_user_tenant_id()::text AND (public.has_role(auth.uid(),'admin') OR public.has_role(auth.uid(),'tenant_admin') OR public.has_role(auth.uid(),'super_admin') OR public.has_role(auth.uid(),'founder')));

-- 3) domain_authentications (tenant_id TEXT)
DROP POLICY IF EXISTS "Users can view their tenant domains" ON public.domain_authentications;
DROP POLICY IF EXISTS "Users can insert domains" ON public.domain_authentications;
DROP POLICY IF EXISTS "Users can update their tenant domains" ON public.domain_authentications;
DROP POLICY IF EXISTS "Users can delete their tenant domains" ON public.domain_authentications;
CREATE POLICY "da_select" ON public.domain_authentications FOR SELECT TO authenticated
  USING (tenant_id = public.get_user_tenant_id()::text);
CREATE POLICY "da_admin_write" ON public.domain_authentications FOR ALL TO authenticated
  USING (tenant_id = public.get_user_tenant_id()::text AND (public.has_role(auth.uid(),'admin') OR public.has_role(auth.uid(),'tenant_admin') OR public.has_role(auth.uid(),'super_admin') OR public.has_role(auth.uid(),'founder')))
  WITH CHECK (tenant_id = public.get_user_tenant_id()::text AND (public.has_role(auth.uid(),'admin') OR public.has_role(auth.uid(),'tenant_admin') OR public.has_role(auth.uid(),'super_admin') OR public.has_role(auth.uid(),'founder')));

-- 4) proposal_esign (uuid)
DROP POLICY IF EXISTS "auth_select_proposal_esign" ON public.proposal_esign;
CREATE POLICY "proposal_esign_select_tenant" ON public.proposal_esign FOR SELECT TO authenticated
  USING (tenant_id = public.get_user_tenant_id());

-- 5) external_invoice_status (uuid)
DROP POLICY IF EXISTS "Authenticated users can view external invoice status" ON public.external_invoice_status;
CREATE POLICY "ext_invoice_status_select_tenant" ON public.external_invoice_status FOR SELECT TO authenticated
  USING (tenant_id = public.get_user_tenant_id());

-- 6) email_threads (uuid)
DROP POLICY IF EXISTS "Authenticated users can manage email threads" ON public.email_threads;
CREATE POLICY "email_threads_tenant_all" ON public.email_threads FOR ALL TO authenticated
  USING (tenant_id = public.get_user_tenant_id())
  WITH CHECK (tenant_id = public.get_user_tenant_id());

-- 7) client_locations (uuid)
DROP POLICY IF EXISTS "Authenticated users can view client locations" ON public.client_locations;
DROP POLICY IF EXISTS "Authenticated users can insert client locations" ON public.client_locations;
DROP POLICY IF EXISTS "Authenticated users can update client locations" ON public.client_locations;
DROP POLICY IF EXISTS "Authenticated users can delete client locations" ON public.client_locations;
CREATE POLICY "client_locations_tenant_all" ON public.client_locations FOR ALL TO authenticated
  USING (tenant_id = public.get_user_tenant_id())
  WITH CHECK (tenant_id = public.get_user_tenant_id());

-- 8) lead_behavior_scores (uuid)
DROP POLICY IF EXISTS "Authenticated users can manage lead behavior scores" ON public.lead_behavior_scores;
CREATE POLICY "lead_behavior_scores_tenant_all" ON public.lead_behavior_scores FOR ALL TO authenticated
  USING (tenant_id = public.get_user_tenant_id())
  WITH CHECK (tenant_id = public.get_user_tenant_id());

-- 9) email_reputation_stats (text)
DROP POLICY IF EXISTS "Users can manage email reputation stats" ON public.email_reputation_stats;
CREATE POLICY "email_rep_stats_tenant_all" ON public.email_reputation_stats FOR ALL TO authenticated
  USING (tenant_id = public.get_user_tenant_id()::text)
  WITH CHECK (tenant_id = public.get_user_tenant_id()::text);

-- 10) proposal_audit_log
DROP POLICY IF EXISTS "Users can view proposal audit" ON public.proposal_audit_log;

-- 11) proposal_approvals (uuid)
DROP POLICY IF EXISTS "auth_select_proposal_approvals" ON public.proposal_approvals;
CREATE POLICY "proposal_approvals_select_tenant" ON public.proposal_approvals FOR SELECT TO authenticated
  USING (tenant_id = public.get_user_tenant_id());

-- 12) email_follow_up_tasks (text)
DROP POLICY IF EXISTS "Users can view their follow-up tasks" ON public.email_follow_up_tasks;
CREATE POLICY "email_followup_select_tenant" ON public.email_follow_up_tasks FOR SELECT TO authenticated
  USING (tenant_id = public.get_user_tenant_id()::text);

-- 13) visit_engineer_assignments (uuid)
DROP POLICY IF EXISTS "Authenticated users can view visit assignments" ON public.visit_engineer_assignments;
DROP POLICY IF EXISTS "Authenticated users can insert visit assignments" ON public.visit_engineer_assignments;
DROP POLICY IF EXISTS "Authenticated users can update visit assignments" ON public.visit_engineer_assignments;
DROP POLICY IF EXISTS "Authenticated users can delete visit assignments" ON public.visit_engineer_assignments;
CREATE POLICY "visit_eng_assign_tenant_all" ON public.visit_engineer_assignments FOR ALL TO authenticated
  USING (tenant_id = public.get_user_tenant_id())
  WITH CHECK (tenant_id = public.get_user_tenant_id());

-- 14) email_attachments
DROP POLICY IF EXISTS "Authenticated users can view email attachments" ON public.email_attachments;
CREATE POLICY "email_attachments_select_tenant" ON public.email_attachments FOR SELECT TO authenticated
  USING (
    EXISTS (SELECT 1 FROM public.email_messages em WHERE em.id = email_attachments.email_id AND em.tenant_id = public.get_user_tenant_id())
    OR EXISTS (SELECT 1 FROM public.email_logs el WHERE el.id = email_attachments.email_id AND el.tenant_id = public.get_user_tenant_id())
  );

-- 15) email_events
DROP POLICY IF EXISTS "Authenticated users can view email events" ON public.email_events;
CREATE POLICY "email_events_select_tenant" ON public.email_events FOR SELECT TO authenticated
  USING (
    EXISTS (SELECT 1 FROM public.email_messages em WHERE em.id = email_events.email_id AND em.tenant_id = public.get_user_tenant_id())
    OR EXISTS (SELECT 1 FROM public.email_logs el WHERE el.id = email_events.email_id AND el.tenant_id = public.get_user_tenant_id())
  );

-- 16) website_leads (no tenant_id; restrict to admin/marketing roles)
DROP POLICY IF EXISTS "Allow authenticated read on website_leads" ON public.website_leads;
CREATE POLICY "website_leads_admin_read" ON public.website_leads FOR SELECT TO authenticated
  USING (
    public.has_role(auth.uid(),'admin') OR public.has_role(auth.uid(),'tenant_admin') OR
    public.has_role(auth.uid(),'super_admin') OR public.has_role(auth.uid(),'founder') OR
    public.has_role(auth.uid(),'marketing_manager') OR public.has_role(auth.uid(),'digital_marketing')
  );

-- 17) user_status: drop public read
DROP POLICY IF EXISTS "Anyone can view user status" ON public.user_status;

-- 18) automation_templates: restrict to authenticated
DROP POLICY IF EXISTS "Public read for templates" ON public.automation_templates;
CREATE POLICY "automation_templates_authenticated_read" ON public.automation_templates FOR SELECT TO authenticated
  USING (true);

-- 19) Storage: client-logos bucket - tenant prefix path
DROP POLICY IF EXISTS "Authenticated read client-logos" ON storage.objects;
DROP POLICY IF EXISTS "Authenticated upload client-logos" ON storage.objects;
DROP POLICY IF EXISTS "Authenticated update client-logos" ON storage.objects;
DROP POLICY IF EXISTS "Authenticated delete client-logos" ON storage.objects;
CREATE POLICY "client_logos_tenant_select" ON storage.objects FOR SELECT TO authenticated
  USING (bucket_id = 'client-logos' AND (storage.foldername(name))[1] = public.get_user_tenant_id()::text);
CREATE POLICY "client_logos_tenant_insert" ON storage.objects FOR INSERT TO authenticated
  WITH CHECK (bucket_id = 'client-logos' AND (storage.foldername(name))[1] = public.get_user_tenant_id()::text);
CREATE POLICY "client_logos_tenant_update" ON storage.objects FOR UPDATE TO authenticated
  USING (bucket_id = 'client-logos' AND (storage.foldername(name))[1] = public.get_user_tenant_id()::text);
CREATE POLICY "client_logos_tenant_delete" ON storage.objects FOR DELETE TO authenticated
  USING (bucket_id = 'client-logos' AND (storage.foldername(name))[1] = public.get_user_tenant_id()::text);
