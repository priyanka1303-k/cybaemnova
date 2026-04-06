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
        if (raw.length >= 4 && raw[3] !== '-') return { code: Number(raw.slice(0, 3)), lines };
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
    assertCode(await readResp(socket), [220], 'Greeting');
    await writeCmd(socket, `EHLO ${config.host}`);
    assertCode(await readResp(socket), [250], 'EHLO');
    if (config.encryption === 'tls') {
      await writeCmd(socket, 'STARTTLS');
      assertCode(await readResp(socket), [220], 'STARTTLS');
      socket = { conn: await withTimeout(Deno.startTls(socket.conn as Deno.TcpConn, { hostname: config.host }), SMTP_STEP_TIMEOUT_MS, 'TLS'), buffer: '' };
      await writeCmd(socket, `EHLO ${config.host}`);
      assertCode(await readResp(socket), [250], 'EHLO');
    }
    if (config.username) {
      await writeCmd(socket, 'AUTH LOGIN');
      assertCode(await readResp(socket), [334], 'AUTH');
      await writeCmd(socket, btoa(config.username));
      assertCode(await readResp(socket), [334], 'User');
      await writeCmd(socket, btoa(config.password));
      assertCode(await readResp(socket), [235], 'Pass');
    }
    // Office 365: MAIL FROM must match authenticated user to avoid SendAsDenied
    const envelopeFrom = config.username || config.from_email;
    const headerFromEmail = /office365|outlook|exchange/i.test(config.host) && config.username?.includes('@')
      ? config.username
      : (config.from_email || config.username);
    await writeCmd(socket, `MAIL FROM:<${envelopeFrom}>`);
    assertCode(await readResp(socket), [250], 'MAIL FROM');
    await writeCmd(socket, `RCPT TO:<${to}>`);
    assertCode(await readResp(socket), [250, 251], 'RCPT TO');
    await writeCmd(socket, 'DATA');
    assertCode(await readResp(socket), [354], 'DATA');
    const fromHeader = config.from_name ? `"${config.from_name}" <${headerFromEmail}>` : headerFromEmail;
    const boundary = `----=_Part_${Date.now()}`;
    const msg = [`From: ${fromHeader}`,`To: ${to}`,`Subject: ${subject}`,`MIME-Version: 1.0`,`Content-Type: multipart/alternative; boundary="${boundary}"`,`Date: ${new Date().toUTCString()}`,`Message-ID: <${Date.now()}.${Math.random().toString(36).slice(2)}@${config.host}>`,'',`--${boundary}`,`Content-Type: text/html; charset=UTF-8`,`Content-Transfer-Encoding: 7bit`,'',html,'',`--${boundary}--`,'.'].join('\r\n');
    await socket.conn.write(encoder.encode(msg + '\r\n'));
    assertCode(await readResp(socket), [250], 'Delivery');
    try { await writeCmd(socket, 'QUIT'); } catch { /* */ }
  } finally { try { socket?.conn.close(); } catch { /* */ } }
}

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

async function sendSmtpWithRetry(config: SmtpConfig, to: string, subject: string, html: string, maxRetries = 3) {
  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    try {
      await sendSmtp(config, to, subject, html);
      return;
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      const isRateLimit = /4\.3\.2|concurrent|throttl|too many/i.test(msg);
      if (isRateLimit && attempt < maxRetries) {
        const delayMs = (attempt + 1) * 3000 + Math.random() * 2000;
        console.warn(`SMTP rate limited (attempt ${attempt + 1}/${maxRetries + 1}), retrying in ${Math.round(delayMs)}ms`);
        await sleep(delayMs);
        continue;
      }
      throw err;
    }
  }
}

async function resolveSmtpConfig(supabase: any): Promise<SmtpConfig | null> {
  const { data: settings } = await supabase.from('integration_settings').select('*').eq('integration_name', 'smtp').eq('is_enabled', true).maybeSingle();
  if (settings?.settings) {
    const s = settings.settings as any;
    return { host: s.host||s.smtp_host||'', port: Number(s.port||s.smtp_port)||587, encryption: (s.encryption||s.smtp_encryption||'tls') as SmtpEncryption, username: s.username||s.smtp_username||'', password: s.password||s.smtp_password||s.smtp_password_encrypted||'', from_name: s.from_name||s.smtp_from_name||'CRM System', from_email: s.from_email||'' };
  }
  const { data: ti } = await supabase.from('tenant_integrations').select('credentials, integration:integrations_master(auth_type, name)').eq('is_enabled', true).eq('connection_status', 'connected').order('updated_at', { ascending: false });
  const smtp = (ti||[]).find((r:any)=>{const i=Array.isArray(r.integration)?r.integration[0]:r.integration;return i?.auth_type==='smtp'||i?.name?.toLowerCase?.().includes('smtp');}) as any;
  if (smtp?.credentials?.host||smtp?.credentials?.smtp_host) {
    const c=smtp.credentials;
    return { host: c.smtp_host||c.host, port: Number(c.smtp_port||c.port)||587, encryption: (c.smtp_encryption||c.encryption||'tls') as SmtpEncryption, username: c.smtp_username||c.username||'', password: c.smtp_password||c.smtp_password_encrypted||c.password||'', from_name: c.smtp_from_name||c.from_name||'CRM System', from_email: c.from_email||'' };
  }
  return null;
}

interface NotificationRequest {
  event_type: string;
  user_id: string;
  user_email: string;
  user_name?: string;
  title: string;
  message: string;
  module: string;
  entity_id?: string;
  entity_type?: string;
  details?: Record<string, string>;
  priority?: string;
}

function getModuleColor(module: string): string {
  const colors: Record<string, string> = { sales: '#3b82f6', leads: '#3b82f6', deals: '#8b5cf6', purchase: '#f59e0b', hr: '#10b981', proposals: '#6366f1', tasks: '#ef4444', delivery: '#06b6d4', finance: '#f97316', prospects: '#0ea5e9' };
  return colors[module.toLowerCase()] || '#3b82f6';
}

function getEventIcon(eventType: string): string {
  const icons: Record<string, string> = { lead_assigned: '👤', lead_updated: '✏️', lead_created: '🆕', deal_updated: '📊', deal_closed: '🎉', deal_stage_changed: '📈', task_assigned: '📋', task_due: '⏰', task_completed: '✅', prospect_found: '🔍', activity_logged: '📝', sla_warning: '⚠️', reminder: '🔔' };
  return icons[eventType] || '📧';
}

function generateNotificationHtml(data: NotificationRequest, companyName: string, brandColor: string): string {
  const moduleColor = getModuleColor(data.module);
  const icon = getEventIcon(data.event_type);
  const detailsHtml = data.details ? Object.entries(data.details).map(([k,v]) => `<tr><td style="padding:8px 12px;color:#64748b;font-size:13px;border-bottom:1px solid #f1f5f9;width:140px;">${k}</td><td style="padding:8px 12px;color:#1e293b;font-size:13px;border-bottom:1px solid #f1f5f9;font-weight:500;">${v}</td></tr>`).join('') : '';

  return `<!DOCTYPE html><html lang="en"><head><meta charset="UTF-8"></head>
<body style="margin:0;padding:0;background:#f4f6f9;font-family:Arial,sans-serif;">
<div style="max-width:600px;margin:20px auto;background:#fff;border-radius:12px;overflow:hidden;box-shadow:0 2px 16px rgba(0,0,0,0.06);">
  <div style="background:${moduleColor};padding:24px 32px;display:flex;align-items:center;">
    <span style="font-size:28px;margin-right:12px;">${icon}</span>
    <div><h1 style="color:#fff;margin:0;font-size:20px;">${data.title}</h1>
    <p style="color:rgba(255,255,255,0.85);margin:4px 0 0;font-size:13px;">${data.module.charAt(0).toUpperCase() + data.module.slice(1)} Module</p></div>
  </div>
  <div style="padding:28px 32px;">
    <p style="font-size:15px;color:#1e293b;margin:0 0 16px;">Hello <strong>${data.user_name || 'there'}</strong>,</p>
    <p style="font-size:14px;color:#475569;line-height:1.6;margin:0 0 20px;">${data.message}</p>
    ${detailsHtml ? `<table style="width:100%;border-collapse:collapse;background:#f8fafc;border-radius:8px;overflow:hidden;margin:0 0 20px;">${detailsHtml}</table>` : ''}
    ${data.priority === 'high' ? '<div style="background:#fef2f2;border:1px solid #fecaca;border-radius:6px;padding:10px 14px;margin:0 0 16px;"><span style="color:#dc2626;font-weight:600;font-size:13px;">⚡ High Priority</span></div>' : ''}
  </div>
  <div style="background:#f8fafc;padding:16px 32px;border-top:1px solid #e2e8f0;text-align:center;">
    <p style="font-size:11px;color:#94a3b8;margin:0;">© ${new Date().getFullYear()} ${companyName}</p>
  </div>
</div></body></html>`;
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response(null, { headers: corsHeaders });

  try {
    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const serviceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    const supabase = createClient(supabaseUrl, serviceKey, { auth: { autoRefreshToken: false, persistSession: false } });

    const data: NotificationRequest = await req.json();

    if (!data.user_email || !data.title) {
      return new Response(JSON.stringify({ success: false, error: 'user_email and title required' }), { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } });
    }

    // Check user notification preferences
    const { data: pref } = await supabase.from('user_notification_preferences').select('email_enabled, is_mandatory').eq('user_id', data.user_id).eq('notification_type', data.event_type).maybeSingle();

    const emailEnabled = pref?.email_enabled ?? true;
    const isMandatory = pref?.is_mandatory ?? false;

    if (!emailEnabled && !isMandatory) {
      // Still create in-app notification
      await supabase.from('notifications').insert({
        user_id: data.user_id, title: data.title, message: data.message,
        notification_type: 'system' as any, module_source: data.module,
        related_entity_id: data.entity_id, related_entity_type: data.entity_type,
        priority: data.priority || 'normal',
      });

      return new Response(JSON.stringify({ success: true, email_sent: false, reason: 'email_disabled' }), { headers: { ...corsHeaders, 'Content-Type': 'application/json' } });
    }

    // Create in-app notification
    await supabase.from('notifications').insert({
      user_id: data.user_id, title: data.title, message: data.message,
      notification_type: 'system' as any, module_source: data.module,
      related_entity_id: data.entity_id, related_entity_type: data.entity_type,
      priority: data.priority || 'normal',
    });

    // Get company info
    const { data: org } = await supabase.from('organization_settings').select('setting_value').eq('setting_key', 'company_name').maybeSingle();
    const { data: brand } = await supabase.from('organization_settings').select('setting_value').eq('setting_key', 'brand_color').maybeSingle();
    const companyName = org?.setting_value || 'Cybaem Nova';
    const brandColor = brand?.setting_value || '#4F46E5';

    // Resolve SMTP and send
    const smtpConfig = await resolveSmtpConfig(supabase);
    if (!smtpConfig?.host) {
      console.warn('No SMTP config found - skipping email notification');
      return new Response(JSON.stringify({ success: true, email_sent: false, reason: 'no_smtp' }), { headers: { ...corsHeaders, 'Content-Type': 'application/json' } });
    }

    const subject = `🔔 ${data.title}`;
    const html = generateNotificationHtml(data, companyName, brandColor);

    await sendSmtpWithRetry(smtpConfig, data.user_email, subject, html);

    // Log email
    try {
      await supabase.from('email_logs').insert({
        sender_email: smtpConfig.from_email || smtpConfig.username,
        recipient_email: data.user_email,
        subject, body_preview: data.message.substring(0, 200),
        email_type: 'notification', direction: 'outgoing',
        status: 'sent', sent_at: new Date().toISOString(),
      });
    } catch { /* ignore logging errors */ }

    console.log(`Notification email sent to ${data.user_email}: ${data.title}`);

    return new Response(JSON.stringify({ success: true, email_sent: true }), { headers: { ...corsHeaders, 'Content-Type': 'application/json' } });
  } catch (error: unknown) {
    console.error('Notification email error:', error);
    const message = error instanceof Error ? error.message : 'Unknown error';
    return new Response(JSON.stringify({ success: false, error: message }), { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } });
  }
});
