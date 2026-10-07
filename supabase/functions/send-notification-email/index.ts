import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version',
};

interface NotificationRequest {
  event_type: string;
  user_id?: string;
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

const isNonEmptyString = (value: unknown): value is string =>
  typeof value === 'string' && value.trim().length > 0;

function parseNotificationRequest(body: unknown): NotificationRequest {
  if (!body || typeof body !== 'object') {
    throw new Error('Invalid request body');
  }

  const payload = body as Record<string, unknown>;
  const requiredFields = ['event_type', 'user_email', 'title', 'message', 'module'] as const;

  for (const field of requiredFields) {
    if (!isNonEmptyString(payload[field])) {
      throw new Error(`Missing required field: ${field}`);
    }
  }

  const details = payload.details && typeof payload.details === 'object' && !Array.isArray(payload.details)
    ? Object.fromEntries(
        Object.entries(payload.details as Record<string, unknown>).map(([key, value]) => [key, String(value ?? '')]),
      )
    : undefined;

  return {
    event_type: String(payload.event_type).trim(),
    user_id: isNonEmptyString(payload.user_id) ? String(payload.user_id).trim() : undefined,
    user_email: String(payload.user_email).trim(),
    user_name: isNonEmptyString(payload.user_name) ? String(payload.user_name).trim() : undefined,
    title: String(payload.title).trim(),
    message: String(payload.message).trim(),
    module: String(payload.module).trim(),
    entity_id: isNonEmptyString(payload.entity_id) ? String(payload.entity_id).trim() : undefined,
    entity_type: isNonEmptyString(payload.entity_type) ? String(payload.entity_type).trim() : undefined,
    details,
    priority: isNonEmptyString(payload.priority) ? String(payload.priority).trim() : 'normal',
  };
}

function getModuleColor(module: string): string {
  const colors: Record<string, string> = {
    sales: '#3b82f6',
    leads: '#3b82f6',
    deals: '#8b5cf6',
    purchase: '#f59e0b',
    hr: '#10b981',
    proposals: '#6366f1',
    tasks: '#ef4444',
    delivery: '#06b6d4',
    finance: '#f97316',
    prospects: '#0ea5e9',
  };

  return colors[module.toLowerCase()] || '#3b82f6';
}

function getEventIcon(eventType: string): string {
  const icons: Record<string, string> = {
    lead_assigned: '👤',
    lead_updated: '✏️',
    lead_created: '🆕',
    deal_updated: '📊',
    deal_closed: '🎉',
    deal_stage_changed: '📈',
    task_assigned: '📋',
    task_due: '⏰',
    task_completed: '✅',
    prospect_found: '🔍',
    activity_logged: '📝',
    sla_warning: '⚠️',
    reminder: '🔔',
  };

  return icons[eventType] || '📧';
}

function generateNotificationHtml(data: NotificationRequest, companyName: string, brandColor: string): string {
  const moduleColor = getModuleColor(data.module);
  const icon = getEventIcon(data.event_type);
  const detailsHtml = data.details
    ? Object.entries(data.details)
        .map(
          ([key, value]) =>
            `<tr><td style="padding:8px 12px;color:#64748b;font-size:13px;border-bottom:1px solid #f1f5f9;width:140px;">${key}</td><td style="padding:8px 12px;color:#1e293b;font-size:13px;border-bottom:1px solid #f1f5f9;font-weight:500;">${value}</td></tr>`,
        )
        .join('')
    : '';

  return `<!DOCTYPE html><html lang="en"><head><meta charset="UTF-8"></head>
<body style="margin:0;padding:0;background:#f4f6f9;font-family:Arial,sans-serif;">
<div style="max-width:600px;margin:20px auto;background:#fff;border-radius:12px;overflow:hidden;box-shadow:0 2px 16px rgba(0,0,0,0.06);border-bottom:4px solid ${brandColor};">
  <div style="background:${moduleColor};padding:24px 32px;display:flex;align-items:center;">
    <span style="font-size:28px;margin-right:12px;">${icon}</span>
    <div><h1 style="color:#fff;margin:0;font-size:20px;">${data.title}</h1>
    <p style="color:rgba(255,255,255,0.85);margin:4px 0 0;font-size:13px;">${data.module.charAt(0).toUpperCase() + data.module.slice(1)} Module</p></div>
  </div>
  <div style="padding:28px 32px;">
    <p style="font-size:15px;color:#1e293b;margin:0 0 16px;">Hello <strong>${data.user_name || 'there'}</strong>,</p>
    <p style="font-size:14px;color:#475569;line-height:1.6;margin:0 0 20px;">${data.message}</p>
    ${detailsHtml ? `<table style="width:100%;border-collapse:collapse;background:#f8fafc;border-radius:8px;overflow:hidden;margin:0 0 20px;">${detailsHtml}</table>` : ''}
    ${data.priority?.toLowerCase() === 'high' ? '<div style="background:#fef2f2;border:1px solid #fecaca;border-radius:6px;padding:10px 14px;margin:0 0 16px;"><span style="color:#dc2626;font-weight:600;font-size:13px;">⚡ High Priority</span></div>' : ''}
  </div>
  <div style="background:#f8fafc;padding:16px 32px;border-top:1px solid #e2e8f0;text-align:center;">
    <p style="font-size:11px;color:#94a3b8;margin:0;">© ${new Date().getFullYear()} ${companyName}</p>
  </div>
</div></body></html>`;
}

function generateNotificationText(data: NotificationRequest): string {
  const detailLines = data.details
    ? Object.entries(data.details).map(([key, value]) => `${key}: ${value}`)
    : [];

  return [data.title, '', data.message, '', ...detailLines].filter(Boolean).join('\n');
}

function getQueuePriority(priority?: string): number {
  switch (priority?.toLowerCase()) {
    case 'high':
      return 1;
    case 'low':
      return 5;
    default:
      return 3;
  }
}

function normalizeNotificationType(eventType: string): string {
  const allowedTypes = new Set([
    'deal_closed',
    'payment_received',
    'website_live',
    'sla_warning',
    'sla_breach',
    'wrong_commitment',
    'target_met',
    'task_assigned',
    'task_updated',
    'task_overdue',
    'task_comment',
    'task_deadline',
    'lead_assigned',
    'deal_updated',
    'purchase_approved',
    'hr_update',
    'invoice_update',
    'reminder',
    'general',
  ]);

  return allowedTypes.has(eventType) ? eventType : 'general';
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

    const rawBody = await req.json();
    const data = parseNotificationRequest(rawBody);

    const eventTypeLower = (data.event_type || '').toLowerCase();
    const titleLower = (data.title || '').toLowerCase();

    if (
      eventTypeLower === 'lead_assigned' ||
      eventTypeLower === 'lead_updated' ||
      eventTypeLower === 'lead_status_update' ||
      titleLower.includes('lead status updated') ||
      titleLower.includes('lead details updated') ||
      titleLower.includes('lead assigned') ||
      (titleLower.includes('lead status') && !titleLower.includes('new lead'))
    ) {
      console.log(`[send-notification-email] Suppressed lead update/assignment notification: ${data.title}`);
      return new Response(
        JSON.stringify({ success: true, email_sent: false, reason: 'lead_update_disabled' }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' } },
      );
    }


    const isInvalidOrDummyEmail = (rawEmail?: string | null): boolean => {
      if (!rawEmail) return true;
      const email = String(rawEmail).trim().toLowerCase();
      if (!email.includes('@')) return true;
      const parts = email.split('@');
      if (parts.length !== 2) return true;
      const [user, domain] = parts;
      if (!user || !domain || !domain.includes('.')) return true;
      const nonRoutableSuffixes = ['.local', '.internal', '.lan', '.corp', '.home', '.localdomain', '.intranet', '.private', '.test', '.example', '.invalid', '.localhost', '.domain'];
      if (nonRoutableSuffixes.some((suffix) => domain.endsWith(suffix))) return true;
      const dummyDomains = ['example.com', 'example.org', 'example.net', 'test.com', 'test.org', 'test.net', 'company.local', 'domain.com'];
      if (dummyDomains.includes(domain)) return true;
      if (['test', 'dummy', 'fake', 'sample', 'temp', 'testing', 'user', 'guest', 'demo'].includes(user)) return true;
      if (/^test[\d._-]*$/i.test(user) || /^testuser[\d._-]*$/i.test(user) || /^dummy[\d._-]*$/i.test(user)) return true;
      if (user.startsWith('test') && ['gmail.com', 'yahoo.com', 'outlook.com', 'hotmail.com', 'icloud.com'].includes(domain)) return true;
      return false;
    };

    if (isInvalidOrDummyEmail(data.user_email)) {
      console.log(`Skipping notification email to test/dummy address: ${data.user_email}`);
      if (data.user_id) {
        await supabase.from('notifications').insert({
          user_id: data.user_id,
          title: data.title,
          message: data.message,
          notification_type: normalizeNotificationType(data.event_type) as any,
          module_source: data.module,
          related_entity_id: data.entity_id,
          related_entity_type: data.entity_type,
          priority: data.priority || 'normal',
        });
      }
      return new Response(
        JSON.stringify({ success: true, email_sent: false, reason: 'dummy_email_skipped' }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' } },
      );
    }

    const { data: preference } = data.user_id
      ? await supabase
          .from('user_notification_preferences')
          .select('email_enabled, is_mandatory')
          .eq('user_id', data.user_id)
          .eq('notification_type', data.event_type)
          .maybeSingle()
      : { data: null } as any;

    const emailEnabled = preference?.email_enabled ?? true;
    const isMandatory = preference?.is_mandatory ?? false;

    const notificationInsert = data.user_id
      ? supabase.from('notifications').insert({
          user_id: data.user_id,
          title: data.title,
          message: data.message,
          notification_type: normalizeNotificationType(data.event_type) as any,
          module_source: data.module,
          related_entity_id: data.entity_id,
          related_entity_type: data.entity_type,
          priority: data.priority || 'normal',
        })
      : Promise.resolve({ error: null });

    if (!emailEnabled && !isMandatory) {
      await notificationInsert;

      return new Response(
        JSON.stringify({ success: true, email_sent: false, reason: 'email_disabled' }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' } },
      );
    }

    const [notificationResult, orgResult, brandResult, smtpResult] = await Promise.all([
      notificationInsert,
      supabase
        .from('organization_settings')
        .select('setting_value')
        .eq('setting_key', 'company_name')
        .maybeSingle(),
      supabase
        .from('organization_settings')
        .select('setting_value')
        .eq('setting_key', 'brand_color')
        .maybeSingle(),
      // Resolve tenant-level from_email for queue
      (async () => {
        const { data: smtpSettings } = await supabase
          .from('integration_settings')
          .select('from_email, smtp_from_name')
          .eq('integration_name', 'smtp')
          .eq('is_enabled', true)
          .maybeSingle();
        if (smtpSettings?.from_email) return smtpSettings;

        const { data: userConfig } = await supabase
          .from('user_email_configs')
          .select('email_address, from_name')
          .eq('config_type', 'smtp')
          .eq('is_default', true)
          .maybeSingle();
        return userConfig ? { from_email: userConfig.email_address, smtp_from_name: userConfig.from_name } : null;
      })(),
    ]);

    if (notificationResult && (notificationResult as any).error) {
      throw (notificationResult as any).error;
    }

    const companyName = orgResult.data?.setting_value || 'Cybaem Nova';
    const brandColor = brandResult.data?.setting_value || '#4F46E5';
    const resolvedFromEmail = smtpResult?.from_email || null;
    const resolvedFromName = smtpResult?.smtp_from_name || companyName;
    const subject = `🔔 ${data.title}`;
    const html = generateNotificationHtml(data, companyName, brandColor);
    const text = generateNotificationText(data);

    const { error: queueError } = await supabase.from('email_queue').insert({
      email_type: 'notification',
      recipient_email: data.user_email,
      recipient_name: data.user_name || null,
      subject,
      html_body: html,
      text_body: text,
      from_email: resolvedFromEmail,
      from_name: resolvedFromName,
      priority: getQueuePriority(data.priority),
      metadata: {
        event_type: data.event_type,
        user_id: data.user_id,
        module: data.module,
        entity_id: data.entity_id || null,
        entity_type: data.entity_type || null,
        details: data.details || null,
        notification_priority: data.priority || 'normal',
      },
    });

    if (queueError) {
      console.warn('Queue insert warning:', queueError);
    }

    // Immediately dispatch email via send-email edge function
    let immediateSent = false;
    try {
      const sendResp = await supabase.functions.invoke('send-email', {
        body: {
          to: data.user_email,
          subject,
          html,
          from: resolvedFromEmail || 'support@cybaemtech.com',
          sender_name: resolvedFromName || 'IT Support',
          cc: ['support@cybaemtech.com'],
          allow_alias_from: true,
          system_email: true,
          email_type: 'notification',
          notification_type: data.event_type,
          module_source: data.module,
        },
      });
      if (sendResp.data?.success) {
        immediateSent = true;
      }
    } catch (sendErr) {
      console.warn('Immediate send error:', sendErr);
    }

    console.log(`Notification email processed for ${data.user_email}: ${data.title} (Immediate: ${immediateSent})`);

    return new Response(
      JSON.stringify({ success: true, email_sent: immediateSent, email_queued: true }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } },
    );
  } catch (error: unknown) {
    console.error('Notification email error:', error);
    const message = error instanceof Error ? error.message : 'Unknown error';

    return new Response(JSON.stringify({ success: false, error: message }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }
});
