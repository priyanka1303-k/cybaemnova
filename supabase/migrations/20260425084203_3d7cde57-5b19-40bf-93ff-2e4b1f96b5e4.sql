ALTER TABLE public.hr_application_settings
ADD COLUMN IF NOT EXISTS hr_notification_email text DEFAULT 'hr@cybaemtech.com';

UPDATE public.hr_application_settings
SET hr_notification_email = 'hr@cybaemtech.com'
WHERE hr_notification_email IS NULL OR hr_notification_email = '';