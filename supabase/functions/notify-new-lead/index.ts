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
      .select('tenant_id')
      .eq('id', payload.created_by_user_id)
      .maybeSingle();

    const tenantId: string | null = creatorProfile?.tenant_id ?? null;
    if (!tenantId) {
      console.warn('notify-new-lead: creator has no tenant_id; skipping to avoid cross-tenant leak');
      return new Response(JSON.stringify({ success: true, sent: 0, reason: 'no_tenant' }), {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    // Get admin/branch_manager users scoped to this tenant only.
    const { data: managerRoles } = await supabase
      .from('user_roles')
      .select('user_id, role')
      .eq('tenant_id', tenantId)
      .in('role', ['admin', 'branch_manager']);

    const managerUserIds = (managerRoles || []).map((r: any) => r.user_id);

    // Include the creator
    const allUserIds = [...new Set([...managerUserIds, payload.created_by_user_id])];

    // Fetch emails from profiles — also clamp to the same tenant as defense-in-depth.
    const { data: profiles } = await supabase
      .from('profiles')
      .select('id, email, full_name, tenant_id')
      .in('id', allUserIds)
      .eq('tenant_id', tenantId);

    if (!profiles || profiles.length === 0) {
      console.log('No recipients found for tenant', tenantId);
      return new Response(JSON.stringify({ success: true, sent: 0 }), {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    const subject = `🆕 New Lead Added: ${payload.business_name}`;
    const html = `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
        <div style="background: #1a1a2e; color: #fff; padding: 20px; border-radius: 8px 8px 0 0;">
          <h2 style="margin: 0;">🆕 New Lead Created</h2>
        </div>
        <div style="padding: 20px; border: 1px solid #e0e0e0; border-top: none; border-radius: 0 0 8px 8px;">
          <table style="width: 100%; border-collapse: collapse;">
            <tr>
              <td style="padding: 8px 0; font-weight: bold; color: #666;">Business Name</td>
              <td style="padding: 8px 0;">${payload.business_name}</td>
            </tr>
            <tr>
              <td style="padding: 8px 0; font-weight: bold; color: #666;">Contact Person</td>
              <td style="padding: 8px 0;">${payload.contact_person}</td>
            </tr>
            <tr>
              <td style="padding: 8px 0; font-weight: bold; color: #666;">Mobile</td>
              <td style="padding: 8px 0;">${payload.mobile}</td>
            </tr>
            <tr>
              <td style="padding: 8px 0; font-weight: bold; color: #666;">City</td>
              <td style="padding: 8px 0;">${payload.city || 'N/A'}</td>
            </tr>
            <tr>
              <td style="padding: 8px 0; font-weight: bold; color: #666;">Source</td>
              <td style="padding: 8px 0;">${payload.lead_source || 'Manual'}</td>
            </tr>
          </table>
          <p style="margin-top: 16px; color: #888; font-size: 12px;">This is an automated notification from CybaemCRM.</p>
        </div>
      </div>
    `;

    // Send email to each recipient via send-email function
    let sentCount = 0;
    const errors: string[] = [];

    for (const profile of profiles) {
      if (!profile.email) continue;
      try {
        const { error } = await supabase.functions.invoke('send-email', {
          body: {
            to: profile.email,
            subject,
            html,
            email_type: 'lead_notification',
            lead_id: payload.lead_id,
          },
        });
        if (error) {
          console.error(`Failed to send to ${profile.email}:`, error);
          errors.push(profile.email);
        } else {
          sentCount++;
        }
      } catch (e) {
        console.error(`Error sending to ${profile.email}:`, e);
        errors.push(profile.email);
      }
    }

    console.log(`Sent ${sentCount} emails, ${errors.length} failures`);

    return new Response(
      JSON.stringify({ success: true, sent: sentCount, failed: errors.length }),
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
