
CREATE TABLE public.user_consent_logs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  consent_version text NOT NULL DEFAULT '1.0',
  accepted boolean NOT NULL DEFAULT false,
  accepted_at timestamptz NOT NULL DEFAULT now(),
  ip_address text,
  user_agent text,
  consent_type text NOT NULL DEFAULT 'dpdp_terms',
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.user_consent_logs ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can read own consent" ON public.user_consent_logs
  FOR SELECT TO authenticated
  USING (user_id = auth.uid());

CREATE POLICY "Users can insert own consent" ON public.user_consent_logs
  FOR INSERT TO authenticated
  WITH CHECK (user_id = auth.uid());

CREATE INDEX idx_consent_user_version ON public.user_consent_logs(user_id, consent_version);
