-- Add ITSM-specific roles to app_role enum
ALTER TYPE public.app_role ADD VALUE IF NOT EXISTS 'it_manager';
ALTER TYPE public.app_role ADD VALUE IF NOT EXISTS 'support_engineer';
ALTER TYPE public.app_role ADD VALUE IF NOT EXISTS 'field_engineer';