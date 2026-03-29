
-- Add tax columns to existing tenant_invoices if missing
ALTER TABLE public.tenant_invoices ADD COLUMN IF NOT EXISTS tax_name TEXT;
ALTER TABLE public.tenant_invoices ADD COLUMN IF NOT EXISTS tax_rate NUMERIC DEFAULT 0;
ALTER TABLE public.tenant_invoices ADD COLUMN IF NOT EXISTS country_code TEXT;
ALTER TABLE public.tenant_invoices ADD COLUMN IF NOT EXISTS plan_type TEXT;
ALTER TABLE public.tenant_invoices ADD COLUMN IF NOT EXISTS user_count INTEGER;
ALTER TABLE public.tenant_invoices ADD COLUMN IF NOT EXISTS selected_addons JSONB DEFAULT '[]';
