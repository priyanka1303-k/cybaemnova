
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS last_active timestamptz DEFAULT now();

CREATE OR REPLACE FUNCTION public.update_last_active()
RETURNS void
LANGUAGE sql
SECURITY DEFINER
SET search_path = public
AS $$
  UPDATE public.profiles SET last_active = now() WHERE id = auth.uid();
$$;
