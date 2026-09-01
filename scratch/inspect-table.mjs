import { createClient } from '@supabase/supabase-js';

const supabase = createClient(
  'https://pkwlgywowvyztnbsvjff.supabase.co',
  'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InBrd2xneXdvd3Z5enRuYnN2amZmIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NjcyNzg4MTIsImV4cCI6MjA4Mjg1NDgxMn0.qAkJanyOJ-DFqZ5oP9GdxbiFDLmEuJu0SeSjI5ymEs8'
);

async function run() {
  const { data, error } = await supabase.from('integration_settings').insert({
    integration_name: 'smtp',
    provider_type: 'email',
    is_enabled: true,
    smtp_host: 'smtp.office365.com',
    smtp_port: 587,
    smtp_encryption: 'tls',
    smtp_username: 'support@cybaemtech.com',
    smtp_from_name: 'IT Support',
    from_email: 'support@cybaemtech.com',
  }).select();
  console.log('Insert result:', data, 'Error:', error);
}

run().catch(console.error);
