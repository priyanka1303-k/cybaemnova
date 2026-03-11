
-- Step 1: Add new department roles to app_role enum
ALTER TYPE public.app_role ADD VALUE IF NOT EXISTS 'purchase_manager';
ALTER TYPE public.app_role ADD VALUE IF NOT EXISTS 'purchase_executive';
ALTER TYPE public.app_role ADD VALUE IF NOT EXISTS 'finance_manager';
ALTER TYPE public.app_role ADD VALUE IF NOT EXISTS 'accounts_executive';
ALTER TYPE public.app_role ADD VALUE IF NOT EXISTS 'operations_manager';
ALTER TYPE public.app_role ADD VALUE IF NOT EXISTS 'operations_executive';
ALTER TYPE public.app_role ADD VALUE IF NOT EXISTS 'marketing_manager';
