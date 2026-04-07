
ALTER TABLE public.sales_proposals ADD COLUMN IF NOT EXISTS proposal_type text NOT NULL DEFAULT 'fixed_price';
ALTER TABLE public.sales_proposals ADD COLUMN IF NOT EXISTS billing_type text;
ALTER TABLE public.sales_proposals ADD COLUMN IF NOT EXISTS payment_frequency text;
ALTER TABLE public.sales_proposals ADD COLUMN IF NOT EXISTS engagement_notes text;
ALTER TABLE public.sales_proposals ADD COLUMN IF NOT EXISTS assumptions text;
ALTER TABLE public.sales_proposals ADD COLUMN IF NOT EXISTS tm_resources jsonb;
