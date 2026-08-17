const { createClient } = require('@supabase/supabase-js');

const defUrl = "https://defajnujwvtribjxlpvj.supabase.co";
const defKey = "sb_publishable_NNGy6d_AwJ966eqo1gOKJw_FrlS1NdS";

const pkwUrl = "https://pkwlgywowvyztnbsvjff.supabase.co";
const pkwKey = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InBrd2xneXdvd3Z5enRuYnN2amZmIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NjcyNzg4MTIsImV4cCI6MjA4Mjg1NDgxMn0.qAkJanyOJ-DFqZ5oP9GdxbiFDLmEuJu0SeSjI5ymEs8";

async function checkBoth() {
  const defClient = createClient(defUrl, defKey);
  const pkwClient = createClient(pkwUrl, pkwKey);

  console.log('--- DEF PROJECT (defajnujwvtribjxlpvj) ---');
  const { data: defRoles, error: defrErr } = await defClient.from('roles').select('*');
  console.log('def roles:', defrErr ? defrErr.message : defRoles);

  const { data: defRates, error: defmErr } = await defClient.from('market_rates').select('*');
  console.log('def market_rates:', defmErr ? defmErr.message : defRates?.length);

  console.log('\n--- PKW PROJECT (pkwlgywowvyztnbsvjff) ---');
  const { data: pkwRoles, error: pkwrErr } = await pkwClient.from('roles').select('*');
  console.log('pkw roles:', pkwrErr ? pkwrErr.message : pkwRoles);

  const { data: pkwUserRoles, error: pkwurErr } = await pkwClient.from('user_roles').select('*');
  console.log('pkw user_roles:', pkwurErr ? pkwurErr.message : pkwUserRoles?.length);
}

checkBoth();
