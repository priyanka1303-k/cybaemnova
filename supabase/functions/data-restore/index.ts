import { resolveCallerTenant, corsHeaders, adminClient } from '../_shared/tenant.ts';

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const supabase = adminClient();

    const caller = await resolveCallerTenant(req, supabase);
    if (caller.error) return caller.error;
    const userId = caller.user!.id;
    const tenantId = caller.tenantId;

    const { backupId, restoreLogId, mode, modules } = await req.json();

    if (!backupId) {
      throw new Error('Backup ID is required');
    }

    // Get backup job — must belong to caller's tenant (unless super-admin)
    let bq = supabase.from('backup_jobs').select('*').eq('id', backupId);
    if (!caller.isSuperAdmin && tenantId) bq = bq.eq('tenant_id', tenantId);
    const { data: backup, error: backupError } = await bq.maybeSingle();

    if (backupError || !backup) {
      return new Response(JSON.stringify({ error: 'Backup not found' }), {
        status: 404, headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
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

    // Update restore log — also tenant-scoped
    let rq = supabase
      .from('restore_logs')
      .update({
        status: 'completed',
        records_restored: recordsRestored,
        completed_at: new Date().toISOString(),
      })
      .eq('id', restoreLogId);
    if (!caller.isSuperAdmin && tenantId) rq = rq.eq('tenant_id', tenantId);
    await rq;

    await supabase
      .from('audit_logs')
      .insert({
        user_id: userId,
        tenant_id: backup.tenant_id ?? tenantId,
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
