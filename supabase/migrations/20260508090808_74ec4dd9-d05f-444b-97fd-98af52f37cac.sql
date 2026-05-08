
ALTER TABLE public.pbx_settings
  ADD COLUMN IF NOT EXISTS ami_bridge_url TEXT,
  ADD COLUMN IF NOT EXISTS ami_bridge_secret TEXT;
