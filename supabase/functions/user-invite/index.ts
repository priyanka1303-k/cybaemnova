import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

interface InviteRequest {
  action: 'send' | 'resend' | 'accept' | 'revoke' | 'status';
  email?: string;
  user_id?: string;
  token?: string;
  password?: string;
  full_name?: string;
  role?: string;
  pod?: string;
  reports_to?: string;
  primary_team_id?: string;
  invite_token_id?: string;
}

// Generate secure token
function generateToken(): string {
  const array = new Uint8Array(32);
  crypto.getRandomValues(array);
  return Array.from(array, byte => byte.toString(16).padStart(2, '0')).join('');
}

// Hash token for storage
async function hashToken(token: string): Promise<string> {
  const encoder = new TextEncoder();
  const data = encoder.encode(token);
  const hashBuffer = await crypto.subtle.digest('SHA-256', data);
  const hashArray = Array.from(new Uint8Array(hashBuffer));
  return hashArray.map(b => b.toString(16).padStart(2, '0')).join('');
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const serviceRoleKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    const supabase = createClient(supabaseUrl, serviceRoleKey, {
      auth: { autoRefreshToken: false, persistSession: false },
    });

    const { action, ...payload }: InviteRequest = await req.json();

    // For accept action, no auth required (user uses token)
    if (action === 'accept') {
      return await handleAcceptInvite(supabase, payload);
    }

    // For other actions, verify admin
    const authHeader = req.headers.get('Authorization');
    if (!authHeader) {
      return new Response(
        JSON.stringify({ error: 'No authorization header' }),
        { status: 401, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const token = authHeader.replace('Bearer ', '');
    const { data: { user: requestingUser }, error: authError } = await supabase.auth.getUser(token);

    if (authError || !requestingUser) {
      return new Response(
        JSON.stringify({ error: 'Unauthorized' }),
        { status: 401, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Check admin role
    const { data: roleData } = await supabase
      .from('user_roles')
      .select('role')
      .eq('user_id', requestingUser.id)
      .single();

    if (roleData?.role !== 'admin') {
      return new Response(
        JSON.stringify({ error: 'Only admins can manage invites' }),
        { status: 403, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    switch (action) {
      case 'send':
        return await handleSendInvite(supabase, payload, requestingUser.id);
      case 'resend':
        return await handleResendInvite(supabase, payload, requestingUser.id);
      case 'revoke':
        return await handleRevokeInvite(supabase, payload);
      case 'status':
        return await handleGetStatus(supabase, payload);
      default:
        return new Response(
          JSON.stringify({ error: 'Invalid action' }),
          { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
    }
  } catch (error: unknown) {
    console.error('Invite error:', error);
    const message = error instanceof Error ? error.message : 'Unknown error';
    return new Response(
      JSON.stringify({ error: message }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});

async function handleSendInvite(supabase: any, payload: any, invitedBy: string) {
  const { email, full_name, role, pod, reports_to, primary_team_id } = payload;

  if (!email || !full_name) {
    return new Response(
      JSON.stringify({ error: 'Email and full name are required' }),
      { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }

  // Resolve inviting admin's tenant — invitee must land in the same tenant.
  const { data: inviterProfile } = await supabase
    .from('profiles')
    .select('tenant_id')
    .eq('id', invitedBy)
    .maybeSingle();

  const inviterTenantId: string | null = inviterProfile?.tenant_id ?? null;
  if (!inviterTenantId) {
    return new Response(
      JSON.stringify({ error: 'Inviting admin has no tenant assigned' }),
      { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }

  // Check if user already exists
  const { data: existingUser } = await supabase
    .from('profiles')
    .select('id')
    .eq('email', email.toLowerCase())
    .maybeSingle();

  if (existingUser) {
    return new Response(
      JSON.stringify({ error: 'A user with this email already exists' }),
      { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }

  // Check for pending invite in this tenant
  const { data: existingInvite } = await supabase
    .from('user_invite_tokens')
    .select('id, invite_status')
    .eq('email', email.toLowerCase())
    .eq('invite_status', 'pending')
    .eq('tenant_id', inviterTenantId)
    .maybeSingle();

  if (existingInvite) {
    return new Response(
      JSON.stringify({ error: 'An invite is already pending for this email. Use resend instead.' }),
      { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }

  // Generate token
  const rawToken = generateToken();
  const tokenHash = await hashToken(rawToken);
  const expiresAt = new Date(Date.now() + 72 * 60 * 60 * 1000); // 72 hours

  // Create invite token — stamped with inviter's tenant_id.
  const { data: inviteToken, error: inviteError } = await supabase
    .from('user_invite_tokens')
    .insert({
      email: email.toLowerCase(),
      token_hash: tokenHash,
      expires_at: expiresAt.toISOString(),
      invited_by: invitedBy,
      tenant_id: inviterTenantId,
    })
    .select()
    .single();

  if (inviteError) {
    console.error('Failed to create invite:', inviteError);
    return new Response(
      JSON.stringify({ error: 'Failed to create invite' }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }

  // Get org settings for company name
  const { data: orgSettings } = await supabase
    .from('organization_settings')
    .select('setting_value')
    .eq('setting_key', 'company_name')
    .maybeSingle();

  const companyName = orgSettings?.setting_value || 'Cybaem Nova';

  // Queue invite email
  const inviteUrl = `${Deno.env.get('SUPABASE_URL')?.replace('.supabase.co', '.lovable.app')}/accept-invite?token=${rawToken}`;
  
  const { error: queueError } = await supabase
    .from('email_queue')
    .insert({
      email_type: 'user_invite',
      recipient_email: email.toLowerCase(),
      recipient_name: full_name,
      subject: `You've been invited to join ${companyName}`,
      html_body: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
          <h1 style="color: #1a1a2e;">Welcome to ${companyName}!</h1>
          <p>Hello ${full_name},</p>
          <p>You've been invited to join ${companyName} CRM as a team member.</p>
          <p style="margin: 30px 0;">
            <a href="${inviteUrl}" style="background-color: #4F46E5; color: white; padding: 12px 24px; text-decoration: none; border-radius: 6px; display: inline-block;">
              Set Your Password
            </a>
          </p>
          <p><strong>This invite expires in 72 hours.</strong></p>
          <p>If you didn't expect this invite, you can safely ignore this email.</p>
          <hr style="margin: 30px 0; border: none; border-top: 1px solid #eee;">
          <p style="color: #666; font-size: 12px;">${companyName} CRM</p>
        </div>
      `,
      priority: 2,
      metadata: {
        invite_token_id: inviteToken.id,
        full_name,
        role: role || 'sales_executive',
        pod,
        reports_to,
        primary_team_id,
      },
      created_by: invitedBy,
    });

  if (queueError) {
    console.error('Failed to queue invite email:', queueError);
  }

  // Log security audit
  await supabase.from('security_audit_logs').insert({
    event_type: 'user_invited',
    event_category: 'authentication',
    user_id: invitedBy,
    user_email: email.toLowerCase(),
    success: true,
    metadata: { invite_token_id: inviteToken.id, role },
  });

  return new Response(
    JSON.stringify({ 
      success: true, 
      invite_id: inviteToken.id,
      expires_at: expiresAt.toISOString(),
    }),
    { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
  );
}

async function handleResendInvite(supabase: any, payload: any, invitedBy: string) {
  const { invite_token_id, email } = payload;

  const query = invite_token_id 
    ? supabase.from('user_invite_tokens').select('*').eq('id', invite_token_id)
    : supabase.from('user_invite_tokens').select('*').eq('email', email?.toLowerCase()).eq('invite_status', 'pending');

  const { data: invite, error } = await query.maybeSingle();

  if (error || !invite) {
    return new Response(
      JSON.stringify({ error: 'Invite not found' }),
      { status: 404, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }

  if (invite.invite_status !== 'pending') {
    return new Response(
      JSON.stringify({ error: `Cannot resend ${invite.invite_status} invite` }),
      { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }

  // Generate new token
  const rawToken = generateToken();
  const tokenHash = await hashToken(rawToken);
  const expiresAt = new Date(Date.now() + 72 * 60 * 60 * 1000);

  // Update invite
  const { error: updateError } = await supabase
    .from('user_invite_tokens')
    .update({
      token_hash: tokenHash,
      expires_at: expiresAt.toISOString(),
      resent_count: (invite.resent_count || 0) + 1,
      last_resent_at: new Date().toISOString(),
    })
    .eq('id', invite.id);

  if (updateError) {
    return new Response(
      JSON.stringify({ error: 'Failed to update invite' }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }

  // Queue new email
  const { data: orgSettings } = await supabase
    .from('organization_settings')
    .select('setting_value')
    .eq('setting_key', 'company_name')
    .maybeSingle();

  const companyName = orgSettings?.setting_value || 'Cybaem Nova';
  const inviteUrl = `${Deno.env.get('SUPABASE_URL')?.replace('.supabase.co', '.lovable.app')}/accept-invite?token=${rawToken}`;

  await supabase.from('email_queue').insert({
    email_type: 'user_invite_resend',
    recipient_email: invite.email,
    subject: `Reminder: You've been invited to join ${companyName}`,
    html_body: `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
        <h1 style="color: #1a1a2e;">Invitation Reminder</h1>
        <p>This is a reminder that you've been invited to join ${companyName} CRM.</p>
        <p style="margin: 30px 0;">
          <a href="${inviteUrl}" style="background-color: #4F46E5; color: white; padding: 12px 24px; text-decoration: none; border-radius: 6px; display: inline-block;">
            Set Your Password
          </a>
        </p>
        <p><strong>This invite expires in 72 hours.</strong></p>
      </div>
    `,
    priority: 2,
    created_by: invitedBy,
  });

  return new Response(
    JSON.stringify({ success: true, expires_at: expiresAt.toISOString() }),
    { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
  );
}

async function handleAcceptInvite(supabase: any, payload: any) {
  const { token, password } = payload;

  if (!token || !password) {
    return new Response(
      JSON.stringify({ error: 'Token and password are required' }),
      { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }

  if (password.length < 8) {
    return new Response(
      JSON.stringify({ error: 'Password must be at least 8 characters' }),
      { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }

  // Hash provided token
  const tokenHash = await hashToken(token);

  // Find invite
  const { data: invite, error } = await supabase
    .from('user_invite_tokens')
    .select('*')
    .eq('token_hash', tokenHash)
    .maybeSingle();

  if (error || !invite) {
    await supabase.from('security_audit_logs').insert({
      event_type: 'invite_accept_failed',
      event_category: 'authentication',
      success: false,
      failure_reason: 'Invalid token',
    });

    return new Response(
      JSON.stringify({ error: 'Invalid or expired invite link' }),
      { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }

  // Check status
  if (invite.invite_status !== 'pending') {
    return new Response(
      JSON.stringify({ error: `This invite has already been ${invite.invite_status}` }),
      { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }

  // Check expiry
  if (new Date(invite.expires_at) < new Date()) {
    await supabase.from('user_invite_tokens')
      .update({ invite_status: 'expired' })
      .eq('id', invite.id);

    return new Response(
      JSON.stringify({ error: 'This invite has expired. Please request a new one.' }),
      { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }

  // Get metadata from queued email for additional user info
  const { data: queuedEmail } = await supabase
    .from('email_queue')
    .select('metadata, recipient_name')
    .eq('metadata->invite_token_id', invite.id)
    .order('created_at', { ascending: false })
    .limit(1)
    .maybeSingle();

  const metadata = queuedEmail?.metadata || {};
  const fullName = queuedEmail?.recipient_name || invite.email.split('@')[0];

  // Create user
  const { data: authData, error: createError } = await supabase.auth.admin.createUser({
    email: invite.email,
    password,
    email_confirm: true,
    user_metadata: {
      full_name: fullName,
      role: metadata.role || 'sales_executive',
    },
  });

  if (createError) {
    console.error('User creation error:', createError);
    return new Response(
      JSON.stringify({ error: createError.message }),
      { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }

  const newUserId = authData.user.id;
  const inviteTenantId: string | null = invite.tenant_id ?? null;

  // Update profile — assign invitee to the inviting tenant.
  const profilePatch: Record<string, any> = {
    is_active: true,
    user_status: 'active',
    pod: metadata.pod,
    reports_to: metadata.reports_to,
    primary_team_id: metadata.primary_team_id,
  };
  if (inviteTenantId) profilePatch.tenant_id = inviteTenantId;
  await supabase.from('profiles').update(profilePatch).eq('id', newUserId);

  // Update role — stamp same tenant so tenant_isolation_clamp RLS lets the
  // user read their role row on first login.
  const rolePatch: Record<string, any> = { role: metadata.role || 'sales_executive' };
  if (inviteTenantId) rolePatch.tenant_id = inviteTenantId;
  await supabase.from('user_roles').update(rolePatch).eq('user_id', newUserId);

  // Ensure tenant membership exists for the new user.
  if (inviteTenantId) {
    await supabase.from('tenant_memberships').insert({
      tenant_id: inviteTenantId,
      user_id: newUserId,
      is_owner: false,
      is_active: true,
    });
  }

  // Mark invite as accepted
  await supabase.from('user_invite_tokens').update({
    invite_status: 'accepted',
    accepted_at: new Date().toISOString(),
    user_id: newUserId,
  }).eq('id', invite.id);

  // Log audit
  await supabase.from('security_audit_logs').insert({
    event_type: 'invite_accepted',
    event_category: 'authentication',
    user_id: newUserId,
    user_email: invite.email,
    success: true,
  });

  await supabase.from('audit_logs').insert({
    user_id: newUserId,
    action: 'INVITE_ACCEPTED',
    entity_type: 'user',
    entity_id: newUserId,
    new_values: { email: invite.email, role: metadata.role },
  });

  return new Response(
    JSON.stringify({ success: true, message: 'Account created successfully. You can now log in.' }),
    { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
  );
}

async function handleRevokeInvite(supabase: any, payload: any) {
  const { invite_token_id } = payload;

  if (!invite_token_id) {
    return new Response(
      JSON.stringify({ error: 'Invite ID required' }),
      { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }

  const { error } = await supabase
    .from('user_invite_tokens')
    .update({ invite_status: 'revoked' })
    .eq('id', invite_token_id)
    .eq('invite_status', 'pending');

  if (error) {
    return new Response(
      JSON.stringify({ error: 'Failed to revoke invite' }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }

  return new Response(
    JSON.stringify({ success: true }),
    { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
  );
}

async function handleGetStatus(supabase: any, payload: any) {
  const { email } = payload;

  const { data: invites, error } = await supabase
    .from('user_invite_tokens')
    .select('id, email, invite_status, expires_at, resent_count, created_at, accepted_at')
    .eq('email', email?.toLowerCase())
    .order('created_at', { ascending: false });

  if (error) {
    return new Response(
      JSON.stringify({ error: 'Failed to fetch invite status' }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }

  return new Response(
    JSON.stringify({ invites: invites || [] }),
    { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
  );
}
