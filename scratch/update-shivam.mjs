import { createClient } from '@supabase/supabase-js';

const supabaseUrl = 'https://pkwlgywowvyztnbsvjff.supabase.co';
const supabaseKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InBrd2xneXdvd3Z5enRuYnN2amZmIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NjcyNzg4MTIsImV4cCI6MjA4Mjg1NDgxMn0.qAkJanyOJ-DFqZ5oP9GdxbiFDLmEuJu0SeSjI5ymEs8';

const client = createClient(supabaseUrl, supabaseKey);

async function main() {
  const { data: allProfiles, error: allErr } = await client
    .from('profiles')
    .select('id, email, full_name');
  
  if (allErr) console.error('Error:', allErr);
  else {
    console.log('Total profiles fetched:', allProfiles.length);
    const shivam = allProfiles.find(p => p.email && p.email.toLowerCase().includes('shivam'));
    console.log('Shivam:', shivam);
  }
}

main().catch(console.error);
