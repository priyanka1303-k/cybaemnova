const { createClient } = require('@supabase/supabase-js');

const pkwUrl = "https://pkwlgywowvyztnbsvjff.supabase.co";
const pkwKey = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InBrd2xneXdvd3Z5enRuYnN2amZmIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NjcyNzg4MTIsImV4cCI6MjA4Mjg1NDgxMn0.qAkJanyOJ-DFqZ5oP9GdxbiFDLmEuJu0SeSjI5ymEs8";

async function checkSujay() {
  const client = createClient(pkwUrl, pkwKey);
  
  // Find sujay's profile
  const { data: prof, error: pErr } = await client.from('profiles').select('id, full_name, email').eq('email', 'sujay.palande@cybaemtech.com').single();
  console.log('Sujay profile:', prof, pErr ? pErr.message : '');

  if (prof) {
    const { data: uRoles, error: rErr } = await client.from('user_roles').select('*').eq('user_id', prof.id);
    console.log('Sujay user_roles:', uRoles, rErr ? rErr.message : '');

    const { data: secRoles, error: sErr } = await client.from('user_secondary_roles').select('*, custom_roles(role_key)').eq('user_id', prof.id);
    console.log('Sujay secondary roles:', secRoles, sErr ? sErr.message : '');
  }
}

checkSujay();
