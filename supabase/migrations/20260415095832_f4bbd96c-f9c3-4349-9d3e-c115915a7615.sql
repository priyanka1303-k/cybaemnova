ALTER TABLE prospect_automation_settings
  ADD COLUMN IF NOT EXISTS default_cc text DEFAULT '',
  ADD COLUMN IF NOT EXISTS default_bcc text DEFAULT '';