
-- User-level email configuration table for per-user SMTP settings
CREATE TABLE public.user_email_configs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  config_type TEXT NOT NULL DEFAULT 'smtp' CHECK (config_type IN ('smtp', 'google_oauth', 'microsoft_oauth')),
  email_address TEXT NOT NULL,
  smtp_host TEXT,
  smtp_port INTEGER DEFAULT 587,
  smtp_encryption TEXT DEFAULT 'tls' CHECK (smtp_encryption IN ('ssl', 'tls', 'none')),
  smtp_username TEXT,
  smtp_password_encrypted TEXT,
  from_name TEXT,
  is_default BOOLEAN DEFAULT true,
  is_verified BOOLEAN DEFAULT false,
  last_verified_at TIMESTAMPTZ,
  oauth_provider TEXT,
  oauth_status TEXT DEFAULT 'disconnected',
  tenant_id TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- RLS
ALTER TABLE public.user_email_configs ENABLE ROW LEVEL SECURITY;

-- Users can only see/manage their own configs
CREATE POLICY "Users can view own email configs"
  ON public.user_email_configs FOR SELECT
  TO authenticated
  USING (user_id = auth.uid());

CREATE POLICY "Users can insert own email configs"
  ON public.user_email_configs FOR INSERT
  TO authenticated
  WITH CHECK (user_id = auth.uid());

CREATE POLICY "Users can update own email configs"
  ON public.user_email_configs FOR UPDATE
  TO authenticated
  USING (user_id = auth.uid());

CREATE POLICY "Users can delete own email configs"
  ON public.user_email_configs FOR DELETE
  TO authenticated
  USING (user_id = auth.uid());
