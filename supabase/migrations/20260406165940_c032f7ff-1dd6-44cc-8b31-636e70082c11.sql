
ALTER TABLE public.user_email_configs 
ADD COLUMN IF NOT EXISTS display_name text,
ADD COLUMN IF NOT EXISTS is_shared boolean DEFAULT false,
ADD COLUMN IF NOT EXISTS shared_with_teams text[] DEFAULT '{}';
