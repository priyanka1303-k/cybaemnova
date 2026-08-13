const { createClient } = require('@supabase/supabase-js');

const supabaseUrl = 'https://pkwlgywowvyztnbsvjff.supabase.co';
const supabaseKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InBrd2xneXdvd3Z5enRuYnN2amZmIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTczODk1NDgxNSwiZXhwIjoyMDU0NTMwODE1fQ.X_XWn32Jt-5Yj0b0x4b7m3R9x0'; // service role key

async function run() {
  const client = createClient(supabaseUrl, supabaseKey);
  
  // Fetch profiles and roles
  const { data: profiles, error: pErr } = await client
    .from('profiles')
    .select('id, email, full_name, role')
    .order('created_at', { ascending: false });

  if (pErr) {
    console.error('Error fetching profiles:', pErr);
    return;
  }

  const { data: rolesData } = await client
    .from('user_secondary_roles')
    .select('user_id, custom_roles(role_key, role_label)');

  const roleMap = {};
  (rolesData || []).forEach(r => {
    if (!roleMap[r.user_id]) roleMap[r.user_id] = [];
    if (r.custom_roles?.role_key) roleMap[r.user_id].push(r.custom_roles.role_key);
  });

  console.log('--- USER ACCOUNTS LIST ---');
  profiles.forEach(p => {
    const secRoles = roleMap[p.id] || [];
    console.log(`Email: ${p.email} | Name: ${p.full_name || 'N/A'} | Primary Role: ${p.role} | Secondary Roles: ${secRoles.join(', ')}`);
  });
}

run();
