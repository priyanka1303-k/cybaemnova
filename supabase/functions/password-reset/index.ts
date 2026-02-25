import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version',
};

interface ResetRequest {
  action: 'request' | 'verify' | 'reset' | 'admin_reset';
  email?: string;
  token?: string;
  password?: string;
  user_id?: string;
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

    const body = await req.json();
    const { action, email, token, password, user_id } = body as ResetRequest;
    const clientIp = req.headers.get('x-forwarded-for') || req.headers.get('x-real-ip') || 'unknown';

    switch (action) {
      case 'request':
        return await handleRequestReset(supabase, email, clientIp);
      case 'verify':
        return await handleVerifyToken(supabase, token);
      case 'reset':
        return await handleResetPassword(supabase, token, password, clientIp);
      case 'admin_reset': {
        // Admin-only: verify caller is admin/super_admin
        const authHeader = req.headers.get('Authorization');
        if (!authHeader?.startsWith('Bearer ')) {
          return new Response(JSON.stringify({ error: 'Forbidden' }), {
            status: 403, headers: { ...corsHeaders, 'Content-Type': 'application/json' },
          });
        }

        // Use anon-key client to validate caller's JWT
        const anonKey = Deno.env.get('SUPABASE_ANON_KEY')!;
        const callerClient = createClient(supabaseUrl, anonKey, {
          global: { headers: { Authorization: authHeader } },
        });

        const callerToken = authHeader.replace('Bearer ', '');
        const { data: claimsData, error: claimsError } = await callerClient.auth.getClaims(callerToken);

        if (claimsError || !claimsData?.claims?.sub) {
          console.error('JWT validation failed:', claimsError);
          return new Response(JSON.stringify({ error: 'Forbidden' }), {
            status: 403, headers: { ...corsHeaders, 'Content-Type': 'application/json' },
          });
        }

        const callerId = claimsData.claims.sub;
        const { data: roles } = await supabase.from('user_roles').select('role').eq('user_id', callerId);
        const callerRoles = roles?.map((r: any) => r.role) || [];

        if (!callerRoles.includes('admin') && !callerRoles.includes('super_admin') && !callerRoles.includes('founder')) {
          return new Response(JSON.stringify({ error: 'Forbidden' }), {
            status: 403, headers: { ...corsHeaders, 'Content-Type': 'application/json' },
          });
        }

        if (!user_id || !password || password.length < 8) {
          return new Response(JSON.stringify({ error: 'user_id and password (min 8 chars) required' }), {
            status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' },
          });
        }

        const { error: adminResetError } = await supabase.auth.admin.updateUserById(user_id, { password });
        if (adminResetError) {
          return new Response(JSON.stringify({ error: adminResetError.message }), {
            status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' },
          });
        }

        return new Response(JSON.stringify({ success: true }), {
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        });
      }
      default:
        return new Response(
          JSON.stringify({ error: 'Invalid action' }),
          { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
    }
  } catch (error: unknown) {
    console.error('Password reset error:', error);
    const message = error instanceof Error ? error.message : 'Unknown error';
    return new Response(
      JSON.stringify({ error: message }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});

async function handleRequestReset(supabase: any, email: string | undefined, clientIp: string) {
  // Always return success to not reveal if email exists (security best practice)
  const successResponse = new Response(
    JSON.stringify({ 
      success: true, 
      message: 'If an account exists with this email, you will receive a password reset link.' 
    }),
    { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
  );

  if (!email) {
    return successResponse;
  }

  const normalizedEmail = email.toLowerCase().trim();

  // Rate limiting check
  const { data: rateLimitOk } = await supabase.rpc('check_rate_limit_v2', {
    p_identifier: normalizedEmail,
    p_action_type: 'password_reset',
    p_max_requests: 3,
    p_window_seconds: 3600, // 3 requests per hour
  });

  if (!rateLimitOk) {
    // Log but still return success (don't reveal rate limiting)
    await supabase.from('security_audit_logs').insert({
      event_type: 'password_reset_rate_limited',
      event_category: 'authentication',
      user_email: normalizedEmail,
      ip_address: clientIp,
      success: false,
      failure_reason: 'Rate limit exceeded',
    });
    return successResponse;
  }

  // Check if user exists
  const { data: user } = await supabase
    .from('profiles')
    .select('id, email, full_name')
    .eq('email', normalizedEmail)
    .maybeSingle();

  if (!user) {
    // Log but return success
    await supabase.from('security_audit_logs').insert({
      event_type: 'password_reset_unknown_email',
      event_category: 'authentication',
      user_email: normalizedEmail,
      ip_address: clientIp,
      success: false,
      failure_reason: 'Email not found',
    });
    return successResponse;
  }

  // Invalidate any existing tokens for this user
  await supabase
    .from('password_reset_tokens')
    .update({ is_used: true })
    .eq('email', normalizedEmail)
    .eq('is_used', false);

  // Generate new token
  const rawToken = generateToken();
  const tokenHash = await hashToken(rawToken);
  const expiresAt = new Date(Date.now() + 15 * 60 * 1000); // 15 minutes

  // Create reset token
  const { error: tokenError } = await supabase
    .from('password_reset_tokens')
    .insert({
      user_id: user.id,
      email: normalizedEmail,
      token_hash: tokenHash,
      expires_at: expiresAt.toISOString(),
      request_ip: clientIp,
    });

  if (tokenError) {
    console.error('Failed to create reset token:', tokenError);
    return successResponse;
  }

  // Get company name
  const { data: orgSettings } = await supabase
    .from('organization_settings')
    .select('setting_value')
    .eq('setting_key', 'company_name')
    .maybeSingle();

  const companyName = orgSettings?.setting_value || 'Cybaem Tech';
  const resetUrl = `${Deno.env.get('SUPABASE_URL')?.replace('.supabase.co', '.lovable.app')}/reset-password?token=${rawToken}`;

  // Queue email
  await supabase.from('email_queue').insert({
    email_type: 'password_reset',
    recipient_email: normalizedEmail,
    recipient_name: user.full_name,
    subject: `Password Reset Request - ${companyName}`,
    html_body: `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
        <h1 style="color: #1a1a2e;">Password Reset Request</h1>
        <p>Hello ${user.full_name || 'there'},</p>
        <p>We received a request to reset your password for your ${companyName} account.</p>
        <p style="margin: 30px 0;">
          <a href="${resetUrl}" style="background-color: #4F46E5; color: white; padding: 12px 24px; text-decoration: none; border-radius: 6px; display: inline-block;">
            Reset Password
          </a>
        </p>
        <p><strong>This link expires in 15 minutes.</strong></p>
        <p>If you didn't request this, you can safely ignore this email. Your password will remain unchanged.</p>
        <hr style="margin: 30px 0; border: none; border-top: 1px solid #eee;">
        <p style="color: #666; font-size: 12px;">
          For security, this request was received from IP: ${clientIp}
        </p>
      </div>
    `,
    priority: 1, // High priority
  });

  // Log success
  await supabase.from('security_audit_logs').insert({
    event_type: 'password_reset_requested',
    event_category: 'authentication',
    user_id: user.id,
    user_email: normalizedEmail,
    ip_address: clientIp,
    success: true,
  });

  return successResponse;
}

async function handleVerifyToken(supabase: any, token: string | undefined) {
  if (!token) {
    return new Response(
      JSON.stringify({ valid: false, error: 'Token required' }),
      { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }

  const tokenHash = await hashToken(token);

  const { data: resetToken, error } = await supabase
    .from('password_reset_tokens')
    .select('id, email, expires_at, is_used')
    .eq('token_hash', tokenHash)
    .maybeSingle();

  if (error || !resetToken) {
    return new Response(
      JSON.stringify({ valid: false, error: 'Invalid token' }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }

  if (resetToken.is_used) {
    return new Response(
      JSON.stringify({ valid: false, error: 'This reset link has already been used' }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }

  if (new Date(resetToken.expires_at) < new Date()) {
    return new Response(
      JSON.stringify({ valid: false, error: 'This reset link has expired' }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }

  return new Response(
    JSON.stringify({ valid: true, email: resetToken.email }),
    { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
  );
}

async function handleResetPassword(supabase: any, token: string | undefined, password: string | undefined, clientIp: string) {
  if (!token || !password) {
    return new Response(
      JSON.stringify({ error: 'Token and password are required' }),
      { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }

  // Validate password strength
  if (password.length < 8) {
    return new Response(
      JSON.stringify({ error: 'Password must be at least 8 characters' }),
      { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }

  const hasUppercase = /[A-Z]/.test(password);
  const hasLowercase = /[a-z]/.test(password);
  const hasNumber = /[0-9]/.test(password);
  const hasSpecial = /[!@#$%^&*()_+\-=\[\]{};':"\\|,.<>\/?]/.test(password);

  if (!hasUppercase || !hasLowercase || !hasNumber || !hasSpecial) {
    return new Response(
      JSON.stringify({ error: 'Password must contain uppercase, lowercase, number, and special character' }),
      { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }

  const tokenHash = await hashToken(token);

  // Find and validate token
  const { data: resetToken, error } = await supabase
    .from('password_reset_tokens')
    .select('id, user_id, email, expires_at, is_used')
    .eq('token_hash', tokenHash)
    .maybeSingle();

  if (error || !resetToken) {
    await supabase.from('security_audit_logs').insert({
      event_type: 'password_reset_invalid_token',
      event_category: 'authentication',
      ip_address: clientIp,
      success: false,
      failure_reason: 'Invalid token',
    });

    return new Response(
      JSON.stringify({ error: 'Invalid or expired reset link' }),
      { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }

  if (resetToken.is_used) {
    return new Response(
      JSON.stringify({ error: 'This reset link has already been used' }),
      { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }

  if (new Date(resetToken.expires_at) < new Date()) {
    return new Response(
      JSON.stringify({ error: 'This reset link has expired. Please request a new one.' }),
      { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }

  // Update password
  const { error: updateError } = await supabase.auth.admin.updateUserById(
    resetToken.user_id,
    { password }
  );

  if (updateError) {
    console.error('Password update error:', updateError);
    return new Response(
      JSON.stringify({ error: 'Failed to update password' }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }

  // Mark token as used
  await supabase
    .from('password_reset_tokens')
    .update({ is_used: true, used_at: new Date().toISOString() })
    .eq('id', resetToken.id);

  // Invalidate all active sessions for the user
  try {
    await supabase.auth.admin.signOut(resetToken.user_id, 'global');
  } catch (signOutErr) {
    console.warn('Session invalidation warning:', signOutErr);
  }

  // Log success
  await supabase.from('security_audit_logs').insert({
    event_type: 'password_reset_completed',
    event_category: 'authentication',
    user_id: resetToken.user_id,
    user_email: resetToken.email,
    ip_address: clientIp,
    success: true,
  });

  await supabase.from('audit_logs').insert({
    user_id: resetToken.user_id,
    action: 'PASSWORD_RESET',
    entity_type: 'user',
    entity_id: resetToken.user_id,
    new_values: { reset_completed: true },
  });

  return new Response(
    JSON.stringify({ success: true, message: 'Password has been reset successfully. You can now log in.' }),
    { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
  );
}
