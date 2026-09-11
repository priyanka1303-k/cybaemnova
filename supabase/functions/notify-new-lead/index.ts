import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

interface NotifyPayload {
  lead_id: string;
  business_name: string;
  contact_person: string;
  mobile: string;
  city?: string;
  lead_source?: string;
  assigned_to?: string;
  created_by_user_id: string;
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
  const supabaseKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
  const supabase = createClient(supabaseUrl, supabaseKey);

  try {
    const payload: NotifyPayload = await req.json();
    console.log('Notify new lead:', JSON.stringify(payload));

    // Resolve creator's tenant — notifications must stay inside that tenant.
    const { data: creatorProfile } = await supabase
      .from('profiles')
      .select('tenant_id, full_name, email')
      .eq('id', payload.created_by_user_id)
      .maybeSingle();

    const tenantId: string | null = creatorProfile?.tenant_id ?? null;
    if (!tenantId) {
      console.warn('notify-new-lead: creator has no tenant_id; skipping to avoid cross-tenant leak');
      return new Response(JSON.stringify({ success: true, sent: 0, reason: 'no_tenant' }), {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    // Get admin, sales_manager, branch_manager, tenant_admin users scoped to this tenant.
    const targetRoles = ['admin', 'tenant_admin', 'sales_manager', 'branch_manager', 'founder', 'super_admin'];
    const { data: managerRoles } = await supabase
      .from('user_roles')
      .select('user_id, role')
      .eq('tenant_id', tenantId)
      .in('role', targetRoles);

    const managerUserIds = (managerRoles || []).map((r: any) => r.user_id);

    // Include creator and assigned user
    const candidateUserIds = [...managerUserIds, payload.created_by_user_id];
    if (payload.assigned_to) {
      candidateUserIds.push(payload.assigned_to);
    }
    const allUserIds = [...new Set(candidateUserIds.filter(Boolean))];

    // Fetch recipient profiles from same tenant
    const { data: profiles } = await supabase
      .from('profiles')
      .select('id, email, full_name, tenant_id, is_active, is_deleted, deleted_at, lifecycle_state, user_status')
      .in('id', allUserIds)
      .eq('tenant_id', tenantId)
      .eq('is_active', true)
      .or('is_deleted.is.null,is_deleted.eq.false');

    const activeProfiles = (profiles || []).filter((p: any) => {
      const name = String(p.full_name || '').trim();
      const email = String(p.email || '').trim().toLowerCase();
      const rawUserStatus = String(p.user_status || '').trim().toLowerCase();
      const rawLifecycle = String(p.lifecycle_state || '').trim().toLowerCase();

      const isForbidden =
        p.is_active === false ||
        p.is_deleted === true ||
        !!p.deleted_at ||
        name === '[Deleted User]' ||
        name.includes('[Deleted') ||
        name.toLowerCase().includes('deleted') ||
        email.endsWith('@removed.local') ||
        email.startsWith('deleted_') ||
        email.includes('deleted_') ||
        email === 'santosh.k@cybaemtech.com' ||
        email.includes('santosh') ||
        rawLifecycle === 'exited' ||
        rawLifecycle === 'disabled' ||
        rawLifecycle === 'deleted' ||
        rawUserStatus === 'disabled' ||
        rawUserStatus === 'disabled_user' ||
        rawUserStatus === 'exit' ||
        rawUserStatus === 'exited' ||
        rawUserStatus === 'inactive' ||
        rawUserStatus === 'deactive' ||
        rawUserStatus === 'deactivated' ||
        rawUserStatus === 'deleted' ||
        rawUserStatus === 'deleted_user' ||
        rawUserStatus === 'suspended' ||
        rawUserStatus === 'archived' ||
        rawUserStatus === 'permanently_deleted' ||
        (rawUserStatus && rawUserStatus !== 'active');

      const isCybaemDomain = email.endsWith('@cybaemtech.com');
      const isEligible = !isForbidden && isCybaemDomain;

      if (!isEligible) {
        console.log(`User: ${email}\nStatus: ${rawUserStatus || 'inactive'}\nEmail allowed: false\nReason: user status is not active or domain restricted`);
        return false;
      }
      console.log(`User: ${email}\nStatus: active\nEmail allowed: true`);
      return true;
    });

    if (!activeProfiles || activeProfiles.length === 0) {
      console.log('No active recipients found for tenant', tenantId);
      return new Response(JSON.stringify({ success: true, sent: 0 }), {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    // Resolve assignee name if assigned
    let assigneeName = 'Unassigned';
    if (payload.assigned_to) {
      const assignedProf = activeProfiles.find((p: any) => p.id === payload.assigned_to);
      if (assignedProf) {
        assigneeName = assignedProf.full_name || assignedProf.email;
      }
    }

    const creatorName = creatorProfile?.full_name || creatorProfile?.email || 'CRM User';
    const recipientEmails = [...new Set(activeProfiles.map((p: any) => p.email).filter(Boolean))];

    const subject = `[Nova CRM] 🆕 New Lead Created: ${payload.business_name}`;
    const html = `
      <div style="font-family:'Segoe UI',Roboto,Helvetica,Arial,sans-serif;max-width:650px;margin:0 auto;border:1px solid #e2e8f0;border-radius:12px;overflow:hidden;background-color:#ffffff;">
        <table width="100%" cellpadding="0" cellspacing="0" border="0" style="background:#4f46e5;color:#ffffff;width:100%;">
          <tr>
            <td style="padding:24px 28px;vertical-align:middle;text-align:left;">
              <p style="margin:0 0 4px 0;font-size:11px;letter-spacing:1.5px;text-transform:uppercase;color:#c7d2fe;font-weight:700;">NOVA CRM DESK</p>
              <h2 style="margin:0;font-size:22px;font-weight:700;color:#ffffff;line-height:1.2;">New Lead Created</h2>
              <div style="margin-top:12px;">
                <span style="background:#3b82f6;color:#ffffff;padding:4px 10px;border-radius:4px;font-size:11px;font-weight:700;text-transform:uppercase;display:inline-block;">NEW PROSPECT</span>
              </div>
            </td>
            <td style="padding:24px 28px;vertical-align:middle;text-align:right;white-space:nowrap;">
              <div style="font-size:12px;color:#c7d2fe;font-weight:600;letter-spacing:0.5px;text-transform:uppercase;">
                Sales & Lead Hub
              </div>
            </td>
          </tr>
        </table>

        <div style="padding:28px;">
          <p style="font-size:15px;color:#334155;line-height:1.6;margin:0 0 16px;">
            A new lead <strong>${payload.business_name}</strong> has been added by <strong>${creatorName}</strong> and assigned to <strong>${assigneeName}</strong>.
          </p>

          <div style="margin-top:28px;border-top:1px solid #e2e8f0;padding-top:20px;">
            <h4 style="margin:0 0 14px;font-size:12px;text-transform:uppercase;letter-spacing:1px;color:#64748b;font-weight:700;">LEAD DETAILS</h4>
            <table width="100%" cellpadding="0" cellspacing="0" border="0" style="width:100%;border-collapse:collapse;font-size:13px;border:1px solid #e2e8f0;border-radius:6px;overflow:hidden;">
              <tr style="background:#f8fafc;">
                <td style="padding:10px 14px;color:#64748b;width:140px;font-weight:600;border-bottom:1px solid #e2e8f0;">Business Name</td>
                <td style="padding:10px 14px;color:#0f172a;font-weight:700;border-bottom:1px solid #e2e8f0;">${payload.business_name}</td>
              </tr>
              <tr>
                <td style="padding:10px 14px;color:#64748b;font-weight:600;border-bottom:1px solid #e2e8f0;background:#ffffff;">Contact Person</td>
                <td style="padding:10px 14px;color:#0f172a;font-weight:700;border-bottom:1px solid #e2e8f0;background:#ffffff;">${payload.contact_person}</td>
              </tr>
              <tr style="background:#f8fafc;">
                <td style="padding:10px 14px;color:#64748b;font-weight:600;border-bottom:1px solid #e2e8f0;">Mobile</td>
                <td style="padding:10px 14px;color:#0f172a;font-weight:700;border-bottom:1px solid #e2e8f0;">${payload.mobile}</td>
              </tr>
              <tr>
                <td style="padding:10px 14px;color:#64748b;font-weight:600;border-bottom:1px solid #e2e8f0;background:#ffffff;">City</td>
                <td style="padding:10px 14px;color:#0f172a;font-weight:700;border-bottom:1px solid #e2e8f0;background:#ffffff;">${payload.city || 'N/A'}</td>
              </tr>
              <tr style="background:#f8fafc;">
                <td style="padding:10px 14px;color:#64748b;font-weight:600;border-bottom:1px solid #e2e8f0;">Lead Source</td>
                <td style="padding:10px 14px;color:#0f172a;font-weight:700;border-bottom:1px solid #e2e8f0;">${payload.lead_source || 'Manual'}</td>
              </tr>
              <tr>
                <td style="padding:10px 14px;color:#64748b;font-weight:600;background:#ffffff;">Assigned To</td>
                <td style="padding:10px 14px;color:#0f172a;font-weight:700;background:#ffffff;">${assigneeName}</td>
              </tr>
            </table>
          </div>
        </div>
      </div>
    `;

    // Send email to combined recipients via send-email function
    let sentCount = 0;
    const errors: string[] = [];

    const { error } = await supabase.functions.invoke('send-email', {
      body: {
        to: recipientEmails.join(', '),
        cc: ['sales@cybaemtech.com'],
        from: 'nova@cybaemtech.com',
        reply_to: 'sales@cybaemtech.com',
        sender_name: 'Cybaem CRM',
        system_email: true,
        subject,
        html,
        email_type: 'lead_notification',
        module_source: 'crm',
        lead_id: payload.lead_id,
      },
    });

    if (error) {
      console.error('Failed to send lead email:', error);
      errors.push(error.message || 'Send error');
    } else {
      sentCount = recipientEmails.length;
    }

    console.log(`Sent email to ${sentCount} recipients, errors: ${errors.length}`);

    return new Response(
      JSON.stringify({ success: true, sent: sentCount, recipients: recipientEmails }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  } catch (error: unknown) {
    console.error('Notify error:', error);
    const message = error instanceof Error ? error.message : 'Unknown error';
    return new Response(
      JSON.stringify({ success: false, error: message }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});
