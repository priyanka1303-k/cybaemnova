-- Migration: Purge personal email configurations from integration_settings and user_email_configs
-- Ensures all system, CRM, and ITSM emails strictly send as Cybaem Nova (nova@cybaemtech.com)

-- 1. Reset all integration_settings (smtp, smtp_itsm, etc.) to nova@cybaemtech.com / Cybaem Nova
UPDATE public.integration_settings
SET 
  smtp_host = 'smtp.office365.com',
  smtp_port = 587,
  smtp_encryption = 'tls',
  smtp_username = 'nova@cybaemtech.com',
  smtp_password_encrypted = 'Cybaem#9339',
  smtp_from_name = 'Cybaem Nova',
  from_email = 'nova@cybaemtech.com',
  is_enabled = true,
  updated_at = now()
WHERE integration_name IN ('smtp', 'smtp_itsm') OR integration_name ILIKE '%smtp%' OR from_email ILIKE '%priyanka%' OR smtp_username ILIKE '%priyanka%';

-- 2. Insert system default nova@cybaemtech.com for 'smtp' if row does not exist
INSERT INTO public.integration_settings (
  integration_name,
  provider_type,
  is_enabled,
  smtp_host,
  smtp_port,
  smtp_encryption,
  smtp_username,
  smtp_password_encrypted,
  smtp_from_name,
  from_email,
  created_at,
  updated_at
)
SELECT 
  'smtp', 'email', true, 'smtp.office365.com', 587, 'tls', 'nova@cybaemtech.com', 'Cybaem#9339', 'Cybaem Nova', 'nova@cybaemtech.com', now(), now()
WHERE NOT EXISTS (SELECT 1 FROM public.integration_settings WHERE integration_name = 'smtp');

-- 3. Insert system default nova@cybaemtech.com for 'smtp_itsm' if row does not exist
INSERT INTO public.integration_settings (
  integration_name,
  provider_type,
  is_enabled,
  smtp_host,
  smtp_port,
  smtp_encryption,
  smtp_username,
  smtp_password_encrypted,
  smtp_from_name,
  from_email,
  created_at,
  updated_at
)
SELECT 
  'smtp_itsm', 'email', true, 'smtp.office365.com', 587, 'tls', 'nova@cybaemtech.com', 'Cybaem#9339', 'Cybaem Nova', 'nova@cybaemtech.com', now(), now()
WHERE NOT EXISTS (SELECT 1 FROM public.integration_settings WHERE integration_name = 'smtp_itsm');

-- 4. Delete or update any user_email_configs with personal email configuration
DELETE FROM public.user_email_configs
WHERE email_address ILIKE '%priyanka%' OR smtp_username ILIKE '%priyanka%' OR from_name ILIKE '%priyanka%';

