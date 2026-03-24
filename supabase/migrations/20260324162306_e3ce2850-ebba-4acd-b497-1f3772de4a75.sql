
CREATE TABLE public.website_leads (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  email TEXT NOT NULL,
  company TEXT,
  phone TEXT,
  interest TEXT,
  message TEXT,
  source_page TEXT DEFAULT 'contact',
  utm_source TEXT,
  utm_medium TEXT,
  utm_campaign TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.website_leads ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Allow public insert on website_leads"
  ON public.website_leads FOR INSERT
  TO anon, authenticated
  WITH CHECK (true);

CREATE POLICY "Allow authenticated read on website_leads"
  ON public.website_leads FOR SELECT
  TO authenticated
  USING (true);
