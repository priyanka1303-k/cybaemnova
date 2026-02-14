
-- =====================================================
-- MULTI-TENANT ISOLATION: COMPREHENSIVE FIX
-- =====================================================

-- Disable USER triggers (not system) during bulk backfill
ALTER TABLE public.closures DISABLE TRIGGER USER;
ALTER TABLE public.leads DISABLE TRIGGER USER;
ALTER TABLE public.clients DISABLE TRIGGER USER;
ALTER TABLE public.quotations DISABLE TRIGGER USER;
ALTER TABLE public.profiles DISABLE TRIGGER USER;
ALTER TABLE public.documents DISABLE TRIGGER USER;
ALTER TABLE public.projects DISABLE TRIGGER USER;
ALTER TABLE public.tasks DISABLE TRIGGER USER;
ALTER TABLE public.time_entries DISABLE TRIGGER USER;
ALTER TABLE public.notifications DISABLE TRIGGER USER;
ALTER TABLE public.email_logs DISABLE TRIGGER USER;
ALTER TABLE public.audit_logs DISABLE TRIGGER USER;
ALTER TABLE public.payment_transactions DISABLE TRIGGER USER;
ALTER TABLE public.delivery_sla DISABLE TRIGGER USER;
ALTER TABLE public.sla_alerts DISABLE TRIGGER USER;
ALTER TABLE public.delivery_assignment_rules DISABLE TRIGGER USER;
ALTER TABLE public.delivery_assignment_logs DISABLE TRIGGER USER;
ALTER TABLE public.badges DISABLE TRIGGER USER;
ALTER TABLE public.services DISABLE TRIGGER USER;
ALTER TABLE public.industries DISABLE TRIGGER USER;
ALTER TABLE public.branches DISABLE TRIGGER USER;

-- PART 1: Add tenant_id to tables missing it
ALTER TABLE public.companies ADD COLUMN IF NOT EXISTS tenant_id uuid DEFAULT '00000000-0000-0000-0000-000000000001'::uuid;
UPDATE public.companies SET tenant_id = '00000000-0000-0000-0000-000000000001'::uuid WHERE tenant_id IS NULL;
ALTER TABLE public.companies ALTER COLUMN tenant_id SET NOT NULL;

ALTER TABLE public.weekly_reviews ADD COLUMN IF NOT EXISTS tenant_id uuid DEFAULT '00000000-0000-0000-0000-000000000001'::uuid;
UPDATE public.weekly_reviews SET tenant_id = '00000000-0000-0000-0000-000000000001'::uuid WHERE tenant_id IS NULL;
ALTER TABLE public.weekly_reviews ALTER COLUMN tenant_id SET NOT NULL;

ALTER TABLE public.proposals ADD COLUMN IF NOT EXISTS tenant_id uuid DEFAULT '00000000-0000-0000-0000-000000000001'::uuid;
UPDATE public.proposals SET tenant_id = '00000000-0000-0000-0000-000000000001'::uuid WHERE tenant_id IS NULL;
ALTER TABLE public.proposals ALTER COLUMN tenant_id SET NOT NULL;

ALTER TABLE public.weekly_performance ADD COLUMN IF NOT EXISTS tenant_id uuid DEFAULT '00000000-0000-0000-0000-000000000001'::uuid;
UPDATE public.weekly_performance SET tenant_id = '00000000-0000-0000-0000-000000000001'::uuid WHERE tenant_id IS NULL;
ALTER TABLE public.weekly_performance ALTER COLUMN tenant_id SET NOT NULL;

ALTER TABLE public.weekly_action_items ADD COLUMN IF NOT EXISTS tenant_id uuid DEFAULT '00000000-0000-0000-0000-000000000001'::uuid;
UPDATE public.weekly_action_items SET tenant_id = '00000000-0000-0000-0000-000000000001'::uuid WHERE tenant_id IS NULL;
ALTER TABLE public.weekly_action_items ALTER COLUMN tenant_id SET NOT NULL;

ALTER TABLE public.performance_targets ADD COLUMN IF NOT EXISTS tenant_id uuid DEFAULT '00000000-0000-0000-0000-000000000001'::uuid;
UPDATE public.performance_targets SET tenant_id = '00000000-0000-0000-0000-000000000001'::uuid WHERE tenant_id IS NULL;
ALTER TABLE public.performance_targets ALTER COLUMN tenant_id SET NOT NULL;

ALTER TABLE public.team_incentive_records ADD COLUMN IF NOT EXISTS tenant_id uuid DEFAULT '00000000-0000-0000-0000-000000000001'::uuid;
UPDATE public.team_incentive_records SET tenant_id = '00000000-0000-0000-0000-000000000001'::uuid WHERE tenant_id IS NULL;
ALTER TABLE public.team_incentive_records ALTER COLUMN tenant_id SET NOT NULL;

-- PART 2: Set NOT NULL on nullable tenant_id columns
UPDATE public.closures SET tenant_id = '00000000-0000-0000-0000-000000000001'::uuid WHERE tenant_id IS NULL;
ALTER TABLE public.closures ALTER COLUMN tenant_id SET NOT NULL;
ALTER TABLE public.closures ALTER COLUMN tenant_id SET DEFAULT '00000000-0000-0000-0000-000000000001'::uuid;

UPDATE public.leads SET tenant_id = '00000000-0000-0000-0000-000000000001'::uuid WHERE tenant_id IS NULL;
ALTER TABLE public.leads ALTER COLUMN tenant_id SET NOT NULL;

UPDATE public.profiles SET tenant_id = '00000000-0000-0000-0000-000000000001'::uuid WHERE tenant_id IS NULL;
ALTER TABLE public.profiles ALTER COLUMN tenant_id SET NOT NULL;

UPDATE public.quotations SET tenant_id = '00000000-0000-0000-0000-000000000001'::uuid WHERE tenant_id IS NULL;
ALTER TABLE public.quotations ALTER COLUMN tenant_id SET NOT NULL;

UPDATE public.clients SET tenant_id = '00000000-0000-0000-0000-000000000001'::uuid WHERE tenant_id IS NULL;
ALTER TABLE public.clients ALTER COLUMN tenant_id SET NOT NULL;

UPDATE public.organization_settings SET tenant_id = '00000000-0000-0000-0000-000000000001'::uuid WHERE tenant_id IS NULL;
ALTER TABLE public.organization_settings ALTER COLUMN tenant_id SET NOT NULL;

UPDATE public.documents SET tenant_id = '00000000-0000-0000-0000-000000000001'::uuid WHERE tenant_id IS NULL;
ALTER TABLE public.documents ALTER COLUMN tenant_id SET NOT NULL;

UPDATE public.projects SET tenant_id = '00000000-0000-0000-0000-000000000001'::uuid WHERE tenant_id IS NULL;
ALTER TABLE public.projects ALTER COLUMN tenant_id SET NOT NULL;

UPDATE public.tasks SET tenant_id = '00000000-0000-0000-0000-000000000001'::uuid WHERE tenant_id IS NULL;
ALTER TABLE public.tasks ALTER COLUMN tenant_id SET NOT NULL;

UPDATE public.time_entries SET tenant_id = '00000000-0000-0000-0000-000000000001'::uuid WHERE tenant_id IS NULL;
ALTER TABLE public.time_entries ALTER COLUMN tenant_id SET NOT NULL;

UPDATE public.notifications SET tenant_id = '00000000-0000-0000-0000-000000000001'::uuid WHERE tenant_id IS NULL;
ALTER TABLE public.notifications ALTER COLUMN tenant_id SET NOT NULL;

UPDATE public.email_logs SET tenant_id = '00000000-0000-0000-0000-000000000001'::uuid WHERE tenant_id IS NULL;
ALTER TABLE public.email_logs ALTER COLUMN tenant_id SET NOT NULL;

UPDATE public.audit_logs SET tenant_id = '00000000-0000-0000-0000-000000000001'::uuid WHERE tenant_id IS NULL;
ALTER TABLE public.audit_logs ALTER COLUMN tenant_id SET NOT NULL;

UPDATE public.payment_transactions SET tenant_id = '00000000-0000-0000-0000-000000000001'::uuid WHERE tenant_id IS NULL;
ALTER TABLE public.payment_transactions ALTER COLUMN tenant_id SET NOT NULL;

UPDATE public.delivery_sla SET tenant_id = '00000000-0000-0000-0000-000000000001'::uuid WHERE tenant_id IS NULL;
ALTER TABLE public.delivery_sla ALTER COLUMN tenant_id SET NOT NULL;

UPDATE public.sla_alerts SET tenant_id = '00000000-0000-0000-0000-000000000001'::uuid WHERE tenant_id IS NULL;
ALTER TABLE public.sla_alerts ALTER COLUMN tenant_id SET NOT NULL;

UPDATE public.delivery_assignment_rules SET tenant_id = '00000000-0000-0000-0000-000000000001'::uuid WHERE tenant_id IS NULL;
ALTER TABLE public.delivery_assignment_rules ALTER COLUMN tenant_id SET NOT NULL;

UPDATE public.delivery_assignment_logs SET tenant_id = '00000000-0000-0000-0000-000000000001'::uuid WHERE tenant_id IS NULL;
ALTER TABLE public.delivery_assignment_logs ALTER COLUMN tenant_id SET NOT NULL;

UPDATE public.badges SET tenant_id = '00000000-0000-0000-0000-000000000001'::uuid WHERE tenant_id IS NULL;
ALTER TABLE public.badges ALTER COLUMN tenant_id SET NOT NULL;

UPDATE public.services SET tenant_id = '00000000-0000-0000-0000-000000000001'::uuid WHERE tenant_id IS NULL;
ALTER TABLE public.services ALTER COLUMN tenant_id SET NOT NULL;

UPDATE public.industries SET tenant_id = '00000000-0000-0000-0000-000000000001'::uuid WHERE tenant_id IS NULL;
ALTER TABLE public.industries ALTER COLUMN tenant_id SET NOT NULL;

UPDATE public.branches SET tenant_id = '00000000-0000-0000-0000-000000000001'::uuid WHERE tenant_id IS NULL;
ALTER TABLE public.branches ALTER COLUMN tenant_id SET NOT NULL;

-- Re-enable all triggers
ALTER TABLE public.closures ENABLE TRIGGER USER;
ALTER TABLE public.leads ENABLE TRIGGER USER;
ALTER TABLE public.clients ENABLE TRIGGER USER;
ALTER TABLE public.quotations ENABLE TRIGGER USER;
ALTER TABLE public.profiles ENABLE TRIGGER USER;
ALTER TABLE public.documents ENABLE TRIGGER USER;
ALTER TABLE public.projects ENABLE TRIGGER USER;
ALTER TABLE public.tasks ENABLE TRIGGER USER;
ALTER TABLE public.time_entries ENABLE TRIGGER USER;
ALTER TABLE public.notifications ENABLE TRIGGER USER;
ALTER TABLE public.email_logs ENABLE TRIGGER USER;
ALTER TABLE public.audit_logs ENABLE TRIGGER USER;
ALTER TABLE public.payment_transactions ENABLE TRIGGER USER;
ALTER TABLE public.delivery_sla ENABLE TRIGGER USER;
ALTER TABLE public.sla_alerts ENABLE TRIGGER USER;
ALTER TABLE public.delivery_assignment_rules ENABLE TRIGGER USER;
ALTER TABLE public.delivery_assignment_logs ENABLE TRIGGER USER;
ALTER TABLE public.badges ENABLE TRIGGER USER;
ALTER TABLE public.services ENABLE TRIGGER USER;
ALTER TABLE public.industries ENABLE TRIGGER USER;
ALTER TABLE public.branches ENABLE TRIGGER USER;

-- PART 3: Unique constraint on organization_settings
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'uq_org_settings_tenant_key') THEN
    ALTER TABLE public.organization_settings ADD CONSTRAINT uq_org_settings_tenant_key UNIQUE (tenant_id, setting_key);
  END IF;
END $$;

-- PART 4: DROP OLD POLICIES AND CREATE STRICT TENANT-ISOLATED ONES

-- CLOSURES
DROP POLICY IF EXISTS "Sales exec can create closures" ON public.closures;
DROP POLICY IF EXISTS "Sales exec can update own and shared closures" ON public.closures;
DROP POLICY IF EXISTS "Sales exec sees own and shared closures, admin sees all" ON public.closures;
DROP POLICY IF EXISTS "closures_delete_policy" ON public.closures;
DROP POLICY IF EXISTS "closures_insert_policy" ON public.closures;
DROP POLICY IF EXISTS "closures_select_policy" ON public.closures;
DROP POLICY IF EXISTS "closures_update_policy" ON public.closures;

CREATE POLICY "Tenant closures SELECT" ON public.closures FOR SELECT TO authenticated
  USING (tenant_id = public.get_user_tenant_id(auth.uid()) AND (
    sales_executive_id = auth.uid() OR secondary_user_id = auth.uid() OR delivery_owner_id = auth.uid()
    OR public.has_role(auth.uid(), 'admin') OR public.has_role(auth.uid(), 'founder') OR public.has_role(auth.uid(), 'delivery')));
CREATE POLICY "Tenant closures INSERT" ON public.closures FOR INSERT TO authenticated
  WITH CHECK (tenant_id = public.get_user_tenant_id(auth.uid()));
CREATE POLICY "Tenant closures UPDATE" ON public.closures FOR UPDATE TO authenticated
  USING (tenant_id = public.get_user_tenant_id(auth.uid()) AND (
    (sales_executive_id = auth.uid() AND is_locked = false)
    OR (secondary_user_id = auth.uid() AND secondary_user_access = 'write' AND is_locked = false)
    OR public.has_role(auth.uid(), 'admin') OR public.has_role(auth.uid(), 'founder')));
CREATE POLICY "Tenant closures DELETE" ON public.closures FOR DELETE TO authenticated
  USING (tenant_id = public.get_user_tenant_id(auth.uid()) AND (public.has_role(auth.uid(), 'admin') OR public.has_role(auth.uid(), 'founder')));

-- COMPANIES
DROP POLICY IF EXISTS "All users can view companies" ON public.companies;
DROP POLICY IF EXISTS "Admin can manage companies" ON public.companies;
ALTER TABLE public.companies ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Tenant companies SELECT" ON public.companies FOR SELECT TO authenticated USING (tenant_id = public.get_user_tenant_id(auth.uid()));
CREATE POLICY "Tenant companies INSERT" ON public.companies FOR INSERT TO authenticated WITH CHECK (tenant_id = public.get_user_tenant_id(auth.uid()));
CREATE POLICY "Tenant companies UPDATE" ON public.companies FOR UPDATE TO authenticated USING (tenant_id = public.get_user_tenant_id(auth.uid()) AND public.has_role(auth.uid(), 'admin'));
CREATE POLICY "Tenant companies DELETE" ON public.companies FOR DELETE TO authenticated USING (tenant_id = public.get_user_tenant_id(auth.uid()) AND public.has_role(auth.uid(), 'admin'));

-- ORGANIZATION SETTINGS
DROP POLICY IF EXISTS "Admin can manage organization settings" ON public.organization_settings;
DROP POLICY IF EXISTS "Tenant isolated org settings" ON public.organization_settings;
CREATE POLICY "Tenant org settings SELECT" ON public.organization_settings FOR SELECT TO authenticated USING (tenant_id = public.get_user_tenant_id(auth.uid()));
CREATE POLICY "Tenant org settings UPDATE" ON public.organization_settings FOR UPDATE TO authenticated USING (tenant_id = public.get_user_tenant_id(auth.uid()) AND public.has_role(auth.uid(), 'admin'));
CREATE POLICY "Tenant org settings INSERT" ON public.organization_settings FOR INSERT TO authenticated WITH CHECK (tenant_id = public.get_user_tenant_id(auth.uid()) AND public.has_role(auth.uid(), 'admin'));
CREATE POLICY "Tenant org settings DELETE" ON public.organization_settings FOR DELETE TO authenticated USING (tenant_id = public.get_user_tenant_id(auth.uid()) AND public.has_role(auth.uid(), 'admin'));

-- DOCUMENTS
DROP POLICY IF EXISTS "Admins can manage all docs" ON public.documents;
DROP POLICY IF EXISTS "Users can upload docs" ON public.documents;
DROP POLICY IF EXISTS "Users can view accessible docs" ON public.documents;
CREATE POLICY "Tenant documents SELECT" ON public.documents FOR SELECT TO authenticated USING (tenant_id = public.get_user_tenant_id(auth.uid()) AND (uploaded_by = auth.uid() OR access_level <> 'internal' OR public.has_role(auth.uid(), 'admin')));
CREATE POLICY "Tenant documents INSERT" ON public.documents FOR INSERT TO authenticated WITH CHECK (tenant_id = public.get_user_tenant_id(auth.uid()));
CREATE POLICY "Tenant documents UPDATE" ON public.documents FOR UPDATE TO authenticated USING (tenant_id = public.get_user_tenant_id(auth.uid()) AND (uploaded_by = auth.uid() OR public.has_role(auth.uid(), 'admin')));
CREATE POLICY "Tenant documents DELETE" ON public.documents FOR DELETE TO authenticated USING (tenant_id = public.get_user_tenant_id(auth.uid()) AND (uploaded_by = auth.uid() OR public.has_role(auth.uid(), 'admin')));

-- NOTIFICATIONS
DROP POLICY IF EXISTS "Users can update own notifications" ON public.notifications;
DROP POLICY IF EXISTS "Users can view own notifications" ON public.notifications;
DROP POLICY IF EXISTS "Users receive own notifications" ON public.notifications;
CREATE POLICY "Tenant notifications SELECT" ON public.notifications FOR SELECT TO authenticated USING (tenant_id = public.get_user_tenant_id(auth.uid()) AND user_id = auth.uid());
CREATE POLICY "Tenant notifications INSERT" ON public.notifications FOR INSERT TO authenticated WITH CHECK (tenant_id = public.get_user_tenant_id(auth.uid()));
CREATE POLICY "Tenant notifications UPDATE" ON public.notifications FOR UPDATE TO authenticated USING (tenant_id = public.get_user_tenant_id(auth.uid()) AND user_id = auth.uid());

-- EMAIL LOGS
DROP POLICY IF EXISTS "Tenant isolated email logs" ON public.email_logs;
DROP POLICY IF EXISTS "Tenant users manage emails" ON public.email_logs;
DROP POLICY IF EXISTS "Users can view related emails" ON public.email_logs;
CREATE POLICY "Tenant email_logs SELECT" ON public.email_logs FOR SELECT TO authenticated USING (tenant_id = public.get_user_tenant_id(auth.uid()));
CREATE POLICY "Tenant email_logs INSERT" ON public.email_logs FOR INSERT TO authenticated WITH CHECK (tenant_id = public.get_user_tenant_id(auth.uid()));
CREATE POLICY "Tenant email_logs UPDATE" ON public.email_logs FOR UPDATE TO authenticated USING (tenant_id = public.get_user_tenant_id(auth.uid()));

-- PAYMENT TRANSACTIONS
DROP POLICY IF EXISTS "Tenant users manage payments" ON public.payment_transactions;
DROP POLICY IF EXISTS "Users can view related transactions" ON public.payment_transactions;
CREATE POLICY "Tenant payments SELECT" ON public.payment_transactions FOR SELECT TO authenticated USING (tenant_id = public.get_user_tenant_id(auth.uid()));
CREATE POLICY "Tenant payments INSERT" ON public.payment_transactions FOR INSERT TO authenticated WITH CHECK (tenant_id = public.get_user_tenant_id(auth.uid()));
CREATE POLICY "Tenant payments UPDATE" ON public.payment_transactions FOR UPDATE TO authenticated USING (tenant_id = public.get_user_tenant_id(auth.uid()));

-- WEEKLY REVIEWS
DROP POLICY IF EXISTS "Admin only weekly reviews" ON public.weekly_reviews;
ALTER TABLE public.weekly_reviews ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Tenant weekly_reviews SELECT" ON public.weekly_reviews FOR SELECT TO authenticated USING (tenant_id = public.get_user_tenant_id(auth.uid()));
CREATE POLICY "Tenant weekly_reviews INSERT" ON public.weekly_reviews FOR INSERT TO authenticated WITH CHECK (tenant_id = public.get_user_tenant_id(auth.uid()) AND public.has_role(auth.uid(), 'admin'));
CREATE POLICY "Tenant weekly_reviews UPDATE" ON public.weekly_reviews FOR UPDATE TO authenticated USING (tenant_id = public.get_user_tenant_id(auth.uid()) AND public.has_role(auth.uid(), 'admin'));
CREATE POLICY "Tenant weekly_reviews DELETE" ON public.weekly_reviews FOR DELETE TO authenticated USING (tenant_id = public.get_user_tenant_id(auth.uid()) AND public.has_role(auth.uid(), 'admin'));

-- DELIVERY SLA
DROP POLICY IF EXISTS "Tenant isolated delivery_sla SELECT" ON public.delivery_sla;
DROP POLICY IF EXISTS "Tenant isolated delivery_sla INSERT" ON public.delivery_sla;
DROP POLICY IF EXISTS "Tenant isolated delivery_sla UPDATE" ON public.delivery_sla;
DROP POLICY IF EXISTS "Tenant isolated delivery_sla DELETE" ON public.delivery_sla;
CREATE POLICY "Tenant delivery_sla SELECT" ON public.delivery_sla FOR SELECT TO authenticated USING (tenant_id = public.get_user_tenant_id(auth.uid()));
CREATE POLICY "Tenant delivery_sla INSERT" ON public.delivery_sla FOR INSERT TO authenticated WITH CHECK (tenant_id = public.get_user_tenant_id(auth.uid()));
CREATE POLICY "Tenant delivery_sla UPDATE" ON public.delivery_sla FOR UPDATE TO authenticated USING (tenant_id = public.get_user_tenant_id(auth.uid()));
CREATE POLICY "Tenant delivery_sla DELETE" ON public.delivery_sla FOR DELETE TO authenticated USING (tenant_id = public.get_user_tenant_id(auth.uid()) AND public.has_role(auth.uid(), 'admin'));

-- SLA ALERTS
DROP POLICY IF EXISTS "Tenant isolated sla_alerts SELECT" ON public.sla_alerts;
DROP POLICY IF EXISTS "Tenant isolated sla_alerts INSERT" ON public.sla_alerts;
DROP POLICY IF EXISTS "Tenant isolated sla_alerts UPDATE" ON public.sla_alerts;
CREATE POLICY "Tenant sla_alerts SELECT" ON public.sla_alerts FOR SELECT TO authenticated USING (tenant_id = public.get_user_tenant_id(auth.uid()));
CREATE POLICY "Tenant sla_alerts INSERT" ON public.sla_alerts FOR INSERT TO authenticated WITH CHECK (tenant_id = public.get_user_tenant_id(auth.uid()));
CREATE POLICY "Tenant sla_alerts UPDATE" ON public.sla_alerts FOR UPDATE TO authenticated USING (tenant_id = public.get_user_tenant_id(auth.uid()));

-- AUDIT LOGS
DROP POLICY IF EXISTS "Admin can view audit logs" ON public.audit_logs;
DROP POLICY IF EXISTS "Auth users insert audit logs" ON public.audit_logs;
DROP POLICY IF EXISTS "Tenant isolated audit logs" ON public.audit_logs;
CREATE POLICY "Tenant audit_logs SELECT" ON public.audit_logs FOR SELECT TO authenticated USING (tenant_id = public.get_user_tenant_id(auth.uid()) AND public.has_role(auth.uid(), 'admin'));
CREATE POLICY "Tenant audit_logs INSERT" ON public.audit_logs FOR INSERT TO authenticated WITH CHECK (tenant_id = public.get_user_tenant_id(auth.uid()));

-- INDUSTRIES
DROP POLICY IF EXISTS "Admin can manage industries" ON public.industries;
DROP POLICY IF EXISTS "Anyone can view active industries" ON public.industries;
CREATE POLICY "Tenant industries SELECT" ON public.industries FOR SELECT TO authenticated USING (tenant_id = public.get_user_tenant_id(auth.uid()));
CREATE POLICY "Tenant industries INSERT" ON public.industries FOR INSERT TO authenticated WITH CHECK (tenant_id = public.get_user_tenant_id(auth.uid()) AND public.has_role(auth.uid(), 'admin'));
CREATE POLICY "Tenant industries UPDATE" ON public.industries FOR UPDATE TO authenticated USING (tenant_id = public.get_user_tenant_id(auth.uid()) AND public.has_role(auth.uid(), 'admin'));
CREATE POLICY "Tenant industries DELETE" ON public.industries FOR DELETE TO authenticated USING (tenant_id = public.get_user_tenant_id(auth.uid()) AND public.has_role(auth.uid(), 'admin'));

-- PROPOSALS
ALTER TABLE public.proposals ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Tenant proposals SELECT" ON public.proposals FOR SELECT TO authenticated USING (tenant_id = public.get_user_tenant_id(auth.uid()));
CREATE POLICY "Tenant proposals INSERT" ON public.proposals FOR INSERT TO authenticated WITH CHECK (tenant_id = public.get_user_tenant_id(auth.uid()));
CREATE POLICY "Tenant proposals UPDATE" ON public.proposals FOR UPDATE TO authenticated USING (tenant_id = public.get_user_tenant_id(auth.uid()));
CREATE POLICY "Tenant proposals DELETE" ON public.proposals FOR DELETE TO authenticated USING (tenant_id = public.get_user_tenant_id(auth.uid()) AND public.has_role(auth.uid(), 'admin'));

-- PERFORMANCE TARGETS
ALTER TABLE public.performance_targets ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Tenant perf_targets SELECT" ON public.performance_targets FOR SELECT TO authenticated USING (tenant_id = public.get_user_tenant_id(auth.uid()));
CREATE POLICY "Tenant perf_targets INSERT" ON public.performance_targets FOR INSERT TO authenticated WITH CHECK (tenant_id = public.get_user_tenant_id(auth.uid()) AND public.has_role(auth.uid(), 'admin'));
CREATE POLICY "Tenant perf_targets UPDATE" ON public.performance_targets FOR UPDATE TO authenticated USING (tenant_id = public.get_user_tenant_id(auth.uid()) AND public.has_role(auth.uid(), 'admin'));

-- WEEKLY PERFORMANCE
ALTER TABLE public.weekly_performance ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Tenant weekly_perf SELECT" ON public.weekly_performance FOR SELECT TO authenticated USING (tenant_id = public.get_user_tenant_id(auth.uid()));
CREATE POLICY "Tenant weekly_perf INSERT" ON public.weekly_performance FOR INSERT TO authenticated WITH CHECK (tenant_id = public.get_user_tenant_id(auth.uid()));
CREATE POLICY "Tenant weekly_perf UPDATE" ON public.weekly_performance FOR UPDATE TO authenticated USING (tenant_id = public.get_user_tenant_id(auth.uid()));

-- WEEKLY ACTION ITEMS
ALTER TABLE public.weekly_action_items ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Tenant weekly_actions SELECT" ON public.weekly_action_items FOR SELECT TO authenticated USING (tenant_id = public.get_user_tenant_id(auth.uid()));
CREATE POLICY "Tenant weekly_actions INSERT" ON public.weekly_action_items FOR INSERT TO authenticated WITH CHECK (tenant_id = public.get_user_tenant_id(auth.uid()));
CREATE POLICY "Tenant weekly_actions UPDATE" ON public.weekly_action_items FOR UPDATE TO authenticated USING (tenant_id = public.get_user_tenant_id(auth.uid()));

-- TEAM INCENTIVE RECORDS
ALTER TABLE public.team_incentive_records ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Tenant team_incentives SELECT" ON public.team_incentive_records FOR SELECT TO authenticated USING (tenant_id = public.get_user_tenant_id(auth.uid()));
CREATE POLICY "Tenant team_incentives INSERT" ON public.team_incentive_records FOR INSERT TO authenticated WITH CHECK (tenant_id = public.get_user_tenant_id(auth.uid()));
CREATE POLICY "Tenant team_incentives UPDATE" ON public.team_incentive_records FOR UPDATE TO authenticated USING (tenant_id = public.get_user_tenant_id(auth.uid()));

-- DELIVERY ASSIGNMENT RULES
DROP POLICY IF EXISTS "Tenant isolated delivery_assignment_rules SELECT" ON public.delivery_assignment_rules;
DROP POLICY IF EXISTS "Tenant isolated delivery_assignment_rules INSERT" ON public.delivery_assignment_rules;
DROP POLICY IF EXISTS "Tenant isolated delivery_assignment_rules UPDATE" ON public.delivery_assignment_rules;
DROP POLICY IF EXISTS "Tenant isolated delivery_assignment_rules DELETE" ON public.delivery_assignment_rules;
CREATE POLICY "Tenant del_rules SELECT" ON public.delivery_assignment_rules FOR SELECT TO authenticated USING (tenant_id = public.get_user_tenant_id(auth.uid()));
CREATE POLICY "Tenant del_rules INSERT" ON public.delivery_assignment_rules FOR INSERT TO authenticated WITH CHECK (tenant_id = public.get_user_tenant_id(auth.uid()) AND public.has_role(auth.uid(), 'admin'));
CREATE POLICY "Tenant del_rules UPDATE" ON public.delivery_assignment_rules FOR UPDATE TO authenticated USING (tenant_id = public.get_user_tenant_id(auth.uid()) AND public.has_role(auth.uid(), 'admin'));
CREATE POLICY "Tenant del_rules DELETE" ON public.delivery_assignment_rules FOR DELETE TO authenticated USING (tenant_id = public.get_user_tenant_id(auth.uid()) AND public.has_role(auth.uid(), 'admin'));

-- DELIVERY ASSIGNMENT LOGS
DROP POLICY IF EXISTS "Tenant isolated delivery_assignment_logs SELECT" ON public.delivery_assignment_logs;
DROP POLICY IF EXISTS "Tenant isolated delivery_assignment_logs INSERT" ON public.delivery_assignment_logs;
CREATE POLICY "Tenant del_logs SELECT" ON public.delivery_assignment_logs FOR SELECT TO authenticated USING (tenant_id = public.get_user_tenant_id(auth.uid()));
CREATE POLICY "Tenant del_logs INSERT" ON public.delivery_assignment_logs FOR INSERT TO authenticated WITH CHECK (tenant_id = public.get_user_tenant_id(auth.uid()));

-- BADGES
DROP POLICY IF EXISTS "Tenant isolated badges SELECT" ON public.badges;
DROP POLICY IF EXISTS "Tenant isolated badges INSERT" ON public.badges;
DROP POLICY IF EXISTS "Tenant isolated badges UPDATE" ON public.badges;
DROP POLICY IF EXISTS "Tenant isolated badges DELETE" ON public.badges;
DROP POLICY IF EXISTS "Anyone can view active badges" ON public.badges;
DROP POLICY IF EXISTS "Admin can manage badges" ON public.badges;
CREATE POLICY "Tenant badges SELECT" ON public.badges FOR SELECT TO authenticated USING (tenant_id = public.get_user_tenant_id(auth.uid()));
CREATE POLICY "Tenant badges INSERT" ON public.badges FOR INSERT TO authenticated WITH CHECK (tenant_id = public.get_user_tenant_id(auth.uid()) AND public.has_role(auth.uid(), 'admin'));
CREATE POLICY "Tenant badges UPDATE" ON public.badges FOR UPDATE TO authenticated USING (tenant_id = public.get_user_tenant_id(auth.uid()) AND public.has_role(auth.uid(), 'admin'));
CREATE POLICY "Tenant badges DELETE" ON public.badges FOR DELETE TO authenticated USING (tenant_id = public.get_user_tenant_id(auth.uid()) AND public.has_role(auth.uid(), 'admin'));
