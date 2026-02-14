
-- Super Admin Audit Log for tracking all platform-level actions
CREATE TABLE IF NOT EXISTS public.super_admin_audit_log (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  admin_user_id uuid NOT NULL,
  action_type text NOT NULL, -- e.g. 'admin_create', 'admin_edit', 'password_reset', 'email_change', 'subscription_change', 'user_limit_change', 'plan_change', 'impersonate_start', 'impersonate_end'
  target_tenant_id uuid REFERENCES public.tenants(id),
  target_user_id uuid,
  entity_type text NOT NULL, -- 'tenant_admin', 'subscription', 'tenant', 'user_limit'
  old_values jsonb,
  new_values jsonb,
  metadata jsonb, -- extra context like IP, duration for impersonation
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.super_admin_audit_log ENABLE ROW LEVEL SECURITY;

-- Only super_admin can read audit logs
CREATE POLICY "super_admin_audit_log_select" ON public.super_admin_audit_log
  FOR SELECT TO authenticated
  USING (public.has_role(auth.uid(), 'super_admin'));

CREATE POLICY "super_admin_audit_log_insert" ON public.super_admin_audit_log
  FOR INSERT TO authenticated
  WITH CHECK (public.has_role(auth.uid(), 'super_admin'));

-- Add addon_keys to tenant_subscriptions if not exists
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'tenant_subscriptions' AND column_name = 'addon_keys') THEN
    ALTER TABLE public.tenant_subscriptions ADD COLUMN addon_keys text[] DEFAULT '{}';
  END IF;
END $$;

-- Add discount_percent to tenant_subscriptions if not exists
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'tenant_subscriptions' AND column_name = 'discount_percent') THEN
    ALTER TABLE public.tenant_subscriptions ADD COLUMN discount_percent numeric DEFAULT 0;
  END IF;
END $$;

-- Index for audit log queries
CREATE INDEX IF NOT EXISTS idx_sa_audit_log_tenant ON public.super_admin_audit_log(target_tenant_id);
CREATE INDEX IF NOT EXISTS idx_sa_audit_log_created ON public.super_admin_audit_log(created_at DESC);
