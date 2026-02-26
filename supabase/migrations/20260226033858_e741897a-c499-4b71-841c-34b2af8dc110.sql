
-- Step 1: Add new enum values only
ALTER TYPE public.payment_status ADD VALUE IF NOT EXISTS 'partial';
ALTER TYPE public.payment_status ADD VALUE IF NOT EXISTS 'paid';
