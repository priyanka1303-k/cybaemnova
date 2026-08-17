const { createClient } = require('@supabase/supabase-js');

const pkwUrl = "https://pkwlgywowvyztnbsvjff.supabase.co";
const pkwKey = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InBrd2xneXdvd3Z5enRuYnN2amZmIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NjcyNzg4MTIsImV4cCI6MjA4Mjg1NDgxMn0.qAkJanyOJ-DFqZ5oP9GdxbiFDLmEuJu0SeSjI5ymEs8";

async function check() {
  const client = createClient(pkwUrl, pkwKey);
  console.log('Testing connection to pkwlgywowvyztnbsvjff...');
  
  // Try querying profiles
  const { data: prof, error: pErr } = await client.from('profiles').select('count', { head: true });
  console.log('pkwlgy profiles check:', pErr ? pErr.message : 'OK');

  // Try querying quotes or smartquote tables
  const { data: qData, error: qErr } = await client.from('quotes').select('count', { head: true });
  console.log('pkwlgy quotes check:', qErr ? qErr.message : 'OK');
}

check();
