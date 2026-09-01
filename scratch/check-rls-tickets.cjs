const { createClient } = require('@supabase/supabase-js');

const pkwUrl = "https://pkwlgywowvyztnbsvjff.supabase.co";
const pkwKey = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InBrd2xneXdvd3Z5enRuYnN2amZmIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NjcyNzg4MTIsImV4cCI6MjA4Mjg1NDgxMn0.qAkJanyOJ-DFqZ5oP9GdxbiFDLmEuJu0SeSjI5ymEs8";

async function checkTickets() {
  const client = createClient(pkwUrl, pkwKey);
  
  // Get all support tickets total count with anon key
  const { data: tickets, count, error } = await client
    .from('support_tickets')
    .select('id, ticket_number, tenant_id, raised_by, assigned_to, contact_person_email', { count: 'exact' });

  console.log('Total support_tickets returned with anon key:', tickets?.length, 'Count:', count, 'Error:', error?.message);

  // Group by tenant_id
  const tenants = {};
  (tickets || []).forEach(t => {
    tenants[t.tenant_id] = (tenants[t.tenant_id] || 0) + 1;
  });
  console.log('Tickets per tenant_id:', tenants);

  // Get shivam profile & tenant
  const { data: shivam } = await client.from('profiles').select('id, full_name, email, tenant_id').eq('email', 'shivam.jagtap@cybaemtech.com').single();
  console.log('Shivam profile:', shivam);

  // Get sujay profile & tenant
  const { data: sujay } = await client.from('profiles').select('id, full_name, email, tenant_id').eq('email', 'sujay.palande@cybaemtech.com').single();
  console.log('Sujay profile:', sujay);

  // Get tenant memberships for shivam
  if (shivam) {
    const { data: shivamMem } = await client.from('tenant_memberships').select('*').eq('user_id', shivam.id);
    console.log('Shivam tenant_memberships:', shivamMem);
  }

  // Get tenant memberships for sujay
  if (sujay) {
    const { data: sujayMem } = await client.from('tenant_memberships').select('*').eq('user_id', sujay.id);
    console.log('Sujay tenant_memberships:', sujayMem);
  }
}

checkTickets();
