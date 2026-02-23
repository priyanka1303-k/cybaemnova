-- Fix: Add 'permanently_deleted' to the user_status check constraint
ALTER TABLE public.profiles DROP CONSTRAINT IF EXISTS profiles_user_status_check;
ALTER TABLE public.profiles ADD CONSTRAINT profiles_user_status_check CHECK (user_status = ANY (ARRAY['active'::text, 'disabled'::text, 'exit'::text, 'permanently_deleted'::text]));
