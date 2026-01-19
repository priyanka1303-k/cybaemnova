-- Add SMTP configuration columns to integration_settings
ALTER TABLE public.integration_settings 
ADD COLUMN IF NOT EXISTS smtp_host TEXT,
ADD COLUMN IF NOT EXISTS smtp_port INTEGER DEFAULT 587,
ADD COLUMN IF NOT EXISTS smtp_encryption TEXT DEFAULT 'tls',
ADD COLUMN IF NOT EXISTS smtp_username TEXT,
ADD COLUMN IF NOT EXISTS smtp_password_encrypted TEXT,
ADD COLUMN IF NOT EXISTS smtp_from_name TEXT,
ADD COLUMN IF NOT EXISTS email_priority TEXT DEFAULT 'smtp';

-- Insert SMTP integration row if not exists
INSERT INTO public.integration_settings (integration_name, provider_type, is_enabled)
SELECT 'smtp', 'email', false
WHERE NOT EXISTS (SELECT 1 FROM public.integration_settings WHERE integration_name = 'smtp');