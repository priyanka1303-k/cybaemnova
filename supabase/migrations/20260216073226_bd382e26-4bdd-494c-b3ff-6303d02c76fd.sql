
-- Add lead_partner to app_role enum (this must be its own migration)
ALTER TYPE public.app_role ADD VALUE IF NOT EXISTS 'lead_partner';
