
-- Add line_items support to sales_proposals
ALTER TABLE public.sales_proposals 
  ADD COLUMN IF NOT EXISTS line_items JSONB DEFAULT '[]'::jsonb,
  ADD COLUMN IF NOT EXISTS subtotal NUMERIC DEFAULT 0,
  ADD COLUMN IF NOT EXISTS tax_mode TEXT DEFAULT 'exclusive',
  ADD COLUMN IF NOT EXISTS tax_rate NUMERIC DEFAULT 18,
  ADD COLUMN IF NOT EXISTS tax_amount NUMERIC DEFAULT 0,
  ADD COLUMN IF NOT EXISTS discount_amount NUMERIC DEFAULT 0,
  ADD COLUMN IF NOT EXISTS delivery_timeline TEXT,
  ADD COLUMN IF NOT EXISTS warranty_details TEXT,
  ADD COLUMN IF NOT EXISTS installation_scope TEXT;
