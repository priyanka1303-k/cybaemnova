
-- 1. Active Sessions tracking table
CREATE TABLE IF NOT EXISTS public.active_sessions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID REFERENCES public.tenants(id) ON DELETE CASCADE,
  user_id UUID NOT NULL,
  session_token TEXT NOT NULL,
  device_info JSONB DEFAULT '{}',
  ip_address TEXT,
  user_agent TEXT,
  location TEXT,
  started_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  last_active_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  expires_at TIMESTAMPTZ,
  is_active BOOLEAN NOT NULL DEFAULT true,
  terminated_by UUID,
  terminated_at TIMESTAMPTZ,
  termination_reason TEXT
);

CREATE INDEX idx_active_sessions_user ON public.active_sessions(user_id, is_active);
CREATE INDEX idx_active_sessions_tenant ON public.active_sessions(tenant_id);

ALTER TABLE public.active_sessions ENABLE ROW LEVEL SECURITY;

CREATE POLICY "active_sessions_tenant_isolation" ON public.active_sessions
  FOR SELECT TO authenticated
  USING (tenant_id = get_user_tenant_id(auth.uid()));

CREATE POLICY "active_sessions_user_manage" ON public.active_sessions
  FOR UPDATE TO authenticated
  USING (tenant_id = get_user_tenant_id(auth.uid()));

CREATE POLICY "active_sessions_insert" ON public.active_sessions
  FOR INSERT TO authenticated
  WITH CHECK (tenant_id = get_user_tenant_id(auth.uid()));

-- 2. IP Control table
CREATE TABLE IF NOT EXISTS public.ip_access_rules (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID REFERENCES public.tenants(id) ON DELETE CASCADE NOT NULL,
  ip_address TEXT NOT NULL,
  rule_type TEXT NOT NULL DEFAULT 'block',
  description TEXT,
  created_by UUID,
  is_active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  expires_at TIMESTAMPTZ
);

CREATE INDEX idx_ip_rules_tenant ON public.ip_access_rules(tenant_id, is_active);

ALTER TABLE public.ip_access_rules ENABLE ROW LEVEL SECURITY;

CREATE POLICY "ip_rules_tenant_isolation" ON public.ip_access_rules
  FOR ALL TO authenticated
  USING (tenant_id = get_user_tenant_id(auth.uid()));

-- 3. Data masking configuration table
CREATE TABLE IF NOT EXISTS public.data_masking_rules (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID REFERENCES public.tenants(id) ON DELETE CASCADE NOT NULL,
  entity_type TEXT NOT NULL,
  field_key TEXT NOT NULL,
  masking_type TEXT NOT NULL DEFAULT 'partial',
  roles_exempt TEXT[] DEFAULT ARRAY['admin', 'tenant_admin', 'founder'],
  is_active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE(tenant_id, entity_type, field_key)
);

ALTER TABLE public.data_masking_rules ENABLE ROW LEVEL SECURITY;

CREATE POLICY "masking_rules_tenant_isolation" ON public.data_masking_rules
  FOR ALL TO authenticated
  USING (tenant_id = get_user_tenant_id(auth.uid()));

-- 4. Compliance report exports log
CREATE TABLE IF NOT EXISTS public.compliance_report_exports (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID REFERENCES public.tenants(id) ON DELETE CASCADE NOT NULL,
  report_type TEXT NOT NULL,
  format TEXT NOT NULL DEFAULT 'csv',
  filters JSONB DEFAULT '{}',
  record_count INTEGER DEFAULT 0,
  exported_by UUID NOT NULL,
  file_path TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.compliance_report_exports ENABLE ROW LEVEL SECURITY;

CREATE POLICY "compliance_exports_tenant_isolation" ON public.compliance_report_exports
  FOR ALL TO authenticated
  USING (tenant_id = get_user_tenant_id(auth.uid()));
