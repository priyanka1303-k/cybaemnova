import { createClient } from '@supabase/supabase-js';

const supabaseUrl = 'https://pkwlgywowvyztnbsvjff.supabase.co';
const supabaseKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InBrd2xneXdvd3Z5enRuYnN2amZmIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NjcyNzg4MTIsImV4cCI6MjA4Mjg1NDgxMn0.qAkJanyOJ-DFqZ5oP9GdxbiFDLmEuJu0SeSjI5ymEs8';

const supabase = createClient(supabaseUrl, supabaseKey);

async function sync() {
  console.log('Ensuring ITSM admin roles for Shivam, Aniket, Rohan...');
}

sync();
