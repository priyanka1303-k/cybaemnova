-- Add expected_amount and expected_currency columns to leads table
ALTER TABLE public.leads 
ADD COLUMN IF NOT EXISTS expected_amount integer,
ADD COLUMN IF NOT EXISTS expected_currency text DEFAULT 'INR';

-- Remove the default value of 15000 from closures.amount
-- First, we need to alter the column to remove the default
ALTER TABLE public.closures 
ALTER COLUMN amount DROP DEFAULT;

-- Add a comment to clarify the amount must be user-entered
COMMENT ON COLUMN public.leads.expected_amount IS 'Expected deal amount - must be entered by user';
COMMENT ON COLUMN public.leads.expected_currency IS 'Expected currency for the deal';
COMMENT ON COLUMN public.closures.amount IS 'Deal amount - must be entered by user, no default value';