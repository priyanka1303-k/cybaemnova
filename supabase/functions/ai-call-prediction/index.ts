import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

interface PredictionRequest {
  salesExecutiveId: string;
  mobile: string;
  callType: string;
  callDurationSeconds?: number;
  timeOfCall: string;
  businessName?: string;
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const supabaseKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    const lovableApiKey = Deno.env.get('LOVABLE_API_KEY');
    const supabase = createClient(supabaseUrl, supabaseKey);

    const payload: PredictionRequest = await req.json();

    // Check if AI prediction is enabled
    const { data: config } = await supabase
      .from('organization_settings')
      .select('setting_value')
      .eq('setting_key', 'ai_prediction_config')
      .single();

    const aiConfig = config?.setting_value as { enabled: boolean; show_before_save: boolean } | null;
    
    if (!aiConfig?.enabled) {
      return new Response(
        JSON.stringify({ enabled: false }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Gather historical data for this client (by mobile)
    const { data: pastCalls } = await supabase
      .from('daily_call_logs')
      .select('call_outcome, call_duration_seconds, call_type')
      .eq('mobile', payload.mobile)
      .order('created_at', { ascending: false })
      .limit(10);

    // Get sales executive performance history
    const { data: execStats } = await supabase
      .from('daily_call_logs')
      .select('call_outcome')
      .eq('sales_executive_id', payload.salesExecutiveId)
      .gte('call_date', new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0]);

    const totalCalls = execStats?.length || 0;
    const interestedCalls = execStats?.filter(c => c.call_outcome === 'interested').length || 0;
    const conversionRate = totalCalls > 0 ? (interestedCalls / totalCalls * 100).toFixed(1) : '0';

    // Build input signals
    const inputSignals = {
      call_type: payload.callType,
      call_duration_seconds: payload.callDurationSeconds || 0,
      time_of_call: payload.timeOfCall,
      past_outcomes: pastCalls?.map(c => c.call_outcome) || [],
      sales_exec_conversion_rate: parseFloat(conversionRate),
      is_repeat_call: (pastCalls?.length || 0) > 0,
    };

    // Use Lovable AI for prediction
    if (!lovableApiKey) {
      // Fallback to simple heuristic if AI not available
      const simplePred = simplePrediction(inputSignals);
      return new Response(
        JSON.stringify({
          enabled: true,
          prediction: simplePred.outcome,
          confidence: simplePred.confidence,
          inputSignals,
        }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const aiResponse = await fetch('https://ai.gateway.lovable.dev/v1/chat/completions', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${lovableApiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model: 'google/gemini-3-flash-preview',
        messages: [
          {
            role: 'system',
            content: `You are a sales call outcome prediction AI. Analyze the given call signals and predict the likely outcome.
Return ONLY a JSON object with this exact structure:
{
  "predicted_outcome": "interested" | "not_interested" | "neutral",
  "confidence": number between 0 and 100,
  "reasoning": "brief explanation"
}

Consider these factors:
- Call duration: longer calls often indicate interest
- Call type: follow-ups have higher conversion than cold calls
- Time of day: business hours typically better
- Past interactions: previous interested outcomes suggest continued interest
- Sales exec performance: higher conversion rates indicate better skills`,
          },
          {
            role: 'user',
            content: `Predict the outcome for this call:
- Call Type: ${inputSignals.call_type}
- Duration: ${inputSignals.call_duration_seconds} seconds
- Time: ${inputSignals.time_of_call}
- Previous outcomes for this client: ${inputSignals.past_outcomes.join(', ') || 'None (new client)'}
- Sales executive's 30-day conversion rate: ${inputSignals.sales_exec_conversion_rate}%
- Is repeat call: ${inputSignals.is_repeat_call}`,
          },
        ],
      }),
    });

    if (!aiResponse.ok) {
      console.error('AI gateway error:', await aiResponse.text());
      const fallbackPred = simplePrediction(inputSignals);
      return new Response(
        JSON.stringify({
          enabled: true,
          prediction: fallbackPred.outcome,
          confidence: fallbackPred.confidence,
          inputSignals,
        }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const aiData = await aiResponse.json();
    const aiContent = aiData.choices?.[0]?.message?.content || '';

    // Parse AI response
    let prediction = { outcome: 'neutral', confidence: 50, reasoning: '' };
    try {
      const jsonMatch = aiContent.match(/\{[\s\S]*\}/);
      if (jsonMatch) {
        const parsed = JSON.parse(jsonMatch[0]);
        prediction = {
          outcome: parsed.predicted_outcome || 'neutral',
          confidence: parsed.confidence || 50,
          reasoning: parsed.reasoning || '',
        };
      }
    } catch (e) {
      console.error('Error parsing AI response:', e);
      const simple = simplePrediction(inputSignals);
      prediction = { ...simple, reasoning: '' };
    }

    console.log('AI Prediction:', prediction);

    return new Response(
      JSON.stringify({
        enabled: true,
        prediction: prediction.outcome,
        confidence: prediction.confidence,
        reasoning: prediction.reasoning,
        inputSignals,
      }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  } catch (error: unknown) {
    console.error('Prediction error:', error);
    const message = error instanceof Error ? error.message : 'Unknown error';
    return new Response(
      JSON.stringify({ error: message }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});

function simplePrediction(signals: {
  call_type: string;
  call_duration_seconds: number;
  past_outcomes: string[];
  sales_exec_conversion_rate: number;
  is_repeat_call: boolean;
}): { outcome: string; confidence: number } {
  let score = 50;

  // Duration factor
  if (signals.call_duration_seconds > 300) score += 20;
  else if (signals.call_duration_seconds > 120) score += 10;
  else if (signals.call_duration_seconds < 30) score -= 15;

  // Call type factor
  if (signals.call_type === 'follow_up') score += 15;
  else if (signals.call_type === 'reference') score += 20;

  // Past outcomes factor
  const pastInterested = signals.past_outcomes.filter(o => o === 'interested').length;
  const pastNotInterested = signals.past_outcomes.filter(o => o === 'not_interested').length;
  score += pastInterested * 10 - pastNotInterested * 8;

  // Sales exec performance
  if (signals.sales_exec_conversion_rate > 20) score += 10;
  else if (signals.sales_exec_conversion_rate < 10) score -= 5;

  // Clamp score
  score = Math.max(10, Math.min(90, score));

  let outcome = 'neutral';
  if (score >= 65) outcome = 'interested';
  else if (score <= 35) outcome = 'not_interested';

  return { outcome, confidence: score };
}