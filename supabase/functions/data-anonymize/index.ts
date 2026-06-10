import { resolveCallerTenant, corsHeaders, adminClient } from '../_shared/tenant.ts';

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const supabase = adminClient();

    const caller = await resolveCallerTenant(req, supabase);
    if (caller.error) return caller.error;

    const tenantId = caller.tenantId;
    if (!tenantId && !caller.isSuperAdmin) {
      return new Response(JSON.stringify({ error: 'Caller has no tenant context' }), {
        status: 403, headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    // Require admin/super_admin to run this destructive operation
    const { data: roles } = await supabase.from('user_roles').select('role').eq('user_id', caller.user!.id);
    const allowed = caller.isSuperAdmin || (roles || []).some((r: any) => ['admin', 'tenant_admin', 'founder'].includes(r.role));
    if (!allowed) {
      return new Response(JSON.stringify({ error: 'Forbidden: admin role required' }), {
        status: 403, headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    const { scope, preserveStructure, maskFinancials } = await req.json();
    const recordsAnonymized: Record<string, number> = {};
    const tablesProcessed: string[] = [];

    const scopeByTenant = <T extends { eq: (c: string, v: string) => T }>(q: T): T =>
      tenantId ? q.eq('tenant_id', tenantId) : q;

    if (scope === 'clients' || scope === 'full') {
      const { data: clients } = await scopeByTenant(supabase.from('clients').select('id')).limit(1000);
      if (clients) {
        for (let i = 0; i < clients.length; i++) {
          let upd = supabase.from('clients').update({
            business_name: `Demo Company ${String(i + 1).padStart(3, '0')}`,
            contact_person: `Demo Contact ${i + 1}`,
            mobile: `+1555000${String(i + 1).padStart(4, '0')}`,
            email: `demo${i + 1}@demomail.com`,
            address: '123 Demo Street, Demo City',
          }).eq('id', clients[i].id);
          if (tenantId) upd = upd.eq('tenant_id', tenantId);
          await upd;
        }
        recordsAnonymized['clients'] = clients.length;
        tablesProcessed.push('clients');
      }
    }

    if (scope === 'contacts' || scope === 'full') {
      const { data: leads } = await scopeByTenant(supabase.from('leads').select('id')).limit(1000);
      if (leads) {
        for (let i = 0; i < leads.length; i++) {
          let upd = supabase.from('leads').update({
            business_name: `Demo Business ${String(i + 1).padStart(3, '0')}`,
            contact_person: `Demo Person ${i + 1}`,
            mobile: `+1555100${String(i + 1).padStart(4, '0')}`,
            email: `lead${i + 1}@demomail.com`,
            remarks: 'Demo lead for training purposes',
          }).eq('id', leads[i].id);
          if (tenantId) upd = upd.eq('tenant_id', tenantId);
          await upd;
        }
        recordsAnonymized['leads'] = leads.length;
        tablesProcessed.push('leads');
      }
    }

    if (scope === 'full') {
      const { data: prospects } = await scopeByTenant(supabase.from('ai_prospects').select('id')).limit(1000);
      if (prospects) {
        for (let i = 0; i < prospects.length; i++) {
          let upd = supabase.from('ai_prospects').update({
            company_name: `Demo Prospect ${String(i + 1).padStart(3, '0')}`,
            primary_contact_name: `Demo Contact ${i + 1}`,
            primary_contact_email: `prospect${i + 1}@demomail.com`,
            primary_contact_phone: `+1555200${String(i + 1).padStart(4, '0')}`,
            ai_research_summary: 'Demo prospect data for training.',
          }).eq('id', prospects[i].id);
          if (tenantId) upd = upd.eq('tenant_id', tenantId);
          await upd;
        }
        recordsAnonymized['ai_prospects'] = prospects.length;
        tablesProcessed.push('ai_prospects');
      }
    }

    return new Response(
      JSON.stringify({ success: true, tablesProcessed, recordsAnonymized, tenant_id: tenantId }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  } catch (error) {
    console.error('Anonymization error:', error);
    const errorMessage = error instanceof Error ? error.message : 'Unknown error';
    return new Response(
      JSON.stringify({ error: errorMessage }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});
