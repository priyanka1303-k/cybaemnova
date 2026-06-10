import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

async function validateSession(supabase: any, sessionToken: string, identifier: string) {
  if (!sessionToken || !identifier) return null;
  const { data: session } = await supabase
    .from('client_sessions')
    .select('*')
    .eq('session_token', sessionToken)
    .eq('identifier', identifier)
    .eq('is_revoked', false)
    .gt('expires_at', new Date().toISOString())
    .maybeSingle();
  if (!session) return null;
  await supabase
    .from('client_sessions')
    .update({ last_accessed_at: new Date().toISOString() })
    .eq('id', session.id);
  return session;
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const supabaseKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    const supabase = createClient(supabaseUrl, supabaseKey);

    const { identifier, action, sessionToken, data } = await req.json();

    const session = await validateSession(supabase, sessionToken, identifier);
    if (!session) {
      return new Response(
        JSON.stringify({ error: 'Invalid or expired session', code: 'SESSION_INVALID' }),
        { status: 401, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    if (action === 'get') {
      const { data: closure, error } = await supabase
        .from('closures')
        .select('*, delivery_sla(*), client_details(*)')
        .eq('id', session.closure_id)
        .maybeSingle();
      if (error) throw error;
      if (!closure) {
        return new Response(JSON.stringify({ error: 'Closure not found' }), {
          status: 404, headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        });
      }

      // If logo_url is a storage path, sign it
      if (closure.client_details?.logo_url && !closure.client_details.logo_url.startsWith('http')) {
        const { data: signed } = await supabase.storage
          .from('client-logos')
          .createSignedUrl(closure.client_details.logo_url, 3600);
        if (signed) closure.client_details.logo_url = signed.signedUrl;
      }

      return new Response(JSON.stringify({ closure }), {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    if (action === 'submit_details') {
      const { closure_id, ...detailsData } = data ?? {};
      if (closure_id !== session.closure_id) {
        return new Response(JSON.stringify({ error: 'Forbidden' }), {
          status: 403, headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        });
      }

      // Resolve tenant_id from the closure so writes are tenant-stamped
      const { data: closureRow } = await supabase
        .from('closures')
        .select('tenant_id')
        .eq('id', closure_id)
        .maybeSingle();
      const tenantId = closureRow?.tenant_id ?? null;

      const { data: existing } = await supabase
        .from('client_details')
        .select('id')
        .eq('closure_id', closure_id)
        .maybeSingle();

      if (existing) {
        const { error } = await supabase
          .from('client_details')
          .update({ ...detailsData, tenant_id: tenantId, submitted_at: new Date().toISOString() })
          .eq('closure_id', closure_id);
        if (error) throw error;
      } else {
        const { error } = await supabase
          .from('client_details')
          .insert({ closure_id, tenant_id: tenantId, ...detailsData, submitted_at: new Date().toISOString() });
        if (error) throw error;
      }

      await supabase
        .from('delivery_sla')
        .update({ details_received: true })
        .eq('closure_id', closure_id)
        .eq('tenant_id', tenantId);

      return new Response(JSON.stringify({ success: true }), {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    if (action === 'logout') {
      await supabase
        .from('client_sessions')
        .update({ is_revoked: true })
        .eq('session_token', sessionToken);
      return new Response(JSON.stringify({ success: true }), {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    return new Response(JSON.stringify({ error: 'Invalid action' }), {
      status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  } catch (error: unknown) {
    console.error('Error:', error);
    const message = error instanceof Error ? error.message : 'Unknown error';
    return new Response(JSON.stringify({ error: message }), {
      status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }
});
