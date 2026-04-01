import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version',
};

const SMTP_STEP_TIMEOUT_MS = 8000;
const encoder = new TextEncoder();
const decoder = new TextDecoder();

type SmtpEncryption = 'ssl' | 'tls' | 'none';

interface SmtpConfig {
  host: string; port: number; encryption: SmtpEncryption;
  username: string; password: string; from_name: string; from_email: string;
}

interface SmtpSocket { conn: Deno.Conn; buffer: string; }

const withTimeout = async <T>(p: Promise<T>, ms: number, label: string): Promise<T> => {
  let tid: number | undefined;
  const tp = new Promise<T>((_, rej) => { tid = setTimeout(() => rej(new Error(`${label} timed out`)), ms); });
  try { return await Promise.race([p, tp]); } finally { if (tid !== undefined) clearTimeout(tid); }
};

async function connectSmtp(c: SmtpConfig): Promise<SmtpSocket> {
  const conn = c.encryption === 'ssl'
    ? await withTimeout(Deno.connectTls({ hostname: c.host, port: c.port }), SMTP_STEP_TIMEOUT_MS, 'SSL')
    : await withTimeout(Deno.connect({ hostname: c.host, port: c.port }), SMTP_STEP_TIMEOUT_MS, 'connect');
  return { conn, buffer: '' };
}

async function writeCmd(s: SmtpSocket, cmd: string) {
  await withTimeout(s.conn.write(encoder.encode(`${cmd}\r\n`)), SMTP_STEP_TIMEOUT_MS, cmd.split(' ')[0]);
}

async function readResp(s: SmtpSocket) {
  const chunk = new Uint8Array(1024);
  while (true) {
    if (s.buffer.indexOf('\n') >= 0) {
      const lines: string[] = [];
      while (true) {
        const idx = s.buffer.indexOf('\n');
        if (idx < 0) break;
        const raw = s.buffer.slice(0, idx).replace(/\r$/, '');
        s.buffer = s.buffer.slice(idx + 1);
        if (!raw) continue;
        lines.push(raw);
        if (raw.length >= 4 && raw[3] !== '-') {
          return { code: Number(raw.slice(0, 3)), lines };
        }
      }
    }
    const n = await withTimeout(s.conn.read(chunk), SMTP_STEP_TIMEOUT_MS, 'read');
    if (n === null) throw new Error('Connection closed');
    s.buffer += decoder.decode(chunk.subarray(0, n), { stream: true });
  }
}

function assertCode(r: { code: number; lines: string[] }, codes: number[], msg: string) {
  if (!codes.includes(r.code)) throw new Error(`${msg}: ${r.lines.join(' | ')}`);
}

async function sendSmtp(config: SmtpConfig, to: string, subject: string, html: string) {
  let socket: SmtpSocket | null = null;
  try {
    socket = await connectSmtp(config);
    assertCode(await readResp(socket), [220], 'Greeting failed');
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
      assertCode(ehlo, [250], 'EHLO failed');
    }

    if (config.username) {
      await writeCmd(socket, 'AUTH LOGIN');
      assertCode(await readResp(socket), [334], 'AUTH failed');
      await writeCmd(socket, btoa(config.username));
      assertCode(await readResp(socket), [334], 'User rejected');
      await writeCmd(socket, btoa(config.password));
      assertCode(await readResp(socket), [235], 'Pass rejected');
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
    assertCode(await readResp(socket), [250], 'Delivery failed');
    try { await writeCmd(socket, 'QUIT'); } catch { /* */ }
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
      host: s.host || s.smtp_host || '', port: Number(s.port || s.smtp_port) || 587,
      encryption: (s.encryption || s.smtp_encryption || 'tls') as SmtpEncryption,
      username: s.username || s.smtp_username || '',
      password: s.password || s.smtp_password || s.smtp_password_encrypted || '',
      from_name: s.from_name || s.smtp_from_name || 'CRM System',
      from_email: s.from_email || '',
    };
  }

  const { data: tenantInt } = await supabase
    .from('tenant_integrations')
    .select('credentials, integration:integrations_master(auth_type, name)')
    .eq('is_enabled', true).eq('connection_status', 'connected')
    .order('updated_at', { ascending: false });

  const smtp = (tenantInt || []).find((r: any) => {
    const int = Array.isArray(r.integration) ? r.integration[0] : r.integration;
    return int?.auth_type === 'smtp' || int?.name?.toLowerCase?.().includes('smtp');
  }) as any;

  if (smtp?.credentials?.host || smtp?.credentials?.smtp_host) {
    const c = smtp.credentials;
    return {
      host: c.smtp_host || c.host, port: Number(c.smtp_port || c.port) || 587,
      encryption: (c.smtp_encryption || c.encryption || 'tls') as SmtpEncryption,
      username: c.smtp_username || c.username || '',
      password: c.smtp_password || c.smtp_password_encrypted || c.password || '',
      from_name: c.smtp_from_name || c.from_name || 'CRM System',
      from_email: c.from_email || '',
    };
  }
  return null;
}

function generateWelcomeHtml(userName: string, companyName: string, loginUrl: string, brandColor: string) {
  return `
<!DOCTYPE html>
<html lang="en">
<head><meta charset="UTF-8"><meta name="viewport" content="width=device-width, initial-scale=1.0"></head>
<body style="margin:0;padding:0;background-color:#f4f6f9;font-family:Arial,sans-serif;">
<div style="max-width:600px;margin:0 auto;background:#ffffff;border-radius:12px;overflow:hidden;margin-top:40px;margin-bottom:40px;box-shadow:0 4px 24px rgba(0,0,0,0.08);">
  <div style="background:${brandColor};padding:32px 40px;text-align:center;">
    <h1 style="color:#ffffff;margin:0;font-size:28px;">Welcome to ${companyName}! 🎉</h1>
  </div>
  <div style="padding:40px;">
    <p style="font-size:16px;color:#1e293b;margin:0 0 16px;">Hello <strong>${userName}</strong>,</p>
    <p style="font-size:14px;color:#475569;line-height:1.6;margin:0 0 24px;">
      Your account has been set up and you're all ready to go! Here's what you can do:
    </p>
    <div style="background:#f8fafc;border-radius:8px;padding:20px;margin:0 0 24px;">
      <table style="width:100%;border-collapse:collapse;">
        <tr><td style="padding:8px 0;font-size:14px;color:#334155;">✅ <strong>Manage Leads & Deals</strong></td></tr>
        <tr><td style="padding:8px 0;font-size:14px;color:#334155;">📋 <strong>Track Tasks & Activities</strong></td></tr>
        <tr><td style="padding:8px 0;font-size:14px;color:#334155;">📊 <strong>View Reports & Analytics</strong></td></tr>
        <tr><td style="padding:8px 0;font-size:14px;color:#334155;">🤖 <strong>AI-Powered Insights</strong></td></tr>
        <tr><td style="padding:8px 0;font-size:14px;color:#334155;">📧 <strong>Email & WhatsApp Notifications</strong></td></tr>
      </table>
    </div>
    <div style="text-align:center;margin:32px 0;">
      <a href="${loginUrl}" style="display:inline-block;background:${brandColor};color:#ffffff;padding:14px 32px;text-decoration:none;border-radius:8px;font-weight:600;font-size:15px;">
        Get Started →
      </a>
    </div>
    <p style="font-size:13px;color:#94a3b8;margin:0;text-align:center;">
      If you have questions, reach out to your administrator or reply to this email.
    </p>
  </div>
  <div style="background:#f8fafc;padding:20px 40px;text-align:center;border-top:1px solid #e2e8f0;">
    <p style="font-size:12px;color:#94a3b8;margin:0;">
      © ${new Date().getFullYear()} ${companyName}. All rights reserved.
    </p>
  </div>
</div>
</body>
</html>`;
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const serviceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    const supabase = createClient(supabaseUrl, serviceKey, {
      auth: { autoRefreshToken: false, persistSession: false },
    });

    const { action, tenant_id, user_id, user_email, user_name } = await req.json();

    // Get SMTP config
    const smtpConfig = await resolveSmtpConfig(supabase);
    if (!smtpConfig?.host) {
      return new Response(
        JSON.stringify({ success: false, error: 'No SMTP configuration found. Configure SMTP in Integration Center.' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } },
      );
    }

    // Get company name
    const { data: orgSettings } = await supabase
      .from('organization_settings')
      .select('setting_value')
      .eq('setting_key', 'company_name')
      .maybeSingle();

    const { data: orgBrand } = await supabase
      .from('organization_settings')
      .select('setting_value')
      .eq('setting_key', 'brand_color')
      .maybeSingle();

    const companyName = orgSettings?.setting_value || 'Cybaem Nova';
    const brandColor = orgBrand?.setting_value || '#4F46E5';
    const loginUrl = supabaseUrl.replace('.supabase.co', '.lovable.app');

    if (action === 'send_all') {
      // Send welcome email to all tenant users
      if (!tenant_id) {
        return new Response(
          JSON.stringify({ success: false, error: 'tenant_id required' }),
          { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } },
        );
      }

      const { data: users, error: usersErr } = await supabase
        .from('profiles')
        .select('id, email, full_name')
        .eq('tenant_id', tenant_id)
        .eq('is_active', true);

      if (usersErr) throw usersErr;

      const results: { sent: string[]; failed: string[] } = { sent: [], failed: [] };

      for (const u of (users || [])) {
        if (!u.email) continue;
        try {
          const html = generateWelcomeHtml(u.full_name || 'Team Member', companyName, loginUrl, brandColor);
          await sendSmtp(smtpConfig, u.email, `Welcome to ${companyName}! 🎉`, html);
          results.sent.push(u.email);
          console.log(`Welcome email sent to: ${u.email}`);

          // Log to email_logs
          try {
            await supabase.from('email_logs').insert({
              sender_email: smtpConfig.from_email || smtpConfig.username,
              recipient_email: u.email,
              subject: `Welcome to ${companyName}! 🎉`,
              body_preview: 'Welcome email',
              email_type: 'welcome',
              direction: 'outgoing',
              status: 'sent',
              sent_at: new Date().toISOString(),
            });
          } catch { /* ignore logging errors */ }

          // Small delay between emails to avoid rate limiting
          await new Promise(r => setTimeout(r, 500));
        } catch (err) {
          console.error(`Failed to send welcome to ${u.email}:`, err);
          results.failed.push(u.email);
        }
      }

      return new Response(
        JSON.stringify({ success: true, message: `Welcome emails: ${results.sent.length} sent, ${results.failed.length} failed`, results }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' } },
      );
    }

    if (action === 'send_single') {
      if (!user_email) {
        return new Response(
          JSON.stringify({ success: false, error: 'user_email required' }),
          { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } },
        );
      }

      const html = generateWelcomeHtml(user_name || 'Team Member', companyName, loginUrl, brandColor);
      await sendSmtp(smtpConfig, user_email, `Welcome to ${companyName}! 🎉`, html);

      try {
        await supabase.from('email_logs').insert({
          sender_email: smtpConfig.from_email || smtpConfig.username,
          recipient_email: user_email,
          subject: `Welcome to ${companyName}! 🎉`,
          body_preview: 'Welcome email',
          email_type: 'welcome',
          direction: 'outgoing',
          status: 'sent',
          sent_at: new Date().toISOString(),
        });
      } catch { /* ignore logging errors */ }

      return new Response(
        JSON.stringify({ success: true, message: `Welcome email sent to ${user_email}` }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' } },
      );
    }

    return new Response(
      JSON.stringify({ success: false, error: 'Invalid action. Use send_all or send_single' }),
      { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } },
    );
  } catch (error: unknown) {
    console.error('Welcome email error:', error);
    const message = error instanceof Error ? error.message : 'Unknown error';
    return new Response(
      JSON.stringify({ success: false, error: message }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } },
    );
  }
});
