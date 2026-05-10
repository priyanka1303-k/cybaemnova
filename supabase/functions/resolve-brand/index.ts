import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.45.0';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response(null, { headers: corsHeaders });

  try {
    const url = new URL(req.url);
    const host = url.searchParams.get('host');
    const slug = url.searchParams.get('slug');
    const tenantId = url.searchParams.get('tenantId');
    const clientId = url.searchParams.get('clientId');

    const supabase = createClient(
      Deno.env.get('SUPABASE_URL')!,
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!
    );

    let brandId: string | null = null;

    if (host) {
      const { data } = await supabase
        .from('client_brand_domains')
        .select('brand_id')
        .eq('domain', host)
        .eq('dns_status', 'verified')
        .maybeSingle();
      if (data) brandId = data.brand_id;
    }

    let query = supabase.from('client_brands').select('*').eq('is_active', true);
    if (brandId) query = query.eq('id', brandId);
    else if (slug && tenantId) query = query.eq('slug', slug).eq('tenant_id', tenantId);
    else if (clientId) query = query.eq('client_id', clientId);
    else if (tenantId) query = query.eq('tenant_id', tenantId).eq('is_default', true);
    else return new Response(JSON.stringify({ brand: null }), { headers: { ...corsHeaders, 'Content-Type': 'application/json' } });

    const { data: brand, error } = await query.maybeSingle();
    if (error) throw error;

    return new Response(
      JSON.stringify({ brand }),
      {
        headers: {
          ...corsHeaders,
          'Content-Type': 'application/json',
          'Cache-Control': 'public, max-age=60',
        },
      }
    );
  } catch (e) {
    return new Response(JSON.stringify({ error: (e as Error).message }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }
});
