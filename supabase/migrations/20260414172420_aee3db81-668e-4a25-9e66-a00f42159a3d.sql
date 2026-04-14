
-- ============================================================
-- Digital Marketing Agent — Phase 1: Database Foundation
-- ============================================================

-- 1. Social Accounts
CREATE TABLE public.social_accounts (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  tenant_id UUID NOT NULL REFERENCES public.tenants(id) ON DELETE CASCADE,
  platform TEXT NOT NULL CHECK (platform IN ('facebook', 'instagram', 'linkedin', 'twitter', 'youtube', 'google_ads', 'meta_ads')),
  account_name TEXT NOT NULL,
  account_id TEXT,
  access_token TEXT,
  refresh_token TEXT,
  token_expires_at TIMESTAMPTZ,
  connection_status TEXT NOT NULL DEFAULT 'disconnected' CHECK (connection_status IN ('connected', 'disconnected', 'expired', 'error')),
  account_metadata JSONB DEFAULT '{}',
  connected_by UUID REFERENCES auth.users(id),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.social_accounts ENABLE ROW LEVEL SECURITY;

CREATE POLICY "social_accounts_tenant_select" ON public.social_accounts FOR SELECT TO authenticated
  USING (tenant_id IN (SELECT tenant_id FROM public.profiles WHERE id = auth.uid()));
CREATE POLICY "social_accounts_tenant_insert" ON public.social_accounts FOR INSERT TO authenticated
  WITH CHECK (tenant_id IN (SELECT tenant_id FROM public.profiles WHERE id = auth.uid()));
CREATE POLICY "social_accounts_tenant_update" ON public.social_accounts FOR UPDATE TO authenticated
  USING (tenant_id IN (SELECT tenant_id FROM public.profiles WHERE id = auth.uid()));
CREATE POLICY "social_accounts_tenant_delete" ON public.social_accounts FOR DELETE TO authenticated
  USING (tenant_id IN (SELECT tenant_id FROM public.profiles WHERE id = auth.uid()));

-- 2. Marketing Campaigns
CREATE TABLE public.dm_campaigns (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  tenant_id UUID NOT NULL REFERENCES public.tenants(id) ON DELETE CASCADE,
  campaign_name TEXT NOT NULL,
  description TEXT,
  platform TEXT CHECK (platform IN ('facebook', 'instagram', 'linkedin', 'twitter', 'youtube', 'google_ads', 'meta_ads', 'multi')),
  campaign_type TEXT NOT NULL DEFAULT 'organic' CHECK (campaign_type IN ('organic', 'paid', 'hybrid')),
  budget NUMERIC(12,2) DEFAULT 0,
  currency TEXT DEFAULT 'INR',
  start_date DATE,
  end_date DATE,
  target_audience JSONB DEFAULT '{}',
  status TEXT NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'active', 'paused', 'completed', 'archived')),
  goals JSONB DEFAULT '{}',
  tags TEXT[] DEFAULT '{}',
  created_by UUID REFERENCES auth.users(id),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.dm_campaigns ENABLE ROW LEVEL SECURITY;

CREATE POLICY "dm_campaigns_tenant_select" ON public.dm_campaigns FOR SELECT TO authenticated
  USING (tenant_id IN (SELECT tenant_id FROM public.profiles WHERE id = auth.uid()));
CREATE POLICY "dm_campaigns_tenant_insert" ON public.dm_campaigns FOR INSERT TO authenticated
  WITH CHECK (tenant_id IN (SELECT tenant_id FROM public.profiles WHERE id = auth.uid()));
CREATE POLICY "dm_campaigns_tenant_update" ON public.dm_campaigns FOR UPDATE TO authenticated
  USING (tenant_id IN (SELECT tenant_id FROM public.profiles WHERE id = auth.uid()));
CREATE POLICY "dm_campaigns_tenant_delete" ON public.dm_campaigns FOR DELETE TO authenticated
  USING (tenant_id IN (SELECT tenant_id FROM public.profiles WHERE id = auth.uid()));

-- 3. Social Posts
CREATE TABLE public.social_posts (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  tenant_id UUID NOT NULL REFERENCES public.tenants(id) ON DELETE CASCADE,
  campaign_id UUID REFERENCES public.dm_campaigns(id) ON DELETE SET NULL,
  social_account_id UUID REFERENCES public.social_accounts(id) ON DELETE SET NULL,
  title TEXT,
  content TEXT NOT NULL,
  platform TEXT NOT NULL CHECK (platform IN ('facebook', 'instagram', 'linkedin', 'twitter', 'youtube', 'google_ads', 'meta_ads')),
  media_urls TEXT[] DEFAULT '{}',
  media_type TEXT DEFAULT 'text' CHECK (media_type IN ('text', 'image', 'video', 'carousel', 'story', 'reel')),
  hashtags TEXT[] DEFAULT '{}',
  cta_text TEXT,
  cta_url TEXT,
  seo_keywords TEXT[] DEFAULT '{}',
  scheduled_at TIMESTAMPTZ,
  published_at TIMESTAMPTZ,
  status TEXT NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'scheduled', 'publishing', 'published', 'failed', 'archived')),
  error_message TEXT,
  external_post_id TEXT,
  engagement_data JSONB DEFAULT '{}',
  ai_generated BOOLEAN DEFAULT false,
  ai_metadata JSONB DEFAULT '{}',
  created_by UUID REFERENCES auth.users(id),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.social_posts ENABLE ROW LEVEL SECURITY;

CREATE POLICY "social_posts_tenant_select" ON public.social_posts FOR SELECT TO authenticated
  USING (tenant_id IN (SELECT tenant_id FROM public.profiles WHERE id = auth.uid()));
CREATE POLICY "social_posts_tenant_insert" ON public.social_posts FOR INSERT TO authenticated
  WITH CHECK (tenant_id IN (SELECT tenant_id FROM public.profiles WHERE id = auth.uid()));
CREATE POLICY "social_posts_tenant_update" ON public.social_posts FOR UPDATE TO authenticated
  USING (tenant_id IN (SELECT tenant_id FROM public.profiles WHERE id = auth.uid()));
CREATE POLICY "social_posts_tenant_delete" ON public.social_posts FOR DELETE TO authenticated
  USING (tenant_id IN (SELECT tenant_id FROM public.profiles WHERE id = auth.uid()));

-- 4. Lead Forms
CREATE TABLE public.dm_lead_forms (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  tenant_id UUID NOT NULL REFERENCES public.tenants(id) ON DELETE CASCADE,
  campaign_id UUID REFERENCES public.dm_campaigns(id) ON DELETE SET NULL,
  form_name TEXT NOT NULL,
  form_type TEXT NOT NULL DEFAULT 'landing' CHECK (form_type IN ('landing', 'embedded', 'social_ad')),
  description TEXT,
  fields_config JSONB NOT NULL DEFAULT '[
    {"name": "name", "label": "Full Name", "type": "text", "required": true},
    {"name": "email", "label": "Email", "type": "email", "required": true},
    {"name": "phone", "label": "Phone", "type": "tel", "required": true},
    {"name": "service_interest", "label": "Service Interest", "type": "select", "required": false, "options": ["Digital Marketing", "Software Development", "IT Support", "Cloud Services", "Cybersecurity", "Other"]}
  ]',
  thank_you_message TEXT DEFAULT 'Thank you for your interest! We will get back to you shortly.',
  redirect_url TEXT,
  is_active BOOLEAN DEFAULT true,
  submission_count INTEGER DEFAULT 0,
  styling JSONB DEFAULT '{}',
  created_by UUID REFERENCES auth.users(id),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.dm_lead_forms ENABLE ROW LEVEL SECURITY;

CREATE POLICY "dm_lead_forms_tenant_select" ON public.dm_lead_forms FOR SELECT TO authenticated
  USING (tenant_id IN (SELECT tenant_id FROM public.profiles WHERE id = auth.uid()));
CREATE POLICY "dm_lead_forms_tenant_insert" ON public.dm_lead_forms FOR INSERT TO authenticated
  WITH CHECK (tenant_id IN (SELECT tenant_id FROM public.profiles WHERE id = auth.uid()));
CREATE POLICY "dm_lead_forms_tenant_update" ON public.dm_lead_forms FOR UPDATE TO authenticated
  USING (tenant_id IN (SELECT tenant_id FROM public.profiles WHERE id = auth.uid()));
CREATE POLICY "dm_lead_forms_tenant_delete" ON public.dm_lead_forms FOR DELETE TO authenticated
  USING (tenant_id IN (SELECT tenant_id FROM public.profiles WHERE id = auth.uid()));

-- Public read for active forms (for embedding)
CREATE POLICY "dm_lead_forms_public_read" ON public.dm_lead_forms FOR SELECT TO anon
  USING (is_active = true);

-- 5. Lead Form Submissions
CREATE TABLE public.dm_lead_form_submissions (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  tenant_id UUID NOT NULL REFERENCES public.tenants(id) ON DELETE CASCADE,
  form_id UUID NOT NULL REFERENCES public.dm_lead_forms(id) ON DELETE CASCADE,
  campaign_id UUID REFERENCES public.dm_campaigns(id) ON DELETE SET NULL,
  form_data JSONB NOT NULL DEFAULT '{}',
  source_platform TEXT,
  source_url TEXT,
  ip_address TEXT,
  user_agent TEXT,
  converted_to_prospect BOOLEAN DEFAULT false,
  prospect_id UUID,
  conversion_error TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.dm_lead_form_submissions ENABLE ROW LEVEL SECURITY;

CREATE POLICY "dm_submissions_tenant_select" ON public.dm_lead_form_submissions FOR SELECT TO authenticated
  USING (tenant_id IN (SELECT tenant_id FROM public.profiles WHERE id = auth.uid()));

-- Allow anonymous inserts for public form submissions
CREATE POLICY "dm_submissions_public_insert" ON public.dm_lead_form_submissions FOR INSERT TO anon
  WITH CHECK (true);
CREATE POLICY "dm_submissions_auth_insert" ON public.dm_lead_form_submissions FOR INSERT TO authenticated
  WITH CHECK (true);

-- 6. Campaign Leads (linking campaigns to prospects)
CREATE TABLE public.dm_campaign_leads (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  tenant_id UUID NOT NULL REFERENCES public.tenants(id) ON DELETE CASCADE,
  campaign_id UUID NOT NULL REFERENCES public.dm_campaigns(id) ON DELETE CASCADE,
  prospect_id UUID,
  lead_id UUID,
  source_platform TEXT,
  source_type TEXT DEFAULT 'form' CHECK (source_type IN ('form', 'social_ad', 'organic', 'referral', 'manual')),
  conversion_status TEXT DEFAULT 'captured' CHECK (conversion_status IN ('captured', 'prospect_created', 'lead_created', 'deal_created', 'lost')),
  attribution_data JSONB DEFAULT '{}',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.dm_campaign_leads ENABLE ROW LEVEL SECURITY;

CREATE POLICY "dm_campaign_leads_tenant_select" ON public.dm_campaign_leads FOR SELECT TO authenticated
  USING (tenant_id IN (SELECT tenant_id FROM public.profiles WHERE id = auth.uid()));
CREATE POLICY "dm_campaign_leads_tenant_insert" ON public.dm_campaign_leads FOR INSERT TO authenticated
  WITH CHECK (tenant_id IN (SELECT tenant_id FROM public.profiles WHERE id = auth.uid()));
CREATE POLICY "dm_campaign_leads_tenant_update" ON public.dm_campaign_leads FOR UPDATE TO authenticated
  USING (tenant_id IN (SELECT tenant_id FROM public.profiles WHERE id = auth.uid()));

-- Indexes for performance
CREATE INDEX idx_social_posts_tenant_status ON public.social_posts(tenant_id, status);
CREATE INDEX idx_social_posts_scheduled ON public.social_posts(scheduled_at) WHERE status = 'scheduled';
CREATE INDEX idx_social_posts_campaign ON public.social_posts(campaign_id);
CREATE INDEX idx_dm_campaigns_tenant ON public.dm_campaigns(tenant_id, status);
CREATE INDEX idx_dm_lead_forms_tenant ON public.dm_lead_forms(tenant_id, is_active);
CREATE INDEX idx_dm_submissions_form ON public.dm_lead_form_submissions(form_id);
CREATE INDEX idx_dm_campaign_leads_campaign ON public.dm_campaign_leads(campaign_id);

-- Triggers for updated_at
CREATE TRIGGER update_social_accounts_updated_at BEFORE UPDATE ON public.social_accounts
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
CREATE TRIGGER update_dm_campaigns_updated_at BEFORE UPDATE ON public.dm_campaigns
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
CREATE TRIGGER update_social_posts_updated_at BEFORE UPDATE ON public.social_posts
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
CREATE TRIGGER update_dm_lead_forms_updated_at BEFORE UPDATE ON public.dm_lead_forms
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
CREATE TRIGGER update_dm_campaign_leads_updated_at BEFORE UPDATE ON public.dm_campaign_leads
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
