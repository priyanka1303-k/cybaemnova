
-- Add delivery_manager to app_role enum
ALTER TYPE public.app_role ADD VALUE IF NOT EXISTS 'delivery_manager';
