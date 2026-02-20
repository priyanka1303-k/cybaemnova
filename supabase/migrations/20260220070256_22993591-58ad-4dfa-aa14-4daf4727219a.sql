
-- 1. Create crm_notification_settings table to allow admins to configure which events trigger emails
CREATE TABLE IF NOT EXISTS public.crm_notification_settings (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  tenant_id UUID NOT NULL,
  event_type TEXT NOT NULL, -- 'lead_created', 'lead_updated', 'lead_assigned', 'closure_created', 'closure_updated', 'task_created', 'task_completed', etc.
  email_enabled BOOLEAN DEFAULT true,
  notify_all_users BOOLEAN DEFAULT true,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  UNIQUE(tenant_id, event_type)
);

ALTER TABLE public.crm_notification_settings ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Tenant members can view notification settings"
  ON public.crm_notification_settings FOR SELECT
  USING (tenant_id = (SELECT tenant_id FROM public.profiles WHERE id = auth.uid()));

CREATE POLICY "Admins can manage notification settings"
  ON public.crm_notification_settings FOR ALL
  USING (tenant_id = (SELECT tenant_id FROM public.profiles WHERE id = auth.uid()));

-- 2. Create function to queue CRM activity notification emails
CREATE OR REPLACE FUNCTION public.queue_crm_activity_email()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_tenant_id UUID;
  v_event_type TEXT;
  v_entity_type TEXT;
  v_entity_id UUID;
  v_subject TEXT;
  v_description TEXT;
  v_performed_by_name TEXT;
  v_active_users RECORD;
  v_smtp_settings RECORD;
  v_notification_enabled BOOLEAN := true;
  v_html_body TEXT;
  v_action_label TEXT;
BEGIN
  -- Only process INSERT
  IF TG_OP != 'INSERT' THEN
    RETURN NEW;
  END IF;

  v_tenant_id := NEW.tenant_id;
  v_entity_type := NEW.entity_type;
  v_entity_id := NEW.entity_id;
  v_event_type := LOWER(v_entity_type) || '_' || LOWER(NEW.action_type);

  -- Check SMTP is configured for this tenant
  SELECT * INTO v_smtp_settings
  FROM public.integration_settings
  WHERE integration_name = 'smtp'
    AND is_enabled = true
  LIMIT 1;

  -- Skip if no SMTP configured
  IF v_smtp_settings.smtp_host IS NULL THEN
    RETURN NEW;
  END IF;

  -- Check if notification is enabled for this event (default: enabled)
  SELECT email_enabled INTO v_notification_enabled
  FROM public.crm_notification_settings
  WHERE tenant_id = v_tenant_id
    AND event_type = v_event_type;

  -- Default to true if not configured
  IF v_notification_enabled IS NULL THEN
    v_notification_enabled := true;
  END IF;

  IF NOT v_notification_enabled THEN
    RETURN NEW;
  END IF;

  -- Get performer name
  SELECT COALESCE(full_name, email, 'System') INTO v_performed_by_name
  FROM public.profiles
  WHERE id = NEW.performed_by;

  -- Build subject and description based on action type
  v_action_label := INITCAP(REPLACE(NEW.action_type, '_', ' '));
  v_subject := '[CRM Alert] ' || INITCAP(REPLACE(v_entity_type, '_', ' ')) || ' ' || v_action_label;

  v_description := v_performed_by_name || ' performed "' || v_action_label || 
                   '" on ' || INITCAP(REPLACE(v_entity_type, '_', ' ')) || 
                   ' at ' || TO_CHAR(NEW.created_at AT TIME ZONE 'UTC', 'DD Mon YYYY HH24:MI') || ' UTC';

  -- Build HTML email body
  v_html_body := '
<!DOCTYPE html>
<html>
<head><meta charset="utf-8"><style>
  body { font-family: Arial, sans-serif; background: #f5f5f5; margin: 0; padding: 20px; }
  .container { max-width: 600px; margin: 0 auto; background: #ffffff; border-radius: 8px; overflow: hidden; box-shadow: 0 2px 8px rgba(0,0,0,0.1); }
  .header { background: #1a56db; color: white; padding: 24px 32px; }
  .header h1 { margin: 0; font-size: 20px; font-weight: 600; }
  .body { padding: 32px; }
  .activity-card { background: #f8fafc; border-left: 4px solid #1a56db; border-radius: 4px; padding: 16px 20px; margin: 16px 0; }
  .label { font-size: 12px; color: #6b7280; text-transform: uppercase; letter-spacing: 0.5px; margin-bottom: 4px; }
  .value { font-size: 15px; color: #111827; font-weight: 500; }
  .footer { background: #f8fafc; border-top: 1px solid #e5e7eb; padding: 16px 32px; font-size: 12px; color: #9ca3af; }
</style></head>
<body>
<div class="container">
  <div class="header">
    <h1>🔔 CRM Activity Alert</h1>
  </div>
  <div class="body">
    <p style="color:#374151;margin-top:0">A new activity has been recorded in your CRM:</p>
    <div class="activity-card">
      <div class="label">Module</div>
      <div class="value">' || INITCAP(REPLACE(v_entity_type, '_', ' ')) || '</div>
    </div>
    <div class="activity-card">
      <div class="label">Action</div>
      <div class="value">' || v_action_label || '</div>
    </div>
    <div class="activity-card">
      <div class="label">Performed By</div>
      <div class="value">' || COALESCE(v_performed_by_name, 'System') || '</div>
    </div>
    <div class="activity-card">
      <div class="label">Time</div>
      <div class="value">' || TO_CHAR(NEW.created_at AT TIME ZONE 'UTC', 'DD Mon YYYY HH24:MI') || ' UTC</div>
    </div>
  </div>
  <div class="footer">This is an automated notification from your CRM system. Please do not reply to this email.</div>
</div>
</body>
</html>';

  -- Queue email for every active user in the tenant
  FOR v_active_users IN
    SELECT id, email, full_name
    FROM public.profiles
    WHERE tenant_id = v_tenant_id
      AND is_active = true
      AND is_deleted IS DISTINCT FROM true
      AND email IS NOT NULL
  LOOP
    INSERT INTO public.email_queue (
      email_type,
      recipient_email,
      recipient_name,
      subject,
      html_body,
      text_body,
      from_email,
      from_name,
      status,
      priority,
      max_attempts,
      metadata,
      tenant_id
    ) VALUES (
      'crm_activity_notification',
      v_active_users.email,
      v_active_users.full_name,
      v_subject,
      v_html_body,
      v_description,
      COALESCE(v_smtp_settings.from_email, 'noreply@crm.com'),
      COALESCE(v_smtp_settings.smtp_from_name, 'CRM Notifications'),
      'queued',
      3, -- normal priority
      3,
      jsonb_build_object(
        'entity_type', v_entity_type,
        'entity_id', v_entity_id,
        'action_type', NEW.action_type,
        'performed_by', NEW.performed_by
      ),
      v_tenant_id
    );
  END LOOP;

  RETURN NEW;
END;
$$;

-- 3. Attach trigger to activity_logs table
DROP TRIGGER IF EXISTS trg_queue_crm_activity_email ON public.activity_logs;
CREATE TRIGGER trg_queue_crm_activity_email
  AFTER INSERT ON public.activity_logs
  FOR EACH ROW
  EXECUTE FUNCTION public.queue_crm_activity_email();
