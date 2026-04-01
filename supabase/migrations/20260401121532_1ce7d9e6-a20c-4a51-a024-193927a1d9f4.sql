-- Add role-level notification control columns
ALTER TABLE crm_notification_settings 
  ADD COLUMN IF NOT EXISTS notify_roles text[] DEFAULT '{}',
  ADD COLUMN IF NOT EXISTS in_app_enabled boolean DEFAULT true,
  ADD COLUMN IF NOT EXISTS whatsapp_enabled boolean DEFAULT false,
  ADD COLUMN IF NOT EXISTS is_mandatory boolean DEFAULT false,
  ADD COLUMN IF NOT EXISTS module text DEFAULT 'system',
  ADD COLUMN IF NOT EXISTS description text;

-- Add unique constraint for tenant + event_type
ALTER TABLE crm_notification_settings DROP CONSTRAINT IF EXISTS crm_notification_settings_tenant_event_unique;
ALTER TABLE crm_notification_settings ADD CONSTRAINT crm_notification_settings_tenant_event_unique UNIQUE (tenant_id, event_type);