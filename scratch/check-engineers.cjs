const { createClient } = require('@supabase/supabase-js');

const supabaseUrl = "https://pkwlgywowvyztnbsvjff.supabase.co";
const supabaseKey = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InBrd2xneXdvd3Z5enRuYnN2amZmIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NjcyNzg4MTIsImV4cCI6MjA4Mjg1NDgxMn0.qAkJanyOJ-DFqZ5oP9GdxbiFDLmEuJu0SeSjI5ymEs8";

async function run() {
  const client = createClient(supabaseUrl, supabaseKey);

  // First check custom_roles columns
  console.log('--- custom_roles (all columns) ---');
  const { data: cr, error: crErr } = await client
    .from('custom_roles')
    .select('*')
    .limit(30);
  if (crErr) console.log('custom_roles error:', crErr.message);
  else {
    if (cr.length > 0) console.log('custom_roles columns:', Object.keys(cr[0]).join(', '));
    cr.forEach(r => console.log(JSON.stringify(r)));
  }

  // Check user_secondary_roles
  console.log('\n--- user_secondary_roles (all columns) ---');
  const { data: usr, error: usrErr } = await client
    .from('user_secondary_roles')
    .select('*, custom_roles(role_key)')
    .limit(50);
  if (usrErr) console.log('user_secondary_roles error:', usrErr.message);
  else {
    if (usr.length > 0) console.log('Columns:', Object.keys(usr[0]).join(', '));
    usr.forEach(r => console.log(JSON.stringify(r)));
  }
}

run();
