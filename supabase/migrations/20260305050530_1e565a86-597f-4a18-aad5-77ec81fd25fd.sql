
-- Add lead_generator to app_role enum
ALTER TYPE public.app_role ADD VALUE IF NOT EXISTS 'lead_generator';

-- Add description column to prospects table
ALTER TABLE public.prospects ADD COLUMN IF NOT EXISTS description TEXT;
