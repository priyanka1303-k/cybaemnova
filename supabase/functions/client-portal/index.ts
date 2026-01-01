import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const supabaseKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    const supabase = createClient(supabaseUrl, supabaseKey);

    const { identifier, action, data } = await req.json();

    if (action === 'get') {
      // Get closure with all related data
      const { data: closure, error } = await supabase
        .from('closures')
        .select('*, delivery_sla(*), client_details(*)')
        .or(`client_email.eq.${identifier},mobile.eq.${identifier}`)
        .maybeSingle();

      if (error) throw error;

      if (!closure) {
        return new Response(
          JSON.stringify({ error: 'Closure not found' }),
          { status: 404, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
      }

      return new Response(
        JSON.stringify({ closure }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    if (action === 'submit_details') {
      const { closure_id, ...detailsData } = data;

      // Check if details already exist
      const { data: existing } = await supabase
        .from('client_details')
        .select('id')
        .eq('closure_id', closure_id)
        .maybeSingle();

      if (existing) {
        // Update existing
        const { error } = await supabase
          .from('client_details')
          .update({ 
            ...detailsData, 
            submitted_at: new Date().toISOString() 
          })
          .eq('closure_id', closure_id);

        if (error) throw error;
      } else {
        // Insert new
        const { error } = await supabase
          .from('client_details')
          .insert({ 
            closure_id, 
            ...detailsData, 
            submitted_at: new Date().toISOString() 
          });

        if (error) throw error;
      }

      // Update delivery_sla to mark details received
      await supabase
        .from('delivery_sla')
        .update({ details_received: true })
        .eq('closure_id', closure_id);

      return new Response(
        JSON.stringify({ success: true }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    return new Response(
      JSON.stringify({ error: 'Invalid action' }),
      { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  } catch (error: unknown) {
    console.error('Error:', error);
    const message = error instanceof Error ? error.message : 'Unknown error';
    return new Response(
      JSON.stringify({ error: message }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});
