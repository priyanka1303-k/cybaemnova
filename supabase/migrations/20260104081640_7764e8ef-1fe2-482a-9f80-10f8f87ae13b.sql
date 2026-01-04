-- Create organization_settings table for centralized configuration
CREATE TABLE public.organization_settings (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  setting_key text NOT NULL UNIQUE,
  setting_value jsonb NOT NULL DEFAULT '{}'::jsonb,
  setting_type text NOT NULL DEFAULT 'general',
  description text,
  created_at timestamp with time zone NOT NULL DEFAULT now(),
  updated_at timestamp with time zone NOT NULL DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.organization_settings ENABLE ROW LEVEL SECURITY;

-- Admin can manage organization settings
CREATE POLICY "Admin can manage organization settings"
ON public.organization_settings
FOR ALL
USING (has_role(auth.uid(), 'admin'::app_role));

-- All authenticated users can view organization settings
CREATE POLICY "All authenticated can view organization settings"
ON public.organization_settings
FOR SELECT
USING (true);

-- Add updated_at trigger
CREATE TRIGGER update_organization_settings_updated_at
  BEFORE UPDATE ON public.organization_settings
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();

-- Insert default organization settings
INSERT INTO public.organization_settings (setting_key, setting_value, setting_type, description) VALUES
  ('company_info', '{"name": "Cybaem Tech", "logo_url": null}', 'organization', 'Company name and logo'),
  ('regional', '{"base_currency": "INR", "timezone": "Asia/Kolkata"}', 'organization', 'Regional settings'),
  ('working_hours', '{"days": ["monday", "tuesday", "wednesday", "thursday", "friday", "saturday"], "start_time": "09:00", "end_time": "18:00"}', 'organization', 'Working days and hours'),
  ('sla_defaults', '{"default_hours": 48, "warning_threshold_hours": 6}', 'delivery', 'Default SLA configuration'),
  ('calling_config', '{"daily_target": 50, "same_day_edit_only": true}', 'sales', 'Calling tracker configuration');