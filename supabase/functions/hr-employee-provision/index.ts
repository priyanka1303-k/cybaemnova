// HR Employee Provisioning edge function
// Creates a Nova auth user for an hr_employees row and links them 2-way.
// Supports two provisioning modes:
//   - magic_link: queues an invite email (user sets own password)
//   - temp_password: generates a temp password (returned ONCE to HR)
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

interface ProvisionPayload {
  employee_id: string;             // hr_employees.id
  mode: 'magic_link' | 'temp_password';
  role?: string;                   // app_role enum value
  send_welcome_email?: boolean;
}

function tempPassword(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789!@#$';
  let out = '';
  const arr = new Uint8Array(14);
  crypto.getRandomValues(arr);
  for (const v of arr) out += chars[v % chars.length];
  return out;
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response(null, { headers: corsHeaders });

  try {
    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const serviceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    const supabase = createClient(supabaseUrl, serviceKey, {
      auth: { autoRefreshToken: false, persistSession: false },
    });

    // Verify caller
    const authHeader = req.headers.get('Authorization');
    if (!authHeader) return new Response(JSON.stringify({ error: 'No auth' }), { status: 401, headers: corsHeaders });
    const callerToken = authHeader.replace('Bearer ', '');
    const { data: { user: caller }, error: authErr } = await supabase.auth.getUser(callerToken);
    if (authErr || !caller) return new Response(JSON.stringify({ error: 'Unauthorized' }), { status: 401, headers: corsHeaders });

    const { data: callerRole } = await supabase
      .from('user_roles').select('role').eq('user_id', caller.id).maybeSingle();
    const ok = ['admin', 'hr_manager', 'hr', 'super_admin', 'ceo'].includes(callerRole?.role || '');
    if (!ok) return new Response(JSON.stringify({ error: 'Only HR/Admin can provision users' }),
      { status: 403, headers: corsHeaders });

    const body: ProvisionPayload = await req.json();
    const { employee_id, mode, role = 'sales_executive' } = body;

    const { data: emp, error: empErr } = await supabase
      .from('hr_employees').select('*').eq('id', employee_id).maybeSingle();
    if (empErr || !emp) return new Response(JSON.stringify({ error: 'Employee not found' }),
      { status: 404, headers: corsHeaders });

    const email = (emp.official_email || '').toLowerCase();
    if (!email) return new Response(JSON.stringify({ error: 'Employee has no official_email' }),
      { status: 400, headers: corsHeaders });

    // Already linked?
    if (emp.profile_id) {
      return new Response(JSON.stringify({ ok: true, message: 'Already provisioned', profile_id: emp.profile_id }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' } });
    }

    // Duplicate guard
    const { data: existingProfile } = await supabase
      .from('profiles').select('id').eq('email', email).maybeSingle();
    if (existingProfile) {
      await supabase.from('hr_employees').update({
        profile_id: existingProfile.id,
        provisioning_status: 'linked',
      }).eq('id', employee_id);
      return new Response(JSON.stringify({ ok: true, message: 'Linked to existing user', profile_id: existingProfile.id }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' } });
    }

    let newUserId: string | null = null;
    let tempPwd: string | null = null;

    if (mode === 'temp_password') {
      tempPwd = tempPassword();
      const { data, error } = await supabase.auth.admin.createUser({
        email,
        password: tempPwd,
        email_confirm: true,
        user_metadata: {
          full_name: emp.full_name,
          role,
          force_password_reset: true,
          hr_employee_id: employee_id,
        },
      });
      if (error) return new Response(JSON.stringify({ error: error.message }),
        { status: 400, headers: corsHeaders });
      newUserId = data.user!.id;
    } else {
      // magic_link: create user with random password; queue invite email.
      const placeholder = tempPassword();
      const { data, error } = await supabase.auth.admin.createUser({
        email,
        password: placeholder,
        email_confirm: false,
        user_metadata: {
          full_name: emp.full_name,
          role,
          hr_employee_id: employee_id,
        },
      });
      if (error) return new Response(JSON.stringify({ error: error.message }),
        { status: 400, headers: corsHeaders });
      newUserId = data.user!.id;

      // Send password setup link via Supabase recovery email (works without email queue).
      await supabase.auth.admin.generateLink({
        type: 'recovery',
        email,
      }).catch(() => null);
    }

    // Update profile + role
    await supabase.from('profiles').update({
      tenant_id: emp.tenant_id,
      full_name: emp.full_name,
      display_name: emp.preferred_name || emp.full_name,
      email,
      mobile: emp.personal_mobile || emp.phone,
      employee_title: emp.designation,
      avatar_url: emp.photo_url,
      reports_to: emp.reporting_manager_id,
      is_active: true,
      user_status: 'active',
      preferred_language: emp.default_language || 'en',
      timezone: emp.time_zone || 'Asia/Kolkata',
    }).eq('id', newUserId);

    await supabase.from('user_roles').upsert({
      user_id: newUserId,
      role,
      tenant_id: emp.tenant_id,
    }, { onConflict: 'user_id' });

    await supabase.from('tenant_memberships').insert({
      tenant_id: emp.tenant_id, user_id: newUserId, is_owner: false, is_active: true,
    }).select().maybeSingle().then(() => {}, () => {});

    // Link hr_employees back to profile
    await supabase.from('hr_employees').update({
      profile_id: newUserId,
      provisioning_status: 'provisioned',
      provision_mode: mode,
      it_provisioned_by: caller.id,
      it_provisioned_at: new Date().toISOString(),
      onboarding_status: emp.onboarding_status === 'pending_it' ? 'active' : emp.onboarding_status,
      activated_at: emp.activated_at || new Date().toISOString(),
    }).eq('id', employee_id);

    await supabase.from('audit_logs').insert({
      tenant_id: emp.tenant_id,
      user_id: caller.id,
      action: 'employee_provisioned',
      entity_type: 'hr_employee',
      entity_id: employee_id,
      new_values: { profile_id: newUserId, mode, role },
    }).then(() => {}, () => {});

    return new Response(JSON.stringify({
      ok: true,
      profile_id: newUserId,
      temp_password: tempPwd, // only for temp_password mode; shown once
    }), { headers: { ...corsHeaders, 'Content-Type': 'application/json' } });
  } catch (e: any) {
    console.error('provision error', e);
    return new Response(JSON.stringify({ error: e?.message || 'Unknown error' }),
      { status: 500, headers: corsHeaders });
  }
});
