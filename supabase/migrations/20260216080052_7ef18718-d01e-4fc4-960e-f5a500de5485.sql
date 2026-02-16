-- Allow tenant_id to be null during profile creation (set by edge function after)
ALTER TABLE public.profiles ALTER COLUMN tenant_id DROP NOT NULL;