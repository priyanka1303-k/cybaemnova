INSERT INTO public.organization_settings (setting_key, setting_value, setting_type, description, tenant_id)
VALUES 
  ('company_info', '{"name": "Company", "logo_url": null, "email": null, "phone": null, "address": null, "website": null, "gst": null}'::jsonb, 'json', 'Company identity and branding', 'a1b2c3d4-e5f6-7890-abcd-ef1234567890'),
  ('regional', '{"base_currency": "INR", "timezone": "Asia/Kolkata"}'::jsonb, 'json', 'Regional settings', 'a1b2c3d4-e5f6-7890-abcd-ef1234567890'),
  ('working_hours', '{"days": ["monday","tuesday","wednesday","thursday","friday"], "start_time": "09:00", "end_time": "18:00"}'::jsonb, 'json', 'Working hours configuration', 'a1b2c3d4-e5f6-7890-abcd-ef1234567890'),
  ('sla_defaults', '{"default_hours": 48, "warning_threshold_hours": 6}'::jsonb, 'json', 'SLA default configuration', 'a1b2c3d4-e5f6-7890-abcd-ef1234567890'),
  ('calling_config', '{"daily_target": 50, "same_day_edit_only": true}'::jsonb, 'json', 'Calling configuration', 'a1b2c3d4-e5f6-7890-abcd-ef1234567890')
ON CONFLICT DO NOTHING;