
-- Add new visit notification types to the template_type enum
ALTER TYPE public.template_type ADD VALUE IF NOT EXISTS 'visit_reminder_engineer';
ALTER TYPE public.template_type ADD VALUE IF NOT EXISTS 'visit_reminder_client';
ALTER TYPE public.template_type ADD VALUE IF NOT EXISTS 'visit_started';
ALTER TYPE public.template_type ADD VALUE IF NOT EXISTS 'visit_completed';
