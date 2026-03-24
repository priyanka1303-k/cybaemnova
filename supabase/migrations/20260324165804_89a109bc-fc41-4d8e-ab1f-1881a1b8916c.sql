
CREATE TABLE public.dpdp_audit_logs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  tenant_id uuid,
  action_category text NOT NULL,
  action_type text NOT NULL,
  description text,
  metadata jsonb DEFAULT '{}',
  ip_address text,
  user_agent text,
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.dpdp_audit_logs ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can read own dpdp audit" ON public.dpdp_audit_logs
  FOR SELECT TO authenticated
  USING (user_id = auth.uid());

CREATE POLICY "Users can insert own dpdp audit" ON public.dpdp_audit_logs
  FOR INSERT TO authenticated
  WITH CHECK (user_id = auth.uid());

CREATE INDEX idx_dpdp_audit_user ON public.dpdp_audit_logs(user_id, created_at DESC);
CREATE INDEX idx_dpdp_audit_category ON public.dpdp_audit_logs(action_category, created_at DESC);

-- Cookie preferences table
CREATE TABLE public.user_cookie_preferences (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid REFERENCES auth.users(id) ON DELETE CASCADE,
  session_id text,
  analytics_enabled boolean NOT NULL DEFAULT false,
  marketing_enabled boolean NOT NULL DEFAULT false,
  functional_enabled boolean NOT NULL DEFAULT true,
  consent_given_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.user_cookie_preferences ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can manage own cookie prefs" ON public.user_cookie_preferences
  FOR ALL TO authenticated
  USING (user_id = auth.uid())
  WITH CHECK (user_id = auth.uid());

-- Allow anonymous inserts for pre-login cookie consent
CREATE POLICY "Anon can insert cookie prefs" ON public.user_cookie_preferences
  FOR INSERT TO anon
  WITH CHECK (user_id IS NULL);

-- Email preferences table
CREATE TABLE public.user_email_preferences (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL UNIQUE,
  product_updates boolean NOT NULL DEFAULT true,
  security_alerts boolean NOT NULL DEFAULT true,
  marketing_emails boolean NOT NULL DEFAULT false,
  weekly_digest boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.user_email_preferences ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can manage own email prefs" ON public.user_email_preferences
  FOR ALL TO authenticated
  USING (user_id = auth.uid())
  WITH CHECK (user_id = auth.uid());
