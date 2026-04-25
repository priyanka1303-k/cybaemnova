// Public function: sends a confirmation email after a public application is submitted.
// Called from the public /apply/internship form. Uses tenant settings for subject/body.
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version',
};

interface Body {
  tenant_id: string;
  application_id?: string;
  email: string;
  name: string;
}

const isEmail = (s: string) => /^[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}$/.test(s);

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response(null, { headers: corsHeaders });
  try {
    const body = (await req.json()) as Body;
    if (!body?.tenant_id || !body?.email || !isEmail(body.email)) {
      return new Response(JSON.stringify({ error: 'Invalid payload' }), {
        status: 400,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    const supabase = createClient(
      Deno.env.get('SUPABASE_URL')!,
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!,
    );

    // Load settings (best-effort)
    const { data: settings } = await supabase
      .from('hr_application_settings')
      .select('email_subject, email_body, title, hr_notification_email')
      .eq('tenant_id', body.tenant_id)
      .eq('form_slug', 'internship')
      .maybeSingle();

    const subject = (settings?.email_subject || 'Application Received').trim();
    const rawBody =
      settings?.email_body ||
      'Hi {{name}},\n\nThank you for applying. Our HR team will review your application and get back to you shortly.\n\nBest regards,\nHR Team';
    const personalised = rawBody.replaceAll('{{name}}', body.name || 'there');
    const html = `
      <div style="font-family:Arial,sans-serif;max-width:560px;margin:0 auto;padding:24px;color:#1f2937">
        <h2 style="color:#111827;margin:0 0 12px">${escapeHtml(subject)}</h2>
        <div style="font-size:14px;line-height:1.6;white-space:pre-wrap">${escapeHtml(personalised)}</div>
        <hr style="border:none;border-top:1px solid #e5e7eb;margin:24px 0" />
        <div style="font-size:12px;color:#6b7280">This is an automated confirmation. Please do not reply to this email.</div>
      </div>
    `;

    // Forward to the existing send-email function (candidate confirmation).
    try {
      const { error: sendErr } = await supabase.functions.invoke('send-email', {
        body: {
          to: body.email,
          subject,
          html,
          email_type: 'application_confirmation',
          notification_type: 'system',
          module_source: 'hr_applications',
        },
      });
      if (sendErr) {
        console.warn('send-email invoke error', sendErr);
      }
    } catch (e) {
      console.warn('send-email failed', e);
    }

    // Notify HR team about the new application.
    const hrEmail = (settings?.hr_notification_email || 'hr@cybaemtech.com').trim();
    if (isEmail(hrEmail)) {
      let roleLine = '';
      if (body.application_id) {
        const { data: appRow } = await supabase
          .from('hr_applications')
          .select('position, role_id, hr_application_roles(name)')
          .eq('id', body.application_id)
          .maybeSingle();
        const roleName = (appRow as any)?.hr_application_roles?.name || (appRow as any)?.position;
        if (roleName) roleLine = `<p style="margin:4px 0"><strong>Role:</strong> ${escapeHtml(String(roleName))}</p>`;
      }

      const hrSubject = `New Application Received${body.name ? ' — ' + body.name : ''}`;
      const hrHtml = `
        <div style="font-family:Arial,sans-serif;max-width:560px;margin:0 auto;padding:24px;color:#1f2937">
          <h2 style="color:#111827;margin:0 0 12px">New Candidate Application</h2>
          <p style="margin:4px 0"><strong>Name:</strong> ${escapeHtml(body.name || '—')}</p>
          <p style="margin:4px 0"><strong>Email:</strong> ${escapeHtml(body.email)}</p>
          ${roleLine}
          <p style="margin:16px 0 4px">Log in to the HR module to review the full application and AI evaluation.</p>
          <hr style="border:none;border-top:1px solid #e5e7eb;margin:24px 0" />
          <div style="font-size:12px;color:#6b7280">Automated notification from your HR Application system.</div>
        </div>
      `;
      try {
        const { error: hrErr } = await supabase.functions.invoke('send-email', {
          body: {
            to: hrEmail,
            subject: hrSubject,
            html: hrHtml,
            email_type: 'application_hr_notification',
            notification_type: 'system',
            module_source: 'hr_applications',
          },
        });
        if (hrErr) console.warn('HR notify send-email error', hrErr);
      } catch (e) {
        console.warn('HR notify failed', e);
      }
    }

    return new Response(JSON.stringify({ ok: true }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  } catch (e) {
    console.error('send-application-confirmation error', e);
    return new Response(JSON.stringify({ error: (e as Error).message }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }
});

function escapeHtml(s: string) {
  return s
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;');
}
