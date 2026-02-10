
-- OAuth audit log table
CREATE TABLE IF NOT EXISTS public.oauth_login_audit (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  tenant_id UUID,
  provider TEXT NOT NULL,
  event_type TEXT NOT NULL DEFAULT 'login_success',
  email TEXT,
  ip_address TEXT,
  user_agent TEXT,
  error_message TEXT,
  metadata JSONB,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.oauth_login_audit ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Super admins can read all oauth audit logs"
  ON public.oauth_login_audit FOR SELECT
  TO authenticated
  USING (public.has_role(auth.uid(), 'super_admin'));

CREATE POLICY "Users can read own oauth audit logs"
  ON public.oauth_login_audit FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id);

CREATE POLICY "Authenticated users can insert own audit logs"
  ON public.oauth_login_audit FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = user_id);

-- Allow anon inserts for logging failed OAuth attempts
CREATE POLICY "Allow anon inserts for failed auth"
  ON public.oauth_login_audit FOR INSERT
  TO anon
  WITH CHECK (user_id IS NULL AND event_type = 'login_failure');

-- Social provider settings for Super Admin control
CREATE TABLE IF NOT EXISTS public.social_provider_settings (
  id TEXT PRIMARY KEY,
  provider TEXT NOT NULL UNIQUE,
  is_enabled BOOLEAN NOT NULL DEFAULT true,
  display_name TEXT,
  display_order INT DEFAULT 0,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_by UUID REFERENCES auth.users(id)
);

ALTER TABLE public.social_provider_settings ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone can read social provider settings"
  ON public.social_provider_settings FOR SELECT
  TO authenticated
  USING (true);

CREATE POLICY "Super admins can update social provider settings"
  ON public.social_provider_settings FOR UPDATE
  TO authenticated
  USING (public.has_role(auth.uid(), 'super_admin'));

CREATE POLICY "Super admins can insert social provider settings"
  ON public.social_provider_settings FOR INSERT
  TO authenticated
  WITH CHECK (public.has_role(auth.uid(), 'super_admin'));

-- Seed default provider settings
INSERT INTO public.social_provider_settings (id, provider, is_enabled, display_name, display_order)
VALUES
  ('google', 'google', true, 'Google', 1),
  ('apple', 'apple', true, 'Apple', 2)
ON CONFLICT (id) DO NOTHING;

-- Index for audit log queries
CREATE INDEX idx_oauth_audit_user_id ON public.oauth_login_audit(user_id);
CREATE INDEX idx_oauth_audit_created_at ON public.oauth_login_audit(created_at DESC);
CREATE INDEX idx_oauth_audit_provider ON public.oauth_login_audit(provider);
