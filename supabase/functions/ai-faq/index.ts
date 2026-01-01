import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

interface FAQRequest {
  question: string;
  room_id: string;
  user_id: string;
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const supabaseKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    const lovableApiKey = Deno.env.get('LOVABLE_API_KEY')!;
    const supabase = createClient(supabaseUrl, supabaseKey);

    const { question, room_id, user_id }: FAQRequest = await req.json();

    console.log('AI FAQ request:', { question, room_id });

    // Fetch FAQ knowledge base
    const { data: faqEntries } = await supabase
      .from('faq_knowledge')
      .select('*')
      .eq('is_active', true);

    // Fetch service information for context
    const { data: services } = await supabase
      .from('services')
      .select('name, description, default_sla_hours')
      .eq('is_active', true);

    // Build context from FAQ and services
    const faqContext = faqEntries?.map(f => `Q: ${f.question}\nA: ${f.answer}`).join('\n\n') || '';
    const servicesContext = services?.map(s => `${s.name}: ${s.description || 'No description'} (SLA: ${s.default_sla_hours} hours)`).join('\n') || '';

    const systemPrompt = `You are the Cybaem Tech CRM AI Assistant. You help answer questions about our services, pricing, SLA, payments, and support processes.

KNOWLEDGE BASE:
${faqContext}

OUR SERVICES:
${servicesContext}

IMPORTANT GUIDELINES:
- Be helpful, professional, and concise
- If you don't know something specific, suggest contacting support
- For pricing questions, explain that pricing varies by project scope - direct users to contact sales for a custom quote
- For SLA questions, explain our delivery SLA timeline (starts after payment + details received)
- For payment questions, mention we accept UPI, Razorpay, PayPal, and bank transfers
- Always be positive and solution-oriented`;

    // Call Lovable AI Gateway
    const aiResponse = await fetch('https://ai.gateway.lovable.dev/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${lovableApiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model: 'google/gemini-2.5-flash',
        messages: [
          { role: 'system', content: systemPrompt },
          { role: 'user', content: question },
        ],
        max_tokens: 500,
      }),
    });

    if (!aiResponse.ok) {
      const errorText = await aiResponse.text();
      console.error('AI Gateway error:', aiResponse.status, errorText);
      
      if (aiResponse.status === 429) {
        throw new Error('AI service is temporarily busy. Please try again in a moment.');
      }
      if (aiResponse.status === 402) {
        throw new Error('AI service credits exhausted. Please contact administrator.');
      }
      throw new Error('Failed to get AI response');
    }

    const aiData = await aiResponse.json();
    const answer = aiData.choices?.[0]?.message?.content || 'I apologize, I could not process your question. Please try again or contact support.';

    console.log('AI response generated');

    // Store the AI response in chat
    const { error: insertError } = await supabase
      .from('chat_messages')
      .insert({
        room_id,
        sender_id: user_id,
        content: answer,
        message_type: 'ai_response',
        is_ai_response: true,
      });

    if (insertError) {
      console.error('Error storing AI response:', insertError);
    }

    return new Response(
      JSON.stringify({ success: true, answer }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  } catch (error: unknown) {
    console.error('AI FAQ error:', error);
    const message = error instanceof Error ? error.message : 'Unknown error';
    return new Response(
      JSON.stringify({ success: false, error: message }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});
