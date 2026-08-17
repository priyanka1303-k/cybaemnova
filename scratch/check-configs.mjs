import { createClient } from '@supabase/supabase-js';

const supabase = createClient(
  'https://pkwlgywowvyztnbsvjff.supabase.co',
  'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InBrd2xneXdvd3Z5enRuYnN2amZmIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NjcyNzg4MTIsImV4cCI6MjA4Mjg1NDgxMn0.qAkJanyOJ-DFqZ5oP9GdxbiFDLmEuJu0SeSjI5ymEs8'
);

async function checkUserConfigs() {
  const { data: configs, error: err1 } = await supabase.from('user_email_configs').select('*');
  console.log('User Email Configs:', JSON.stringify(configs, null, 2));

  const { data: profiles, error: err2 } = await supabase.from('profiles').select('id, full_name, email');
  console.log('Profiles:', JSON.stringify(profiles, null, 2));
}

checkUserConfigs();
