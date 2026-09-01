import { createClient } from '@supabase/supabase-js';

const supabase = createClient(
  'https://pkwlgywowvyztnbsvjff.supabase.co',
  'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InBrd2xneXdvd3Z5enRuYnN2amZmIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NjcyNzg4MTIsImV4cCI6MjA4Mjg1NDgxMn0.qAkJanyOJ-DFqZ5oP9GdxbiFDLmEuJu0SeSjI5ymEs8'
);

async function check() {
  console.log('=== Checking integration_settings ===');
  const { data: smtpSettings, error: err1 } = await supabase
    .from('integration_settings')
    .select('*');
  console.log('integration_settings:', smtpSettings, err1);

  console.log('=== Checking tenant_integrations ===');
  const { data: tenantIntegrations, error: err2 } = await supabase
    .from('tenant_integrations')
    .select('*, integration:integrations_master(*)');
  console.log('tenant_integrations:', tenantIntegrations, err2);

  console.log('=== Checking user_email_configs ===');
  const { data: userEmailConfigs, error: err3 } = await supabase
    .from('user_email_configs')
    .select('id, user_id, config_type, smtp_host, smtp_port, email_address, is_default');
  console.log('user_email_configs:', userEmailConfigs, err3);
}

check().catch(console.error);
