ALTER TABLE public.prospect_automation_settings
  ADD COLUMN IF NOT EXISTS notes_ai_email_enabled boolean NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS notes_ai_prompt_override text;