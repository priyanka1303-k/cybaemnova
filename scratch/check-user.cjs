const { createClient } = require('@supabase/supabase-js');

const supabaseUrl = 'https://pkwlgywowvyztnbsvjff.supabase.co';
const supabaseKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InBrd2xneXdvd3Z5enRuYnN2amZmIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NjcyNzg4MTIsImV4cCI6MjA4Mjg1NDgxMn0.qAkJanyOJ-DFqZ5oP9GdxbiFDLmEuJu0SeSjI5ymEs8';

async function run() {
  const client = createClient(supabaseUrl, supabaseKey);
  
  const { data: profiles, error } = await client
    .from('profiles')
    .select('id, email, full_name, role');

  if (error) console.error('Error:', error);
  else console.log('Profiles count:', profiles ? profiles.length : 0);
  
  const { data: shivam } = await client
    .from('profiles')
    .select('*')
    .ilike('email', '%shivam%');
    
  console.log('Shivam search:', shivam);
}

run();
