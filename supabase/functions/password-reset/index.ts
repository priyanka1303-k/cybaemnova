import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const SMTP_STEP_TIMEOUT_MS = 8000;
const encoder = new TextEncoder();
const decoder = new TextDecoder();

type SmtpEncryption = 'ssl' | 'tls' | 'none';

interface SmtpConfig {
  host: string;
  port: number;
  encryption: SmtpEncryption;
  username: string;
  password: string;
  from_name: string;
  from_email: string;
}

interface SmtpSocket {
  conn: Deno.Conn;
  buffer: string;
}

const withTimeout = async <T>(promise: Promise<T>, ms: number, label: string): Promise<T> => {
  let timeoutId: number | undefined;
  const timeoutPromise = new Promise<T>((_, reject) => {
    timeoutId = setTimeout(() => reject(new Error(`${label} timed out after ${Math.ceil(ms / 1000)}s`)), ms);
  });
  try { return await Promise.race([promise, timeoutPromise]); } finally { if (timeoutId !== undefined) clearTimeout(timeoutId); }
};

async function connectSmtpSocket(config: SmtpConfig): Promise<SmtpSocket> {
  const conn = config.encryption === 'ssl'
    ? await withTimeout(Deno.connectTls({ hostname: config.host, port: config.port }), SMTP_STEP_TIMEOUT_MS, 'SMTP SSL')
    : await withTimeout(Deno.connect({ hostname: config.host, port: config.port }), SMTP_STEP_TIMEOUT_MS, 'SMTP connect');
  return { conn, buffer: '' };
}

async function writeCmd(socket: SmtpSocket, cmd: string) {
  await withTimeout(socket.conn.write(encoder.encode(`${cmd}\r\n`)), SMTP_STEP_TIMEOUT_MS, `SMTP ${cmd.split(' ')[0]}`);
}

async function readResp(socket: SmtpSocket) {
  const chunk = new Uint8Array(1024);
  while (true) {
    const nl = socket.buffer.indexOf('\n');
    if (nl >= 0) {
      const lines: string[] = [];
      while (true) {
        const idx = socket.buffer.indexOf('\n');
        if (idx < 0) break;
        const raw = socket.buffer.slice(0, idx).replace(/\r$/, '');
        socket.buffer = socket.buffer.slice(idx + 1);
        if (!raw) continue;
        lines.push(raw);
        if (raw.length >= 4 && raw[3] !== '-') {
          const code = Number(raw.slice(0, 3));
          if (!Number.isFinite(code)) throw new Error(`Invalid SMTP: ${raw}`);
          return { code, lines };
        }
      }
    }
    const n = await withTimeout(socket.conn.read(chunk), SMTP_STEP_TIMEOUT_MS, 'SMTP read');
    if (n === null) throw new Error('SMTP server closed connection');
    socket.buffer += decoder.decode(chunk.subarray(0, n), { stream: true });
  }
}

function assertCode(resp: { code: number; lines: string[] }, codes: number[], msg: string) {
  if (!codes.includes(resp.code)) throw new Error(`${msg}: ${resp.lines.join(' | ')}`);
}

async function sendSmtpEmailDirect(config: SmtpConfig, to: string, subject: string, html: string) {
  let socket: SmtpSocket | null = null;
  try {
    socket = await connectSmtpSocket(config);
    assertCode(await readResp(socket), [220], 'SMTP greeting failed');

    await writeCmd(socket, `EHLO ${config.host}`);
    let ehlo = await readResp(socket);
    assertCode(ehlo, [250], 'EHLO failed');

    if (config.encryption === 'tls') {
      await writeCmd(socket, 'STARTTLS');
      assertCode(await readResp(socket), [220], 'STARTTLS failed');
      socket = {
        conn: await withTimeout(Deno.startTls(socket.conn as Deno.TcpConn, { hostname: config.host }), SMTP_STEP_TIMEOUT_MS, 'TLS'),
        buffer: '',
      };
      await writeCmd(socket, `EHLO ${config.host}`);
      ehlo = await readResp(socket);
      assertCode(ehlo, [250], 'EHLO after TLS failed');
    }

    if (config.username) {
      await writeCmd(socket, 'AUTH LOGIN');
      assertCode(await readResp(socket), [334], 'AUTH failed');
      await writeCmd(socket, btoa(config.username));
      assertCode(await readResp(socket), [334], 'Username rejected');
      await writeCmd(socket, btoa(config.password));
      assertCode(await readResp(socket), [235], 'Password rejected');
    }

    const fromAddr = config.from_email || config.username;
    await writeCmd(socket, `MAIL FROM:<${fromAddr}>`);
    assertCode(await readResp(socket), [250], 'MAIL FROM rejected');

    await writeCmd(socket, `RCPT TO:<${to}>`);
    assertCode(await readResp(socket), [250, 251], 'RCPT TO rejected');

    await writeCmd(socket, 'DATA');
    assertCode(await readResp(socket), [354], 'DATA rejected');

    const fromHeader = config.from_name ? `"${config.from_name}" <${fromAddr}>` : fromAddr;
    const boundary = `----=_Part_${Date.now()}`;
    const msg = [
      `From: ${fromHeader}`, `To: ${to}`, `Subject: ${subject}`,
      `MIME-Version: 1.0`, `Content-Type: multipart/alternative; boundary="${boundary}"`,
      `Date: ${new Date().toUTCString()}`,
      `Message-ID: <${Date.now()}.${Math.random().toString(36).slice(2)}@${config.host}>`,
      '', `--${boundary}`, `Content-Type: text/html; charset=UTF-8`, `Content-Transfer-Encoding: 7bit`,
      '', html, '', `--${boundary}--`, '.',
    ].join('\r\n');

    await socket.conn.write(encoder.encode(msg + '\r\n'));
    assertCode(await readResp(socket), [250], 'Message delivery failed');
    try { await writeCmd(socket, 'QUIT'); } catch { /* */ }
    return true;
  } finally {
    try { socket?.conn.close(); } catch { /* */ }
  }
}

async function resolveSmtpConfig(supabase: any): Promise<SmtpConfig | null> {
  const { data: settings } = await supabase
    .from('integration_settings')
    .select('*')
    .eq('integration_name', 'smtp')
    .eq('is_enabled', true)
    .maybeSingle();

  if (settings?.settings) {
    const s = settings.settings as any;
    return {
      host: s.host || s.smtp_host || '',
      port: Number(s.port || s.smtp_port) || 587,
      encryption: (s.encryption || s.smtp_encryption || 'tls') as SmtpEncryption,
      username: s.username || s.smtp_username || '',
      password: s.password || s.smtp_password || s.smtp_password_encrypted || '',
      from_name: s.from_name || s.smtp_from_name || 'CRM System',
      from_email: s.from_email || '',
    };
  }

  // Try tenant_integrations
  const { data: tenantInt } = await supabase
    .from('tenant_integrations')
    .select('credentials, integration:integrations_master(auth_type, name)')
    .eq('is_enabled', true)
    .eq('connection_status', 'connected')
    .order('updated_at', { ascending: false });

  const smtp = (tenantInt || []).find((r: any) => {
    const int = Array.isArray(r.integration) ? r.integration[0] : r.integration;
    return int?.auth_type === 'smtp' || int?.name?.toLowerCase?.().includes('smtp');
  }) as any;

  if (smtp?.credentials?.host || smtp?.credentials?.smtp_host) {
    const c = smtp.credentials;
    return {
      host: c.smtp_host || c.host,
      port: Number(c.smtp_port || c.port) || 587,
      encryption: (c.smtp_encryption || c.encryption || 'tls') as SmtpEncryption,
      username: c.smtp_username || c.username || '',
      password: c.smtp_password || c.smtp_password_encrypted || c.password || '',
      from_name: c.smtp_from_name || c.from_name || 'CRM System',
      from_email: c.from_email || '',
    };
  }

  return null;
}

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

  const companyName = orgSettings?.setting_value || 'Cybaem Nova';
  const resetUrl = `${Deno.env.get('SUPABASE_URL')?.replace('.supabase.co', '.lovable.app')}/reset-password?token=${rawToken}`;

  // Send email via SMTP
  const smtpConfig = await resolveSmtpConfig(supabase);
  
  const resetHtml = `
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
  `;

  if (smtpConfig && smtpConfig.host) {
    try {
      await sendSmtpEmailDirect(
        smtpConfig,
        normalizedEmail,
        `Password Reset Request - ${companyName}`,
        resetHtml,
      );
      console.log('Password reset email sent via SMTP to:', normalizedEmail);
    } catch (smtpErr) {
      console.error('SMTP send failed for password reset:', smtpErr);
      // Fallback: try via send-email edge function
      try {
        await supabase.functions.invoke('send-email', {
          body: {
            to: normalizedEmail,
            subject: `Password Reset Request - ${companyName}`,
            html: resetHtml,
            email_type: 'password_reset',
          },
        });
      } catch (fallbackErr) {
        console.error('Fallback email also failed:', fallbackErr);
      }
    }
  } else {
    // No SMTP config: use send-email edge function
    try {
      await supabase.functions.invoke('send-email', {
        body: {
          to: normalizedEmail,
          subject: `Password Reset Request - ${companyName}`,
          html: resetHtml,
          email_type: 'password_reset',
        },
      });
    } catch (emailErr) {
      console.error('Email send failed:', emailErr);
    }
  }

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
