const { createClient } = require('@supabase/supabase-js');

const pkwUrl = "https://pkwlgywowvyztnbsvjff.supabase.co";
const pkwKey = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InBrd2xneXdvd3Z5enRuYnN2amZmIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NjcyNzg4MTIsImV4cCI6MjA4Mjg1NDgxMn0.qAkJanyOJ-DFqZ5oP9GdxbiFDLmEuJu0SeSjI5ymEs8";

async function check() {
  const client = createClient(pkwUrl, pkwKey);
  
  // Get all user roles for shivam, aniket, sujay
  const { data: profs } = await client.from('profiles').select('id, full_name, email, tenant_id');
  console.log('Total profiles:', profs?.length);

  const targets = (profs || []).filter(p => p.email && (p.email.includes('shivam') || p.email.includes('aniket') || p.email.includes('sujay')));
  console.log('Target profiles:', targets);

  for (const t of targets) {
    const { data: roles } = await client.from('user_roles').select('*').eq('user_id', t.id);
    console.log(`Roles for ${t.email} (${t.full_name}):`, roles);
  }
}

check();
