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
    const supabaseServiceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    const supabase = createClient(supabaseUrl, supabaseServiceKey);

    // Authenticate user
    const authHeader = req.headers.get('Authorization');
    if (!authHeader?.startsWith('Bearer ')) {
      return new Response(
        JSON.stringify({ error: 'Unauthorized' }),
        { status: 401, headers: corsHeaders }
      );
    }

    const token = authHeader.replace('Bearer ', '');
    const { data: claims, error: authError } = await supabase.auth.getClaims(token);
    
    if (authError || !claims?.claims) {
      return new Response(
        JSON.stringify({ error: 'Unauthorized' }),
        { status: 401, headers: corsHeaders }
      );
    }

    const userId = claims.claims.sub;

    // Get user profile for tenant
    const { data: profile } = await supabase
      .from('profiles')
      .select('tenant_id')
      .eq('id', userId)
      .single();

    const { scope, modules, backupId } = await req.json();

    if (!modules || !Array.isArray(modules) || modules.length === 0) {
      throw new Error('Modules array is required');
    }

    const recordsDeleted: Record<string, number> = {};

    // Define safe deletion order (child tables first)
    const deletionOrder = [
      'chat_messages',
      'chat_attachments',
      'ai_prospect_outreach',
      'ai_prospect_intent_signals',
      'ai_prospect_events',
      'ai_prospect_decision_makers',
      'ai_prospect_enrichment_logs',
      'ai_prospect_score_history',
      'service_work_items',
      'tasks',
      'prospects',
      'ai_prospects',
      'closures',
      'leads',
      'clients',
      'incentives',
      'automations',
    ];

    // Filter to only requested modules and order correctly
    const orderedModules = deletionOrder.filter(m => modules.includes(m));

    for (const module of orderedModules) {
      try {
        // Count before delete
        let countQuery = supabase.from(module).select('id', { count: 'exact', head: true });
        if (profile?.tenant_id) {
          countQuery = countQuery.eq('tenant_id', profile.tenant_id);
        }
        const { count } = await countQuery;

        // Delete records
        let deleteQuery = supabase.from(module).delete();
        if (profile?.tenant_id) {
          deleteQuery = deleteQuery.eq('tenant_id', profile.tenant_id);
        } else {
          // For global, we need a non-empty condition - delete where id is not null
          deleteQuery = deleteQuery.not('id', 'is', null);
        }

        const { error: deleteError } = await deleteQuery;
        
        if (deleteError) {
          console.log(`Error deleting ${module}:`, deleteError);
        } else {
          recordsDeleted[module] = count || 0;
        }
      } catch (e) {
        console.log(`Skipping module ${module}:`, e);
      }
    }

    // Log to audit
    await supabase
      .from('audit_logs')
      .insert({
        user_id: userId,
        action: 'DATA_CLEARED',
        entity_type: 'system',
        entity_id: profile?.tenant_id || 'global',
        new_values: {
          scope,
          modules,
          records_deleted: recordsDeleted,
          backup_id: backupId,
        },
      });

    return new Response(
      JSON.stringify({ 
        success: true,
        recordsDeleted,
        totalDeleted: Object.values(recordsDeleted).reduce((a, b) => a + b, 0),
      }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  } catch (error) {
    console.error('Data clear error:', error);
    const errorMessage = error instanceof Error ? error.message : 'Unknown error';
    return new Response(
      JSON.stringify({ error: errorMessage }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});
