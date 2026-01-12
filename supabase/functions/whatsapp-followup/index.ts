import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

interface WhatsAppFollowupPayload {
  callLogId: string;
  mobile: string;
  businessName: string;
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const supabaseKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    const supabase = createClient(supabaseUrl, supabaseKey);

    const { callLogId, mobile, businessName }: WhatsAppFollowupPayload = await req.json();

    // Check if WhatsApp automation is enabled
    const { data: config } = await supabase
      .from('organization_settings')
      .select('setting_value')
      .eq('setting_key', 'whatsapp_automation')
      .single();

    const whatsappConfig = config?.setting_value as {
      enabled: boolean;
      auto_followup_interested: boolean;
      followup_delay_seconds: number;
    } | null;

    if (!whatsappConfig?.enabled || !whatsappConfig?.auto_followup_interested) {
      return new Response(
        JSON.stringify({ success: false, reason: 'WhatsApp automation disabled' }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Check if WhatsApp was already sent for this call
    const { data: callLog } = await supabase
      .from('daily_call_logs')
      .select('whatsapp_sent_at')
      .eq('id', callLogId)
      .single();

    if (callLog?.whatsapp_sent_at) {
      return new Response(
        JSON.stringify({ success: false, reason: 'WhatsApp already sent for this call' }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Get the WhatsApp template
    const { data: template } = await supabase
      .from('message_templates')
      .select('*')
      .eq('template_type', 'interested_followup')
      .eq('is_active', true)
      .single();

    if (!template) {
      console.log('No active interested_followup template found');
      return new Response(
        JSON.stringify({ success: false, reason: 'No template configured' }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Replace placeholders in template
    let message = template.message_content
      .replace(/\{business_name\}/g, businessName)
      .replace(/\{mobile\}/g, mobile);

    // Format phone number for WhatsApp
    const phone = mobile.replace(/\D/g, '');
    const whatsappUrl = `https://wa.me/91${phone}?text=${encodeURIComponent(message)}`;

    // Generate a message ID for tracking
    const messageId = `wa_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;

    // Update call log with WhatsApp sent timestamp
    await supabase
      .from('daily_call_logs')
      .update({
        whatsapp_sent_at: new Date().toISOString(),
        whatsapp_message_id: messageId,
      })
      .eq('id', callLogId);

    console.log('WhatsApp follow-up prepared for:', businessName, 'Call ID:', callLogId);

    return new Response(
      JSON.stringify({
        success: true,
        whatsappUrl,
        message,
        messageId,
        phone: mobile,
      }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  } catch (error: unknown) {
    console.error('WhatsApp follow-up error:', error);
    const message = error instanceof Error ? error.message : 'Unknown error';
    return new Response(
      JSON.stringify({ error: message }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});