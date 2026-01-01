import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

interface WhatsAppPayload {
  type: 'deal_closed' | 'payment_received' | 'website_live';
  closureId: string;
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const supabaseKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    const supabase = createClient(supabaseUrl, supabaseKey);

    const { type, closureId }: WhatsAppPayload = await req.json();

    // Get closure details
    const { data: closure, error: closureError } = await supabase
      .from('closures')
      .select('*')
      .eq('id', closureId)
      .single();

    if (closureError || !closure) {
      throw new Error('Closure not found');
    }

    // Get message template
    const { data: template, error: templateError } = await supabase
      .from('message_templates')
      .select('*')
      .eq('template_type', type)
      .eq('is_active', true)
      .single();

    if (templateError || !template) {
      console.log('No active template found for type:', type);
      return new Response(JSON.stringify({ success: false, message: 'No active template' }), {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    // Replace placeholders
    let message = template.message_content
      .replace(/\{business_name\}/g, closure.business_name)
      .replace(/\{website_url\}/g, closure.website_url || 'Not available yet');

    // Format phone number for WhatsApp
    const phone = closure.mobile.replace(/\D/g, '');
    const whatsappUrl = `https://wa.me/91${phone}?text=${encodeURIComponent(message)}`;

    console.log('WhatsApp message prepared for:', closure.business_name);
    console.log('Template type:', type);

    return new Response(
      JSON.stringify({ 
        success: true, 
        whatsappUrl,
        message,
        phone: closure.mobile
      }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  } catch (error: unknown) {
    console.error('Error:', error);
    const message = error instanceof Error ? error.message : 'Unknown error';
    return new Response(
      JSON.stringify({ error: message }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});
