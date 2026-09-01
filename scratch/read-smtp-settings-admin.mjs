// Script to read SMTP settings from integration_settings using service_role
// Run: node scratch/read-smtp-settings-admin.mjs <service_role_key>

import { createClient } from '@supabase/supabase-js';

const SERVICE_ROLE_KEY = process.argv[2] || '';

if (!SERVICE_ROLE_KEY) {
  console.log('Usage: node scratch/read-smtp-settings-admin.mjs <supabase_service_role_key>');
  console.log('Get the service role key from: https://supabase.com/dashboard/project/pkwlgywowvyztnbsvjff/settings/api');
  process.exit(1);
}

const supabase = createClient(
  'https://pkwlgywowvyztnbsvjff.supabase.co',
  SERVICE_ROLE_KEY,
  { auth: { persistSession: false } }
);

async function run() {
  console.log('=== Reading integration_settings (service_role) ===');
  const { data: rows, error } = await supabase
    .from('integration_settings')
    .select('id, integration_name, smtp_host, smtp_port, smtp_encryption, smtp_username, smtp_password_encrypted, from_email, smtp_from_name, is_enabled, updated_at')
    .order('updated_at', { ascending: false });
  
  if (error) {
    console.error('Error:', error);
    return;
  }

  if (!rows || rows.length === 0) {
    console.log('\n❌ NO SMTP rows found in integration_settings table.');
    console.log('\nThis is why emails are failing. You need to save SMTP credentials via:');
    console.log('  ITSM → Settings → ITSM Support Sender → enter host/username/password → Save');
    return;
  }

  console.log(`\nFound ${rows.length} row(s):\n`);
  for (const r of rows) {
    console.log(`  ID: ${r.id}`);
    console.log(`  Name: ${r.integration_name}`);
    console.log(`  Host: ${r.smtp_host}`);
    console.log(`  Port: ${r.smtp_port}`);
    console.log(`  User: ${r.smtp_username}`);
    console.log(`  Password: ${r.smtp_password_encrypted ? '✅ SET (' + r.smtp_password_encrypted.length + ' chars)' : '❌ EMPTY'}`);
    console.log(`  From Email: ${r.from_email}`);
    console.log(`  Enabled: ${r.is_enabled}`);
    console.log('');
  }

  const workingRow = rows.find(r => r.smtp_host && r.smtp_username && r.smtp_password_encrypted);
  if (!workingRow) {
    console.log('❌ NO row has all three required fields: smtp_host + smtp_username + smtp_password_encrypted');
    console.log('This is the root cause. Add the SMTP password in the ITSM Sender Settings page.');
  } else {
    console.log(`✅ Found usable SMTP config: ${workingRow.smtp_username} @ ${workingRow.smtp_host}`);
  }
}

run().catch(console.error);
