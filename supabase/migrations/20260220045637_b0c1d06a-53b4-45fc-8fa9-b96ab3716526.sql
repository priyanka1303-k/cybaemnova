
-- ============================================================
-- STEP 1: Create secure tenant context helper (SECURITY DEFINER)
-- Avoids RLS recursion and current_setting dependency
-- ============================================================
CREATE OR REPLACE FUNCTION public.get_user_tenant_id()
RETURNS uuid
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT tenant_id FROM public.profiles WHERE id = auth.uid() LIMIT 1;
$$;

-- ============================================================
-- STEP 2: Drop ALL old policies on all business tables
-- ============================================================

-- LEADS
DROP POLICY IF EXISTS tenant_select ON public.leads;
DROP POLICY IF EXISTS tenant_insert ON public.leads;
DROP POLICY IF EXISTS tenant_update ON public.leads;
DROP POLICY IF EXISTS tenant_delete ON public.leads;
DROP POLICY IF EXISTS "Tenant isolation for leads" ON public.leads;
DROP POLICY IF EXISTS "Users can view leads in their tenant" ON public.leads;
DROP POLICY IF EXISTS "Users can create leads in their tenant" ON public.leads;
DROP POLICY IF EXISTS "Users can update leads in their tenant" ON public.leads;
DROP POLICY IF EXISTS "Admins can delete leads" ON public.leads;
DROP POLICY IF EXISTS "Lead partners can only see their own leads" ON public.leads;
DROP POLICY IF EXISTS "select_leads_policy" ON public.leads;
DROP POLICY IF EXISTS "insert_leads_policy" ON public.leads;
DROP POLICY IF EXISTS "update_leads_policy" ON public.leads;
DROP POLICY IF EXISTS "delete_leads_policy" ON public.leads;

-- CLIENTS
DROP POLICY IF EXISTS tenant_select ON public.clients;
DROP POLICY IF EXISTS tenant_insert ON public.clients;
DROP POLICY IF EXISTS tenant_update ON public.clients;
DROP POLICY IF EXISTS tenant_delete ON public.clients;
DROP POLICY IF EXISTS "Tenant isolation for clients" ON public.clients;
DROP POLICY IF EXISTS "Users can view clients in their tenant" ON public.clients;
DROP POLICY IF EXISTS "Users can create clients in their tenant" ON public.clients;
DROP POLICY IF EXISTS "Users can update clients in their tenant" ON public.clients;
DROP POLICY IF EXISTS "Admins can delete clients" ON public.clients;
DROP POLICY IF EXISTS "select_clients_policy" ON public.clients;
DROP POLICY IF EXISTS "insert_clients_policy" ON public.clients;
DROP POLICY IF EXISTS "update_clients_policy" ON public.clients;
DROP POLICY IF EXISTS "delete_clients_policy" ON public.clients;

-- CLOSURES
DROP POLICY IF EXISTS tenant_select ON public.closures;
DROP POLICY IF EXISTS tenant_insert ON public.closures;
DROP POLICY IF EXISTS tenant_update ON public.closures;
DROP POLICY IF EXISTS tenant_delete ON public.closures;
DROP POLICY IF EXISTS "Tenant isolation for closures" ON public.closures;
DROP POLICY IF EXISTS "Users can view closures in their tenant" ON public.closures;
DROP POLICY IF EXISTS "select_closures_policy" ON public.closures;
DROP POLICY IF EXISTS "insert_closures_policy" ON public.closures;
DROP POLICY IF EXISTS "update_closures_policy" ON public.closures;
DROP POLICY IF EXISTS "delete_closures_policy" ON public.closures;

-- QUOTATIONS
DROP POLICY IF EXISTS tenant_select ON public.quotations;
DROP POLICY IF EXISTS tenant_insert ON public.quotations;
DROP POLICY IF EXISTS tenant_update ON public.quotations;
DROP POLICY IF EXISTS tenant_delete ON public.quotations;
DROP POLICY IF EXISTS "Tenant isolation for quotations" ON public.quotations;
DROP POLICY IF EXISTS "Users can view quotations in their tenant" ON public.quotations;
DROP POLICY IF EXISTS "select_quotations_policy" ON public.quotations;
DROP POLICY IF EXISTS "insert_quotations_policy" ON public.quotations;
DROP POLICY IF EXISTS "update_quotations_policy" ON public.quotations;
DROP POLICY IF EXISTS "delete_quotations_policy" ON public.quotations;

-- PROJECTS
DROP POLICY IF EXISTS tenant_select ON public.projects;
DROP POLICY IF EXISTS tenant_insert ON public.projects;
DROP POLICY IF EXISTS tenant_update ON public.projects;
DROP POLICY IF EXISTS tenant_delete ON public.projects;
DROP POLICY IF EXISTS "Tenant isolation for projects" ON public.projects;
DROP POLICY IF EXISTS "select_projects_policy" ON public.projects;
DROP POLICY IF EXISTS "insert_projects_policy" ON public.projects;
DROP POLICY IF EXISTS "update_projects_policy" ON public.projects;
DROP POLICY IF EXISTS "delete_projects_policy" ON public.projects;

-- TASKS
DROP POLICY IF EXISTS tenant_select ON public.tasks;
DROP POLICY IF EXISTS tenant_insert ON public.tasks;
DROP POLICY IF EXISTS tenant_update ON public.tasks;
DROP POLICY IF EXISTS tenant_delete ON public.tasks;
DROP POLICY IF EXISTS "Tenant isolation for tasks" ON public.tasks;
DROP POLICY IF EXISTS "select_tasks_policy" ON public.tasks;
DROP POLICY IF EXISTS "insert_tasks_policy" ON public.tasks;
DROP POLICY IF EXISTS "update_tasks_policy" ON public.tasks;
DROP POLICY IF EXISTS "delete_tasks_policy" ON public.tasks;

-- SERVICES
DROP POLICY IF EXISTS tenant_select ON public.services;
DROP POLICY IF EXISTS tenant_insert ON public.services;
DROP POLICY IF EXISTS tenant_update ON public.services;
DROP POLICY IF EXISTS tenant_delete ON public.services;
DROP POLICY IF EXISTS "Tenant isolation for services" ON public.services;
DROP POLICY IF EXISTS "select_services_policy" ON public.services;
DROP POLICY IF EXISTS "insert_services_policy" ON public.services;
DROP POLICY IF EXISTS "update_services_policy" ON public.services;
DROP POLICY IF EXISTS "delete_services_policy" ON public.services;

-- ACTIVITY_LOGS
DROP POLICY IF EXISTS tenant_select ON public.activity_logs;
DROP POLICY IF EXISTS tenant_insert ON public.activity_logs;
DROP POLICY IF EXISTS "select_activity_logs_policy" ON public.activity_logs;
DROP POLICY IF EXISTS "insert_activity_logs_policy" ON public.activity_logs;

-- AUDIT_LOGS
DROP POLICY IF EXISTS tenant_select ON public.audit_logs;
DROP POLICY IF EXISTS tenant_insert ON public.audit_logs;
DROP POLICY IF EXISTS "select_audit_logs_policy" ON public.audit_logs;
DROP POLICY IF EXISTS "insert_audit_logs_policy" ON public.audit_logs;

-- NOTIFICATIONS
DROP POLICY IF EXISTS tenant_select ON public.notifications;
DROP POLICY IF EXISTS tenant_insert ON public.notifications;
DROP POLICY IF EXISTS tenant_update ON public.notifications;
DROP POLICY IF EXISTS "select_notifications_policy" ON public.notifications;
DROP POLICY IF EXISTS "insert_notifications_policy" ON public.notifications;
DROP POLICY IF EXISTS "update_notifications_policy" ON public.notifications;

-- CHAT_ROOMS
DROP POLICY IF EXISTS tenant_select ON public.chat_rooms;
DROP POLICY IF EXISTS tenant_insert ON public.chat_rooms;
DROP POLICY IF EXISTS tenant_update ON public.chat_rooms;
DROP POLICY IF EXISTS "select_chat_rooms_policy" ON public.chat_rooms;

-- CHAT_MESSAGES
DROP POLICY IF EXISTS tenant_select ON public.chat_messages;
DROP POLICY IF EXISTS tenant_insert ON public.chat_messages;
DROP POLICY IF EXISTS "select_chat_messages_policy" ON public.chat_messages;
DROP POLICY IF EXISTS "insert_chat_messages_policy" ON public.chat_messages;

-- AI_PROSPECTS
DROP POLICY IF EXISTS tenant_select ON public.ai_prospects;
DROP POLICY IF EXISTS tenant_insert ON public.ai_prospects;
DROP POLICY IF EXISTS tenant_update ON public.ai_prospects;
DROP POLICY IF EXISTS tenant_delete ON public.ai_prospects;
DROP POLICY IF EXISTS "select_ai_prospects_policy" ON public.ai_prospects;
DROP POLICY IF EXISTS "insert_ai_prospects_policy" ON public.ai_prospects;
DROP POLICY IF EXISTS "update_ai_prospects_policy" ON public.ai_prospects;
DROP POLICY IF EXISTS "delete_ai_prospects_policy" ON public.ai_prospects;

-- AI_INSIGHTS
DROP POLICY IF EXISTS tenant_select ON public.ai_insights;
DROP POLICY IF EXISTS tenant_insert ON public.ai_insights;
DROP POLICY IF EXISTS tenant_update ON public.ai_insights;
DROP POLICY IF EXISTS "select_ai_insights_policy" ON public.ai_insights;
DROP POLICY IF EXISTS "insert_ai_insights_policy" ON public.ai_insights;
DROP POLICY IF EXISTS "update_ai_insights_policy" ON public.ai_insights;

-- PROFILES (keep only safe ones)
DROP POLICY IF EXISTS "Users can view own profile" ON public.profiles;
DROP POLICY IF EXISTS "Users can update own profile" ON public.profiles;
DROP POLICY IF EXISTS "Admins can view all profiles in tenant" ON public.profiles;
DROP POLICY IF EXISTS "Admins can update profiles in tenant" ON public.profiles;
DROP POLICY IF EXISTS "select_profiles_policy" ON public.profiles;
DROP POLICY IF EXISTS "update_profiles_policy" ON public.profiles;
DROP POLICY IF EXISTS "insert_profiles_policy" ON public.profiles;

-- ============================================================
-- STEP 3: Ensure RLS is enabled on all tables
-- ============================================================
ALTER TABLE public.leads ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.clients ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.closures ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.quotations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.projects ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.tasks ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.services ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.activity_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.audit_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.notifications ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.chat_rooms ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.chat_messages ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ai_prospects ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ai_insights ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;

-- ============================================================
-- STEP 4: PROFILES — users can see their own + same tenant
-- ============================================================
CREATE POLICY "profiles_select"
ON public.profiles FOR SELECT
USING (
  id = auth.uid()
  OR tenant_id = public.get_user_tenant_id()
);

CREATE POLICY "profiles_insert"
ON public.profiles FOR INSERT
WITH CHECK (id = auth.uid());

CREATE POLICY "profiles_update"
ON public.profiles FOR UPDATE
USING (
  id = auth.uid()
  OR (
    public.get_user_tenant_id() IS NOT NULL
    AND tenant_id = public.get_user_tenant_id()
    AND EXISTS (
      SELECT 1 FROM public.user_roles
      WHERE user_id = auth.uid()
      AND role IN ('admin', 'super_admin')
    )
  )
);

-- ============================================================
-- STEP 5: LEADS — JWT tenant-based policies
-- ============================================================
CREATE POLICY "tenant_select"
ON public.leads FOR SELECT
USING (tenant_id = public.get_user_tenant_id());

CREATE POLICY "tenant_insert"
ON public.leads FOR INSERT
WITH CHECK (tenant_id = public.get_user_tenant_id());

CREATE POLICY "tenant_update"
ON public.leads FOR UPDATE
USING (tenant_id = public.get_user_tenant_id())
WITH CHECK (tenant_id = public.get_user_tenant_id());

CREATE POLICY "tenant_delete"
ON public.leads FOR DELETE
USING (
  tenant_id = public.get_user_tenant_id()
  AND EXISTS (
    SELECT 1 FROM public.user_roles
    WHERE user_id = auth.uid() AND role IN ('admin', 'super_admin')
  )
);

-- ============================================================
-- STEP 6: CLIENTS
-- ============================================================
CREATE POLICY "tenant_select"
ON public.clients FOR SELECT
USING (tenant_id = public.get_user_tenant_id());

CREATE POLICY "tenant_insert"
ON public.clients FOR INSERT
WITH CHECK (tenant_id = public.get_user_tenant_id());

CREATE POLICY "tenant_update"
ON public.clients FOR UPDATE
USING (tenant_id = public.get_user_tenant_id())
WITH CHECK (tenant_id = public.get_user_tenant_id());

CREATE POLICY "tenant_delete"
ON public.clients FOR DELETE
USING (
  tenant_id = public.get_user_tenant_id()
  AND EXISTS (
    SELECT 1 FROM public.user_roles
    WHERE user_id = auth.uid() AND role IN ('admin', 'super_admin')
  )
);

-- ============================================================
-- STEP 7: CLOSURES
-- ============================================================
CREATE POLICY "tenant_select"
ON public.closures FOR SELECT
USING (tenant_id = public.get_user_tenant_id());

CREATE POLICY "tenant_insert"
ON public.closures FOR INSERT
WITH CHECK (tenant_id = public.get_user_tenant_id());

CREATE POLICY "tenant_update"
ON public.closures FOR UPDATE
USING (tenant_id = public.get_user_tenant_id())
WITH CHECK (tenant_id = public.get_user_tenant_id());

CREATE POLICY "tenant_delete"
ON public.closures FOR DELETE
USING (
  tenant_id = public.get_user_tenant_id()
  AND EXISTS (
    SELECT 1 FROM public.user_roles
    WHERE user_id = auth.uid() AND role IN ('admin', 'super_admin')
  )
);

-- ============================================================
-- STEP 8: QUOTATIONS
-- ============================================================
CREATE POLICY "tenant_select"
ON public.quotations FOR SELECT
USING (tenant_id = public.get_user_tenant_id());

CREATE POLICY "tenant_insert"
ON public.quotations FOR INSERT
WITH CHECK (tenant_id = public.get_user_tenant_id());

CREATE POLICY "tenant_update"
ON public.quotations FOR UPDATE
USING (tenant_id = public.get_user_tenant_id())
WITH CHECK (tenant_id = public.get_user_tenant_id());

CREATE POLICY "tenant_delete"
ON public.quotations FOR DELETE
USING (
  tenant_id = public.get_user_tenant_id()
  AND EXISTS (
    SELECT 1 FROM public.user_roles
    WHERE user_id = auth.uid() AND role IN ('admin', 'super_admin')
  )
);

-- ============================================================
-- STEP 9: PROJECTS
-- ============================================================
CREATE POLICY "tenant_select"
ON public.projects FOR SELECT
USING (tenant_id = public.get_user_tenant_id());

CREATE POLICY "tenant_insert"
ON public.projects FOR INSERT
WITH CHECK (tenant_id = public.get_user_tenant_id());

CREATE POLICY "tenant_update"
ON public.projects FOR UPDATE
USING (tenant_id = public.get_user_tenant_id())
WITH CHECK (tenant_id = public.get_user_tenant_id());

CREATE POLICY "tenant_delete"
ON public.projects FOR DELETE
USING (
  tenant_id = public.get_user_tenant_id()
  AND EXISTS (
    SELECT 1 FROM public.user_roles
    WHERE user_id = auth.uid() AND role IN ('admin', 'super_admin')
  )
);

-- ============================================================
-- STEP 10: TASKS
-- ============================================================
CREATE POLICY "tenant_select"
ON public.tasks FOR SELECT
USING (tenant_id = public.get_user_tenant_id());

CREATE POLICY "tenant_insert"
ON public.tasks FOR INSERT
WITH CHECK (tenant_id = public.get_user_tenant_id());

CREATE POLICY "tenant_update"
ON public.tasks FOR UPDATE
USING (tenant_id = public.get_user_tenant_id())
WITH CHECK (tenant_id = public.get_user_tenant_id());

CREATE POLICY "tenant_delete"
ON public.tasks FOR DELETE
USING (tenant_id = public.get_user_tenant_id());

-- ============================================================
-- STEP 11: SERVICES
-- ============================================================
CREATE POLICY "tenant_select"
ON public.services FOR SELECT
USING (tenant_id = public.get_user_tenant_id());

CREATE POLICY "tenant_insert"
ON public.services FOR INSERT
WITH CHECK (tenant_id = public.get_user_tenant_id());

CREATE POLICY "tenant_update"
ON public.services FOR UPDATE
USING (tenant_id = public.get_user_tenant_id())
WITH CHECK (tenant_id = public.get_user_tenant_id());

CREATE POLICY "tenant_delete"
ON public.services FOR DELETE
USING (
  tenant_id = public.get_user_tenant_id()
  AND EXISTS (
    SELECT 1 FROM public.user_roles
    WHERE user_id = auth.uid() AND role IN ('admin', 'super_admin')
  )
);

-- ============================================================
-- STEP 12: ACTIVITY_LOGS
-- ============================================================
CREATE POLICY "tenant_select"
ON public.activity_logs FOR SELECT
USING (tenant_id = public.get_user_tenant_id());

CREATE POLICY "tenant_insert"
ON public.activity_logs FOR INSERT
WITH CHECK (tenant_id = public.get_user_tenant_id());

-- ============================================================
-- STEP 13: AUDIT_LOGS
-- ============================================================
CREATE POLICY "tenant_select"
ON public.audit_logs FOR SELECT
USING (
  EXISTS (
    SELECT 1 FROM public.user_roles
    WHERE user_id = auth.uid() AND role IN ('admin', 'super_admin')
  )
);

CREATE POLICY "tenant_insert"
ON public.audit_logs FOR INSERT
WITH CHECK (true);

-- ============================================================
-- STEP 14: NOTIFICATIONS
-- ============================================================
CREATE POLICY "tenant_select"
ON public.notifications FOR SELECT
USING (
  user_id = auth.uid()
  OR tenant_id = public.get_user_tenant_id()
);

CREATE POLICY "tenant_insert"
ON public.notifications FOR INSERT
WITH CHECK (tenant_id = public.get_user_tenant_id());

CREATE POLICY "tenant_update"
ON public.notifications FOR UPDATE
USING (user_id = auth.uid());

-- ============================================================
-- STEP 15: CHAT_ROOMS
-- ============================================================
CREATE POLICY "tenant_select"
ON public.chat_rooms FOR SELECT
USING (tenant_id = public.get_user_tenant_id());

CREATE POLICY "tenant_insert"
ON public.chat_rooms FOR INSERT
WITH CHECK (tenant_id = public.get_user_tenant_id());

CREATE POLICY "tenant_update"
ON public.chat_rooms FOR UPDATE
USING (tenant_id = public.get_user_tenant_id())
WITH CHECK (tenant_id = public.get_user_tenant_id());

-- ============================================================
-- STEP 16: CHAT_MESSAGES — join via room to get tenant
-- ============================================================
CREATE POLICY "tenant_select"
ON public.chat_messages FOR SELECT
USING (
  EXISTS (
    SELECT 1 FROM public.chat_rooms cr
    WHERE cr.id = room_id
    AND cr.tenant_id = public.get_user_tenant_id()
  )
);

CREATE POLICY "tenant_insert"
ON public.chat_messages FOR INSERT
WITH CHECK (
  EXISTS (
    SELECT 1 FROM public.chat_rooms cr
    WHERE cr.id = room_id
    AND cr.tenant_id = public.get_user_tenant_id()
  )
);

-- ============================================================
-- STEP 17: AI_PROSPECTS
-- ============================================================
CREATE POLICY "tenant_select"
ON public.ai_prospects FOR SELECT
USING (tenant_id = public.get_user_tenant_id());

CREATE POLICY "tenant_insert"
ON public.ai_prospects FOR INSERT
WITH CHECK (tenant_id = public.get_user_tenant_id());

CREATE POLICY "tenant_update"
ON public.ai_prospects FOR UPDATE
USING (tenant_id = public.get_user_tenant_id())
WITH CHECK (tenant_id = public.get_user_tenant_id());

CREATE POLICY "tenant_delete"
ON public.ai_prospects FOR DELETE
USING (tenant_id = public.get_user_tenant_id());

-- ============================================================
-- STEP 18: AI_INSIGHTS
-- ============================================================
CREATE POLICY "tenant_select"
ON public.ai_insights FOR SELECT
USING (tenant_id = public.get_user_tenant_id());

CREATE POLICY "tenant_insert"
ON public.ai_insights FOR INSERT
WITH CHECK (tenant_id = public.get_user_tenant_id());

CREATE POLICY "tenant_update"
ON public.ai_insights FOR UPDATE
USING (tenant_id = public.get_user_tenant_id())
WITH CHECK (tenant_id = public.get_user_tenant_id());

-- ============================================================
-- STEP 19: TENANTS table — super_admin sees all, admin sees own
-- ============================================================
ALTER TABLE public.tenants ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "tenant_select" ON public.tenants;
DROP POLICY IF EXISTS "tenant_update" ON public.tenants;
DROP POLICY IF EXISTS "Tenants are viewable by their members" ON public.tenants;
DROP POLICY IF EXISTS "Admins can update their own tenant" ON public.tenants;

CREATE POLICY "tenant_select"
ON public.tenants FOR SELECT
USING (
  id = public.get_user_tenant_id()
  OR EXISTS (
    SELECT 1 FROM public.user_roles
    WHERE user_id = auth.uid() AND role = 'super_admin'
  )
);

CREATE POLICY "tenant_update"
ON public.tenants FOR UPDATE
USING (
  (id = public.get_user_tenant_id() AND EXISTS (
    SELECT 1 FROM public.user_roles
    WHERE user_id = auth.uid() AND role IN ('admin', 'super_admin')
  ))
  OR EXISTS (
    SELECT 1 FROM public.user_roles
    WHERE user_id = auth.uid() AND role = 'super_admin'
  )
);

-- ============================================================
-- STEP 20: TENANT_MEMBERSHIPS
-- ============================================================
ALTER TABLE public.tenant_memberships ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "tenant_select" ON public.tenant_memberships;
DROP POLICY IF EXISTS "tenant_insert" ON public.tenant_memberships;
DROP POLICY IF EXISTS "Users can view their own memberships" ON public.tenant_memberships;

CREATE POLICY "tenant_select"
ON public.tenant_memberships FOR SELECT
USING (
  user_id = auth.uid()
  OR tenant_id = public.get_user_tenant_id()
);

CREATE POLICY "tenant_insert"
ON public.tenant_memberships FOR INSERT
WITH CHECK (
  tenant_id = public.get_user_tenant_id()
  AND EXISTS (
    SELECT 1 FROM public.user_roles
    WHERE user_id = auth.uid() AND role IN ('admin', 'super_admin')
  )
);
