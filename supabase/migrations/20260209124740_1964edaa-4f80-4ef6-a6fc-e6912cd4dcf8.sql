
-- System error logs for observability
CREATE TABLE public.system_error_logs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id uuid REFERENCES public.tenants(id),
  module text NOT NULL,
  severity text NOT NULL DEFAULT 'error',
  error_message text NOT NULL,
  error_details jsonb,
  resolved boolean DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.system_error_logs ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Super admin can view all error logs"
ON public.system_error_logs FOR SELECT TO authenticated
USING (public.has_role(auth.uid(), 'super_admin'));

CREATE POLICY "Tenant admins can view own error logs"
ON public.system_error_logs FOR SELECT TO authenticated
USING (tenant_id IN (
  SELECT tm.tenant_id FROM public.tenant_memberships tm
  WHERE tm.user_id = auth.uid() AND tm.is_active = true
));

CREATE POLICY "System can insert error logs"
ON public.system_error_logs FOR INSERT TO authenticated
WITH CHECK (true);

CREATE INDEX idx_error_logs_tenant ON public.system_error_logs(tenant_id, created_at DESC);
CREATE INDEX idx_error_logs_severity ON public.system_error_logs(severity, created_at DESC);

-- AI credit usage tracking
CREATE TABLE public.ai_credit_usage (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id uuid NOT NULL REFERENCES public.tenants(id),
  user_id uuid NOT NULL REFERENCES auth.users(id),
  action_type text NOT NULL,
  credits_used integer NOT NULL DEFAULT 1,
  metadata jsonb,
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.ai_credit_usage ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view own AI credit usage"
ON public.ai_credit_usage FOR SELECT TO authenticated
USING (user_id = auth.uid());

CREATE POLICY "Admins can view tenant AI usage"
ON public.ai_credit_usage FOR SELECT TO authenticated
USING (tenant_id IN (
  SELECT tm.tenant_id FROM public.tenant_memberships tm
  WHERE tm.user_id = auth.uid() AND tm.is_active = true
));

CREATE POLICY "Super admin can view all AI usage"
ON public.ai_credit_usage FOR SELECT TO authenticated
USING (public.has_role(auth.uid(), 'super_admin'));

CREATE POLICY "System can insert AI credit usage"
ON public.ai_credit_usage FOR INSERT TO authenticated
WITH CHECK (user_id = auth.uid());

CREATE INDEX idx_ai_credits_tenant_month ON public.ai_credit_usage(tenant_id, created_at DESC);
CREATE INDEX idx_ai_credits_user ON public.ai_credit_usage(user_id, created_at DESC);

-- Tenant deletion requests
CREATE TABLE public.tenant_deletion_requests (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id uuid NOT NULL REFERENCES public.tenants(id),
  requested_by uuid NOT NULL REFERENCES auth.users(id),
  reason text,
  status text NOT NULL DEFAULT 'pending',
  grace_period_days integer NOT NULL DEFAULT 30,
  scheduled_purge_at timestamptz,
  cancelled_at timestamptz,
  purged_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.tenant_deletion_requests ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Tenant owners can manage deletion requests"
ON public.tenant_deletion_requests FOR ALL TO authenticated
USING (tenant_id IN (
  SELECT tm.tenant_id FROM public.tenant_memberships tm
  WHERE tm.user_id = auth.uid() AND tm.is_owner = true AND tm.is_active = true
))
WITH CHECK (tenant_id IN (
  SELECT tm.tenant_id FROM public.tenant_memberships tm
  WHERE tm.user_id = auth.uid() AND tm.is_owner = true AND tm.is_active = true
));

CREATE POLICY "Super admin can view all deletion requests"
ON public.tenant_deletion_requests FOR SELECT TO authenticated
USING (public.has_role(auth.uid(), 'super_admin'));
