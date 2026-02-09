
-- Add missing enum values to tenant_status
ALTER TYPE public.tenant_status ADD VALUE IF NOT EXISTS 'past_due';
ALTER TYPE public.tenant_status ADD VALUE IF NOT EXISTS 'locked';
ALTER TYPE public.tenant_status ADD VALUE IF NOT EXISTS 'cancelled';

-- Create billing_interval enum
DO $$ BEGIN
  CREATE TYPE public.billing_interval AS ENUM ('monthly', 'yearly');
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

-- Add missing columns to tenants
ALTER TABLE public.tenants ADD COLUMN IF NOT EXISTS company_domain TEXT UNIQUE;
ALTER TABLE public.tenants ADD COLUMN IF NOT EXISTS country TEXT NOT NULL DEFAULT 'India';
ALTER TABLE public.tenants ADD COLUMN IF NOT EXISTS currency TEXT NOT NULL DEFAULT 'INR';
ALTER TABLE public.tenants ADD COLUMN IF NOT EXISTS trial_starts_at TIMESTAMPTZ DEFAULT now();
ALTER TABLE public.tenants ADD COLUMN IF NOT EXISTS is_read_only BOOLEAN NOT NULL DEFAULT false;
ALTER TABLE public.tenants ADD COLUMN IF NOT EXISTS max_users INTEGER NOT NULL DEFAULT 5;

-- Create tenant_memberships
CREATE TABLE IF NOT EXISTS public.tenant_memberships (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID NOT NULL REFERENCES public.tenants(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  is_owner BOOLEAN NOT NULL DEFAULT false,
  is_active BOOLEAN NOT NULL DEFAULT true,
  joined_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE(tenant_id, user_id)
);
ALTER TABLE public.tenant_memberships ENABLE ROW LEVEL SECURITY;

-- Create tenant_subscriptions
CREATE TABLE IF NOT EXISTS public.tenant_subscriptions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID NOT NULL REFERENCES public.tenants(id) ON DELETE CASCADE,
  plan_name TEXT NOT NULL DEFAULT 'standard',
  price_per_user NUMERIC NOT NULL DEFAULT 1999,
  currency TEXT NOT NULL DEFAULT 'INR',
  billing_interval billing_interval NOT NULL DEFAULT 'monthly',
  active_users INTEGER NOT NULL DEFAULT 1,
  stripe_subscription_id TEXT,
  razorpay_subscription_id TEXT,
  current_period_start TIMESTAMPTZ,
  current_period_end TIMESTAMPTZ,
  grace_period_days INTEGER NOT NULL DEFAULT 7,
  is_active BOOLEAN NOT NULL DEFAULT false,
  cancelled_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
ALTER TABLE public.tenant_subscriptions ENABLE ROW LEVEL SECURITY;

-- Create tenant_invoices
CREATE TABLE IF NOT EXISTS public.tenant_invoices (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID NOT NULL REFERENCES public.tenants(id) ON DELETE CASCADE,
  subscription_id UUID REFERENCES public.tenant_subscriptions(id),
  invoice_number TEXT NOT NULL,
  amount NUMERIC NOT NULL,
  currency TEXT NOT NULL DEFAULT 'INR',
  status TEXT NOT NULL DEFAULT 'pending',
  payment_provider TEXT,
  payment_id TEXT,
  invoice_date TIMESTAMPTZ NOT NULL DEFAULT now(),
  due_date TIMESTAMPTZ NOT NULL DEFAULT (now() + interval '15 days'),
  paid_at TIMESTAMPTZ,
  invoice_pdf_url TEXT,
  line_items JSONB DEFAULT '[]',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
ALTER TABLE public.tenant_invoices ENABLE ROW LEVEL SECURITY;

-- Security definer: is_tenant_owner
CREATE OR REPLACE FUNCTION public.is_tenant_owner(_user_id UUID, _tenant_id UUID)
RETURNS BOOLEAN
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.tenant_memberships
    WHERE user_id = _user_id AND tenant_id = _tenant_id AND is_owner = true AND is_active = true
  );
$$;

-- Security definer: is_tenant_member
CREATE OR REPLACE FUNCTION public.is_tenant_member(_user_id UUID, _tenant_id UUID)
RETURNS BOOLEAN
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.tenant_memberships
    WHERE user_id = _user_id AND tenant_id = _tenant_id AND is_active = true
  );
$$;

-- RLS: tenant_memberships
CREATE POLICY "Members can view tenant memberships"
ON public.tenant_memberships FOR SELECT TO authenticated
USING (tenant_id = public.get_user_tenant_id(auth.uid()));

CREATE POLICY "Owners can insert memberships"
ON public.tenant_memberships FOR INSERT TO authenticated
WITH CHECK (public.is_tenant_owner(auth.uid(), tenant_id));

CREATE POLICY "Owners can update memberships"
ON public.tenant_memberships FOR UPDATE TO authenticated
USING (public.is_tenant_owner(auth.uid(), tenant_id));

CREATE POLICY "Owners can delete memberships"
ON public.tenant_memberships FOR DELETE TO authenticated
USING (public.is_tenant_owner(auth.uid(), tenant_id));

-- RLS: tenant_subscriptions
CREATE POLICY "Members can view subscriptions"
ON public.tenant_subscriptions FOR SELECT TO authenticated
USING (tenant_id = public.get_user_tenant_id(auth.uid()));

CREATE POLICY "Owners can manage subscriptions"
ON public.tenant_subscriptions FOR INSERT TO authenticated
WITH CHECK (public.is_tenant_owner(auth.uid(), tenant_id));

CREATE POLICY "Owners can update subscriptions"
ON public.tenant_subscriptions FOR UPDATE TO authenticated
USING (public.is_tenant_owner(auth.uid(), tenant_id));

-- RLS: tenant_invoices
CREATE POLICY "Members can view invoices"
ON public.tenant_invoices FOR SELECT TO authenticated
USING (tenant_id = public.get_user_tenant_id(auth.uid()));

-- Edge function for SaaS registration (needs service_role, so handled in edge function)
-- Allow anon insert for registration flow
CREATE POLICY "Allow registration insert on tenants"
ON public.tenants FOR INSERT TO anon
WITH CHECK (true);

CREATE POLICY "Allow registration insert on memberships"  
ON public.tenant_memberships FOR INSERT TO anon
WITH CHECK (true);
