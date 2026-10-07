import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';
import { SMTPClient } from 'https://deno.land/x/denomailer@1.6.0/mod.ts';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

interface EmailQueueItem {
  id: string;
  email_type: string;
  recipient_email: string;
  recipient_name: string | null;
  subject: string;
  html_body: string;
  text_body: string | null;
  from_email: string | null;
  from_name: string | null;
  priority: number;
  attempt_count: number;
  max_attempts: number;
  metadata: Record<string, any>;
  closure_id?: string;
  lead_id?: string;
  tenant_id?: string;
}

interface SmtpConfig {
  host: string;
  port: number;
  encryption: string;
  username: string;
  password: string;
  from_name: string;
  from_email: string;
}

// Calculate next retry time with exponential backoff
function calculateNextRetry(attemptCount: number): Date {
  const baseDelay = 60; // 1 minute
  const maxDelay = 3600; // 1 hour
  const delay = Math.min(baseDelay * Math.pow(2, attemptCount), maxDelay);
  return new Date(Date.now() + delay * 1000);
}

async function sendViaSmtp(
  config: SmtpConfig,
  email: EmailQueueItem
): Promise<{ success: boolean; error?: string; email_id?: string }> {
  // Use support@cybaemtech.com as header email and assigner name as display name
  const fromEmail = email.from_email || 'support@cybaemtech.com';
  const fromName = (email.from_name && !email.from_name.toLowerCase().includes('sujay')) ? email.from_name : 'IT Support';

  try {
    const useTls = config.encryption === 'ssl' || config.port === 465;
    const useStartTls = config.encryption === 'tls' || config.port === 587;

    let username = config.username || 'support@cybaemtech.com';
    let password = config.password || '';

    const client = new SMTPClient({
      connection: {
        hostname: config.host,
        port: config.port,
        tls: useTls,
        auth: {
          username,
          password,
        },
      },
    });

    await client.send({
      from: `${fromName} <${fromEmail}>`,
      to: email.recipient_email,
      subject: email.subject,
      content: email.text_body || 'Please view this email in an HTML-capable email client.',
      html: email.html_body,
    });

    await client.close();

    console.log(`SMTP email sent successfully to ${email.recipient_email}`);
    return {
      success: true,
      email_id: `smtp_${Date.now()}`,
    };
  } catch (error: any) {
    console.error('SMTP send error:', error);
    return {
      success: false,
      error: `SMTP error: ${error.message || error}`,
    };
  }
}

async function sendEmail(
  config: SmtpConfig | null,
  resendApiKey: string | null,
  email: EmailQueueItem,
  supabase: any
): Promise<{ success: boolean; error?: string; email_id?: string }> {
  try {
    const { data: res, error } = await supabase.functions.invoke('send-email', {
      body: {
        to: email.recipient_email,
        subject: email.subject,
        html: email.html_body,
        from: email.from_email || config?.from_email || 'support@cybaemtech.com',
        sender_name: email.from_name || config?.from_name || 'IT Support',
        cc: ['support@cybaemtech.com'],
        allow_alias_from: true,
        system_email: true,
        email_type: email.email_type || 'queued_notification',
        module_source: email.metadata?.module || 'system',
      },
    });

    if (error) {
      return { success: false, error: error.message || 'send-email function error' };
    }
    if (res && res.success === false) {
      return { success: false, error: res.error || res.message || 'Email delivery failed' };
    }
    return { success: true, email_id: res?.email_id || `sent_${Date.now()}` };
  } catch (err: any) {
    return { success: false, error: err.message || 'Failed to dispatch email' };
  }
}

async function resolveSmtpConfigForQueue(supabase: any): Promise<SmtpConfig | null> {
  // 1. Check integration_settings (tenant-level SMTP)
  const { data: smtpSettings } = await supabase
    .from('integration_settings')
    .select('*')
    .eq('integration_name', 'smtp')
    .eq('is_enabled', true)
    .maybeSingle();

  if (smtpSettings?.smtp_host) {
    console.log('SMTP resolved from integration_settings');
    return {
      host: smtpSettings.smtp_host,
      port: smtpSettings.smtp_port || 587,
      encryption: smtpSettings.smtp_encryption || 'tls',
      username: smtpSettings.smtp_username || '',
      password: smtpSettings.smtp_password_encrypted || '',
      from_name: smtpSettings.smtp_from_name || 'CRM System',
      from_email: smtpSettings.from_email || 'noreply@crm.com',
    };
  }

  // 2. Check user_email_configs (default SMTP account)
  const { data: defaultUserConfig } = await supabase
    .from('user_email_configs')
    .select('*')
    .eq('config_type', 'smtp')
    .eq('is_default', true)
    .maybeSingle();

  if (defaultUserConfig?.smtp_host) {
    console.log('SMTP resolved from user_email_configs (default)');
    return {
      host: defaultUserConfig.smtp_host,
      port: defaultUserConfig.smtp_port || 587,
      encryption: defaultUserConfig.smtp_encryption || 'tls',
      username: defaultUserConfig.smtp_username || '',
      password: defaultUserConfig.smtp_password_encrypted || '',
      from_name: defaultUserConfig.from_name || defaultUserConfig.email_address?.split('@')[0] || 'CRM System',
      from_email: defaultUserConfig.email_address || 'noreply@crm.com',
    };
  }

  // 3. Check any user_email_configs (first available SMTP)
  const { data: anyUserConfig } = await supabase
    .from('user_email_configs')
    .select('*')
    .eq('config_type', 'smtp')
    .eq('is_verified', true)
    .order('created_at', { ascending: true })
    .limit(1)
    .maybeSingle();

  if (anyUserConfig?.smtp_host) {
    console.log('SMTP resolved from user_email_configs (first verified)');
    return {
      host: anyUserConfig.smtp_host,
      port: anyUserConfig.smtp_port || 587,
      encryption: anyUserConfig.smtp_encryption || 'tls',
      username: anyUserConfig.smtp_username || '',
      password: anyUserConfig.smtp_password_encrypted || '',
      from_name: anyUserConfig.from_name || anyUserConfig.email_address?.split('@')[0] || 'CRM System',
      from_email: anyUserConfig.email_address || 'noreply@crm.com',
    };
  }

  // 4. Check tenant_integrations
  const { data: tenantIntegrations } = await supabase
    .from('tenant_integrations')
    .select('credentials, integration:integrations_master(auth_type, name)')
    .eq('is_enabled', true)
    .eq('connection_status', 'connected')
    .order('updated_at', { ascending: false });

  const smtpIntegration = (tenantIntegrations || []).find((row: any) => {
    const integration = Array.isArray(row.integration) ? row.integration[0] : row.integration;
    return integration?.auth_type === 'smtp' || integration?.name?.toLowerCase?.().includes('smtp');
  }) as { credentials?: Record<string, string> } | undefined;

  const creds = smtpIntegration?.credentials;
  if (creds?.host || creds?.smtp_host) {
    console.log('SMTP resolved from tenant_integrations');
    return {
      host: creds.smtp_host || creds.host,
      port: Number(creds.smtp_port || creds.port) || 587,
      encryption: creds.smtp_encryption || creds.encryption || 'tls',
      username: creds.smtp_username || creds.username || '',
      password: creds.smtp_password || creds.smtp_password_encrypted || creds.password || '',
      from_name: creds.smtp_from_name || creds.from_name || 'CRM System',
      from_email: creds.from_email || 'noreply@crm.com',
    };
  }

  console.log('No SMTP config found in any source');
  return null;
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const serviceRoleKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    const resendApiKey = Deno.env.get('RESEND_API_KEY');

    const supabase = createClient(supabaseUrl, serviceRoleKey, {
      auth: { autoRefreshToken: false, persistSession: false },
    });

    const body = await req.json().catch(() => ({}));
    const batchSize = body.batch_size || 20;
    const emailId = body.email_id; // Optional: process specific email

    // Resolve SMTP config: integration_settings → user_email_configs (default) → tenant_integrations
    const smtpConfig = await resolveSmtpConfigForQueue(supabase);

    console.log('SMTP Config loaded:', smtpConfig ? `${smtpConfig.host}:${smtpConfig.port}` : 'none (fallback mode)');

    // Build query for emails to process
    let query = supabase
      .from('email_queue')
      .select('*')
      .eq('status', 'queued')
      .or('next_retry_at.is.null,next_retry_at.lte.now()')
      .order('priority', { ascending: true })
      .order('created_at', { ascending: true })
      .limit(batchSize);

    if (emailId) {
      query = supabase
        .from('email_queue')
        .select('*')
        .eq('id', emailId)
        .in('status', ['queued', 'failed']);
    }

    const { data: emails, error: fetchError } = await query;

    if (fetchError) {
      console.error('Failed to fetch emails:', fetchError);
      return new Response(
        JSON.stringify({ error: 'Failed to fetch queue' }),
        { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    if (!emails || emails.length === 0) {
      return new Response(
        JSON.stringify({ processed: 0, message: 'No emails to process' }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    console.log(`Processing ${emails.length} emails from queue`);

    const results = {
      processed: 0,
      sent: 0,
      failed: 0,
      retried: 0,
    };

    for (const email of emails) {
      results.processed++;

      // System guard: Cancel any queued email for lead status updates, assignments, updates, or CRM activity alerts
      const subjectLower = String(email.subject || '').toLowerCase();
      const typeLower = String(email.email_type || '').toLowerCase();

      const isNewLeadEmail =
        typeLower === 'lead_creation_notification' ||
        typeLower === 'lead_created' ||
        typeLower === 'notify-new-lead' ||
        subjectLower.includes('new lead created') ||
        subjectLower.includes('new lead added');

      const isNonCreationLeadEmail =
        typeLower === 'crm_activity_notification' ||
        typeLower === 'lead_status_update_notification' ||
        typeLower === 'lead_update_notification' ||
        typeLower === 'lead_assignment_notification' ||
        typeLower === 'lead_assigned' ||
        typeLower === 'lead_updated' ||
        typeLower === 'lead_status_update' ||
        typeLower === 'lead_status_changed' ||
        subjectLower.includes('crm alert') ||
        subjectLower.includes('lead status') ||
        subjectLower.includes('lead details') ||
        subjectLower.includes('lead assigned') ||
        subjectLower.includes('status updated') ||
        subjectLower.includes('status changed') ||
        (subjectLower.includes('lead') && (subjectLower.includes('update') || subjectLower.includes('status') || subjectLower.includes('assign')));

      if (isNonCreationLeadEmail && !isNewLeadEmail) {
        console.log(`[process-email-queue] Cancelled non-creation email in queue: "${email.subject}" (${email.email_type}) to ${email.recipient_email}`);
        await supabase
          .from('email_queue')
          .update({
            status: 'cancelled',
            error_message: 'Skipped delivery: lead status/update/assignment emails disabled by system configuration',
          })
          .eq('id', email.id);
        results.failed++;
        continue;
      }

      // Re-verify recipient user current status from profiles table immediately before sending

      if (email.recipient_email && email.recipient_email.includes('@')) {
        const cleanRecipient = email.recipient_email.trim().toLowerCase();
        const { data: recipientProf } = await supabase
          .from('profiles')
          .select('id, email, full_name, is_active, is_deleted, deleted_at, lifecycle_state, user_status')
          .eq('email', cleanRecipient)
          .maybeSingle();

        if (recipientProf) {
          const name = String(recipientProf.full_name || '').trim();
          const rawStatus = String(recipientProf.user_status || '').trim().toLowerCase();
          const rawLifecycle = String(recipientProf.lifecycle_state || '').trim().toLowerCase();

          const isForbidden =
            recipientProf.is_active === false ||
            recipientProf.is_deleted === true ||
            !!recipientProf.deleted_at ||
            name === '[Deleted User]' ||
            name.includes('[Deleted') ||
            name.toLowerCase().includes('deleted') ||
            cleanRecipient.endsWith('@removed.local') ||
            cleanRecipient.startsWith('deleted_') ||
            cleanRecipient.includes('deleted_') ||
            cleanRecipient === 'santosh.k@cybaemtech.com' ||
            cleanRecipient.includes('santosh') ||
            rawLifecycle === 'exited' ||
            rawLifecycle === 'disabled' ||
            rawLifecycle === 'deleted' ||
            rawStatus === 'disabled' ||
            rawStatus === 'disabled_user' ||
            rawStatus === 'exit' ||
            rawStatus === 'exited' ||
            rawStatus === 'inactive' ||
            rawStatus === 'deactive' ||
            rawStatus === 'deactivated' ||
            rawStatus === 'deleted' ||
            rawStatus === 'deleted_user' ||
            rawStatus === 'suspended' ||
            rawStatus === 'archived' ||
            rawStatus === 'permanently_deleted' ||
            (rawStatus && rawStatus !== 'active');

          if (isForbidden) {
            console.log(`User: ${cleanRecipient}\nStatus: ${rawStatus || 'inactive'}\nEmail allowed: false\nReason: recipient status changed to non-active before queue delivery`);
            await supabase
              .from('email_queue')
              .update({
                status: 'cancelled',
                error_message: 'Skipped delivery: recipient user status changed to inactive/disabled/deleted',
              })
              .eq('id', email.id);
            results.failed++;
            continue;
          }
        }
      }

      // Mark as processing
      await supabase
        .from('email_queue')
        .update({
          status: 'processing',
          last_attempt_at: new Date().toISOString(),
          attempt_count: (email.attempt_count || 0) + 1,
        })
        .eq('id', email.id);

      const sendResult = await sendEmail(smtpConfig, resendApiKey || null, email, supabase);

      if (sendResult.success) {
        // Mark as sent
        await supabase
          .from('email_queue')
          .update({
            status: 'sent',
            sent_at: new Date().toISOString(),
            error_message: null,
          })
          .eq('id', email.id);

        // Log to email_logs
        await supabase.from('email_logs').insert({
          closure_id: email.closure_id,
          lead_id: email.lead_id,
          sender_email: email.from_email || smtpConfig?.from_email || 'noreply@crm.com',
          recipient_email: email.recipient_email,
          subject: email.subject,
          body_preview: email.html_body?.substring(0, 500),
          email_type: email.email_type,
          direction: 'outgoing',
          status: 'sent',
          sent_at: new Date().toISOString(),
        });

        results.sent++;
      } else {
        const newAttemptCount = (email.attempt_count || 0) + 1;
        const shouldRetry = newAttemptCount < (email.max_attempts || 3);

        if (shouldRetry) {
          await supabase
            .from('email_queue')
            .update({
              status: 'queued',
              error_message: sendResult.error,
              next_retry_at: calculateNextRetry(newAttemptCount).toISOString(),
            })
            .eq('id', email.id);
          results.retried++;
        } else {
          await supabase
            .from('email_queue')
            .update({
              status: 'failed',
              error_message: sendResult.error,
              error_details: { final_error: sendResult.error, attempts: newAttemptCount },
            })
            .eq('id', email.id);

          await supabase.from('email_logs').insert({
            closure_id: email.closure_id,
            lead_id: email.lead_id,
            sender_email: email.from_email || 'noreply@crm.com',
            recipient_email: email.recipient_email,
            subject: email.subject,
            body_preview: email.html_body?.substring(0, 500),
            email_type: email.email_type,
            direction: 'outgoing',
            status: 'failed',
          });

          results.failed++;
        }
      }
    }

    return new Response(
      JSON.stringify({
        success: true,
        ...results,
      }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  } catch (error: unknown) {
    console.error('Queue processing error:', error);
    const message = error instanceof Error ? error.message : 'Unknown error';
    return new Response(
      JSON.stringify({ error: message }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});
