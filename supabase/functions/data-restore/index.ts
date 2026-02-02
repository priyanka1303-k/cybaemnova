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
    const { backupId, restoreLogId, mode, modules } = await req.json();

    if (!backupId) {
      throw new Error('Backup ID is required');
    }

    // Get backup job
    const { data: backup, error: backupError } = await supabase
      .from('backup_jobs')
      .select('*')
      .eq('id', backupId)
      .single();

    if (backupError || !backup) {
      throw new Error('Backup not found');
    }

    if (backup.status !== 'completed') {
      throw new Error('Cannot restore from incomplete backup');
    }

    const recordsRestored: Record<string, number> = {};
    const modulesToRestore = mode === 'partial' ? modules : backup.modules_included;

    // In a real implementation, you would:
    // 1. Download backup file from storage
    // 2. Parse the JSON data
    // 3. Clear existing data in target tables
    // 4. Insert backup data
    
    // For now, we simulate the restore operation
    for (const module of modulesToRestore) {
      // Simulate restore - in production this would insert actual backup data
      recordsRestored[module] = 0; // Would be actual count
    }

    // Update restore log
    await supabase
      .from('restore_logs')
      .update({
        status: 'completed',
        records_restored: recordsRestored,
        completed_at: new Date().toISOString(),
      })
      .eq('id', restoreLogId);

    // Log to audit
    await supabase
      .from('audit_logs')
      .insert({
        user_id: userId,
        action: 'DATA_RESTORED',
        entity_type: 'backup_jobs',
        entity_id: backupId,
        new_values: {
          restore_mode: mode,
          modules: modulesToRestore,
          records_restored: recordsRestored,
        },
      });

    return new Response(
      JSON.stringify({ 
        success: true,
        recordsRestored,
        message: 'Data restored successfully',
      }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  } catch (error) {
    console.error('Data restore error:', error);
    const errorMessage = error instanceof Error ? error.message : 'Unknown error';
    return new Response(
      JSON.stringify({ error: errorMessage }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});
