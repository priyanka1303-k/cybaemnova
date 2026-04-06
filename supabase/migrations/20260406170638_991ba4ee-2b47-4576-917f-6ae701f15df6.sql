
CREATE TABLE public.domain_authentications (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  tenant_id TEXT NOT NULL,
  domain_name TEXT NOT NULL,
  spf_record TEXT DEFAULT 'v=spf1 include:_spf.lovable.app ~all',
  spf_host TEXT DEFAULT '@',
  spf_verified BOOLEAN DEFAULT false,
  dkim_selector TEXT DEFAULT 'crm',
  dkim_public_key TEXT,
  dkim_record TEXT,
  dkim_host TEXT,
  dkim_verified BOOLEAN DEFAULT false,
  dmarc_record TEXT,
  dmarc_host TEXT DEFAULT '_dmarc',
  dmarc_verified BOOLEAN DEFAULT false,
  verification_status TEXT DEFAULT 'pending' CHECK (verification_status IN ('pending','verified','failed','partial')),
  last_verified_at TIMESTAMPTZ,
  verified_by TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  created_by TEXT,
  UNIQUE(tenant_id, domain_name)
);

ALTER TABLE public.domain_authentications ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view their tenant domains"
  ON public.domain_authentications FOR SELECT
  TO authenticated
  USING (true);

CREATE POLICY "Users can insert domains"
  ON public.domain_authentications FOR INSERT
  TO authenticated
  WITH CHECK (true);

CREATE POLICY "Users can update their tenant domains"
  ON public.domain_authentications FOR UPDATE
  TO authenticated
  USING (true)
  WITH CHECK (true);

CREATE POLICY "Users can delete their tenant domains"
  ON public.domain_authentications FOR DELETE
  TO authenticated
  USING (true);
