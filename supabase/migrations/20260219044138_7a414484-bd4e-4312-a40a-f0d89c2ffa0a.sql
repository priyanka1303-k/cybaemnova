-- Drop client_category from leads table (after nullifying it)
-- First check if column exists and drop it
ALTER TABLE public.leads DROP COLUMN IF EXISTS client_category;

-- Drop client_category from closures table
ALTER TABLE public.closures DROP COLUMN IF EXISTS client_category;

-- Ensure industries table has tenant_id (it already exists but verify)
-- Add tenant_id index if not exists
CREATE INDEX IF NOT EXISTS idx_industries_tenant_id ON public.industries(tenant_id);
CREATE INDEX IF NOT EXISTS idx_industries_is_active ON public.industries(is_active);

-- Ensure closures has industry_id if not already present
ALTER TABLE public.closures ADD COLUMN IF NOT EXISTS industry_id UUID REFERENCES public.industries(id);

-- Ensure leads has industry_id if not already present (it already has it)
CREATE INDEX IF NOT EXISTS idx_leads_industry_id ON public.leads(industry_id);
CREATE INDEX IF NOT EXISTS idx_closures_industry_id ON public.closures(industry_id);