import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

interface EmailRequest {
  to: string;
  subject: string;
  html: string;
  from?: string;
  closure_id?: string;
  lead_id?: string;
  email_type?: string;
  attachments?: Array<{ filename: string; content: string }>;
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const supabaseKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    const supabase = createClient(supabaseUrl, supabaseKey);

    const { to, subject, html, from, closure_id, lead_id, email_type, attachments }: EmailRequest = await req.json();

    const resendApiKey = Deno.env.get('RESEND_API_KEY');
    
    let emailResult: any = {
      success: false,
      message: '',
    };

    if (!resendApiKey) {
      // Demo mode - log email without sending
      console.log('Email demo mode - RESEND_API_KEY not configured');
      console.log('Would send email to:', to);
      console.log('Subject:', subject);
      
      emailResult = {
        success: true,
        demo: true,
        message: 'Email logged (Resend not configured)',
        email_id: `demo_${Date.now()}`,
      };
    } else {
      // Send via Resend
      const response = await fetch('https://api.resend.com/emails', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${resendApiKey}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          from: from || 'CybaemCRM <noreply@cybaem.com>',
          to: [to],
          subject,
          html,
          attachments,
        }),
      });

      if (response.ok) {
        const result = await response.json();
        emailResult = {
          success: true,
          message: 'Email sent successfully',
          email_id: result.id,
        };
      } else {
        const error = await response.text();
        throw new Error(`Resend error: ${error}`);
      }
    }

    // Log email to database
    const { error: logError } = await supabase
      .from('email_logs')
      .insert({
        closure_id,
        lead_id,
        sender_email: from || 'noreply@cybaem.com',
        recipient_email: to,
        subject,
        body_preview: html.substring(0, 500),
        email_type: email_type || 'manual',
        direction: 'outgoing',
        status: emailResult.success ? 'sent' : 'failed',
        sent_at: new Date().toISOString(),
        attachments: attachments?.map(a => ({ filename: a.filename })) || [],
      });

    if (logError) {
      console.error('Failed to log email:', logError);
    }

    console.log('Email result:', emailResult);

    return new Response(JSON.stringify(emailResult), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  } catch (error: unknown) {
    console.error('Email error:', error);
    const message = error instanceof Error ? error.message : 'Unknown error';
    return new Response(
      JSON.stringify({ success: false, error: message }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});
