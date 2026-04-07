
CREATE TABLE public.domain_email_identities (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID NOT NULL REFERENCES public.tenants(id) ON DELETE CASCADE,
  domain_name TEXT,
  display_name TEXT NOT NULL,
  email_address TEXT NOT NULL,
  identity_type TEXT NOT NULL DEFAULT 'personal' CHECK (identity_type IN ('personal', 'shared')),
  owner_user_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  reply_to_email TEXT,
  signature_override TEXT,
  is_active BOOLEAN NOT NULL DEFAULT true,
  is_default BOOLEAN NOT NULL DEFAULT false,
  created_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE public.domain_email_identity_access (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  identity_id UUID NOT NULL REFERENCES public.domain_email_identities(id) ON DELETE CASCADE,
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  team_name TEXT,
  granted_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE public.domain_email_identity_usage_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  identity_id UUID NOT NULL REFERENCES public.domain_email_identities(id) ON DELETE CASCADE,
  user_id UUID NOT NULL,
  action TEXT NOT NULL DEFAULT 'send',
  email_log_id UUID,
  recipient TEXT,
  tenant_id UUID REFERENCES public.tenants(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.domain_email_identities ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.domain_email_identity_access ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.domain_email_identity_usage_logs ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view own or shared identities" ON public.domain_email_identities
  FOR SELECT TO authenticated
  USING (owner_user_id = auth.uid() OR identity_type = 'shared' OR created_by = auth.uid());

CREATE POLICY "Authenticated users can create identities" ON public.domain_email_identities
  FOR INSERT TO authenticated WITH CHECK (true);

CREATE POLICY "Owners and creators can update identities" ON public.domain_email_identities
  FOR UPDATE TO authenticated USING (owner_user_id = auth.uid() OR created_by = auth.uid());

CREATE POLICY "Owners and creators can delete identities" ON public.domain_email_identities
  FOR DELETE TO authenticated USING (owner_user_id = auth.uid() OR created_by = auth.uid());

CREATE POLICY "Users can view access grants" ON public.domain_email_identity_access
  FOR SELECT TO authenticated USING (user_id = auth.uid() OR granted_by = auth.uid());

CREATE POLICY "Authenticated can manage access" ON public.domain_email_identity_access
  FOR INSERT TO authenticated WITH CHECK (true);

CREATE POLICY "Granters can delete access" ON public.domain_email_identity_access
  FOR DELETE TO authenticated USING (granted_by = auth.uid());

CREATE POLICY "Users can view own usage" ON public.domain_email_identity_usage_logs
  FOR SELECT TO authenticated USING (user_id = auth.uid());

CREATE POLICY "Authenticated can log usage" ON public.domain_email_identity_usage_logs
  FOR INSERT TO authenticated WITH CHECK (user_id = auth.uid());
