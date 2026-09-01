-- Migration: Enable and seed default SMTP integration settings and RLS policy
-- Date: 2026-08-31

-- Ensure public read access policy exists for system SMTP configuration lookup
DROP POLICY IF EXISTS "System read integration_settings" ON public.integration_settings;
CREATE POLICY "System read integration_settings" ON public.integration_settings
  FOR SELECT USING (true);

-- Insert or update global SMTP integration settings row
INSERT INTO public.integration_settings (
  integration_name,
  provider_type,
  is_enabled,
  smtp_host,
  smtp_port,
  smtp_encryption,
  smtp_username,
  smtp_from_name,
  from_email,
  created_at,
  updated_at
) VALUES (
  'smtp',
  'email',
  true,
  'smtp.office365.com',
  587,
  'tls',
  'support@cybaemtech.com',
  'IT Support',
  'support@cybaemtech.com',
  now(),
  now()
)
ON CONFLICT DO NOTHING;

-- Also update existing smtp / smtp_itsm rows to enable them
UPDATE public.integration_settings
SET 
  is_enabled = true,
  smtp_host = COALESCE(NULLIF(smtp_host, ''), 'smtp.office365.com'),
  smtp_port = COALESCE(smtp_port, 587),
  smtp_encryption = COALESCE(NULLIF(smtp_encryption, ''), 'tls'),
  smtp_username = COALESCE(NULLIF(smtp_username, ''), 'support@cybaemtech.com'),
  smtp_from_name = COALESCE(NULLIF(smtp_from_name, ''), 'IT Support'),
  from_email = COALESCE(NULLIF(from_email, ''), 'support@cybaemtech.com'),
  updated_at = now()
WHERE integration_name IN ('smtp', 'smtp_itsm') OR integration_name ILIKE '%smtp%';
