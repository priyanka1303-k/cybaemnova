ALTER TABLE public.user_theme_preferences 
  ADD COLUMN IF NOT EXISTS sidebar_style text NOT NULL DEFAULT 'solid',
  ADD COLUMN IF NOT EXISTS density_mode text NOT NULL DEFAULT 'comfortable',
  ADD COLUMN IF NOT EXISTS border_radius text NOT NULL DEFAULT 'medium',
  ADD COLUMN IF NOT EXISTS ui_scale text NOT NULL DEFAULT '100';