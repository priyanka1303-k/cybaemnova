import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

interface PricingRequest {
  service_id: string;
  service_name: string;
  client_industry?: string;
  client_country?: string;
  deal_size?: string;
  currency: string;
  current_price?: number;
  quotation_id?: string;
}

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const supabaseKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    const supabase = createClient(supabaseUrl, supabaseKey);

    const { 
      service_id, 
      service_name, 
      client_industry, 
      client_country, 
      deal_size, 
      currency,
      current_price,
      quotation_id
    }: PricingRequest = await req.json();

    // Fetch historical pricing data for this service
    const { data: history } = await supabase
      .from('ai_pricing_history')
      .select('*')
      .eq('service_id', service_id)
      .eq('currency', currency)
      .order('created_at', { ascending: false })
      .limit(50);

    // Fetch pricing guardrails
    const { data: guardrails } = await supabase
      .from('service_pricing_guardrails')
      .select('*')
      .eq('service_id', service_id)
      .eq('currency', currency)
      .eq('is_active', true)
      .single();

    // Calculate statistics from history
    let avgPrice = 0;
    let minHistorical = 0;
    let maxHistorical = 0;
    let winRate = 0;
    let similarDealsCount = 0;

    if (history && history.length > 0) {
      const prices = history.map(h => h.quoted_price);
      avgPrice = prices.reduce((a, b) => a + b, 0) / prices.length;
      minHistorical = Math.min(...prices);
      maxHistorical = Math.max(...prices);
      
      const wonDeals = history.filter(h => h.deal_won);
      winRate = wonDeals.length / history.length;

      // Filter for similar deals (same industry/country if available)
      const similarDeals = history.filter(h => 
        (!client_industry || h.client_industry === client_industry) &&
        (!client_country || h.client_country === client_country)
      );
      similarDealsCount = similarDeals.length;
    }

    // Get guardrail bounds
    const guardrailMin = guardrails?.minimum_price || avgPrice * 0.7;
    const guardrailMax = guardrails?.maximum_price || avgPrice * 1.5;
    const recommendedMin = guardrails?.recommended_min || guardrailMin * 1.1;
    const recommendedMax = guardrails?.recommended_max || guardrailMax * 0.9;

    // Call AI for intelligent pricing recommendation
    const LOVABLE_API_KEY = Deno.env.get("LOVABLE_API_KEY");
    
    let aiRecommendation = {
      recommended_price: avgPrice || recommendedMin,
      reasoning: "Based on historical pricing data and guardrails.",
      confidence: 70
    };

    if (LOVABLE_API_KEY) {
      try {
        const aiResponse = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
          method: "POST",
          headers: {
            Authorization: `Bearer ${LOVABLE_API_KEY}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            model: "google/gemini-2.5-flash",
            messages: [
              {
                role: "system",
                content: `You are a pricing advisor for IT services. Analyze the data and suggest optimal pricing.
                
Rules:
- Never suggest below the minimum guardrail
- Consider client industry and country for regional pricing
- Higher confidence when more historical data is available
- Explain your reasoning concisely

Return JSON only with this structure:
{
  "recommended_price": number,
  "price_min": number,
  "price_ideal": number,
  "price_max": number,
  "confidence_percent": number (0-100),
  "reasoning": "string (max 150 chars)"
}`
              },
              {
                role: "user",
                content: `Service: ${service_name}
Industry: ${client_industry || 'Unknown'}
Country: ${client_country || 'India'}
Deal Size: ${deal_size || 'Standard'}
Currency: ${currency}
Current Price Entered: ${current_price || 'Not set'}

Historical Data:
- Similar Deals: ${similarDealsCount}
- Average Price: ${avgPrice.toFixed(2)}
- Historical Range: ${minHistorical.toFixed(2)} - ${maxHistorical.toFixed(2)}
- Win Rate: ${(winRate * 100).toFixed(1)}%

Guardrails:
- Minimum: ${guardrailMin}
- Recommended Range: ${recommendedMin} - ${recommendedMax}
- Maximum: ${guardrailMax}

Suggest optimal pricing.`
              }
            ],
            tools: [
              {
                type: "function",
                function: {
                  name: "provide_pricing",
                  description: "Provide pricing recommendation",
                  parameters: {
                    type: "object",
                    properties: {
                      recommended_price: { type: "number" },
                      price_min: { type: "number" },
                      price_ideal: { type: "number" },
                      price_max: { type: "number" },
                      confidence_percent: { type: "number" },
                      reasoning: { type: "string" }
                    },
                    required: ["recommended_price", "price_min", "price_ideal", "price_max", "confidence_percent", "reasoning"]
                  }
                }
              }
            ],
            tool_choice: { type: "function", function: { name: "provide_pricing" } }
          }),
        });

        if (aiResponse.ok) {
          const aiData = await aiResponse.json();
          const toolCall = aiData.choices?.[0]?.message?.tool_calls?.[0];
          if (toolCall?.function?.arguments) {
            const parsed = JSON.parse(toolCall.function.arguments);
            aiRecommendation = {
              recommended_price: Math.max(parsed.recommended_price, guardrailMin),
              reasoning: parsed.reasoning,
              confidence: parsed.confidence_percent
            };

            // Store the suggestion
            if (quotation_id) {
              await supabase.from('ai_pricing_suggestions').insert({
                quotation_id,
                service_id,
                service_name,
                client_industry,
                client_country,
                deal_size,
                currency,
                recommended_price: parsed.recommended_price,
                price_min: Math.max(parsed.price_min, guardrailMin),
                price_ideal: parsed.price_ideal,
                price_max: parsed.price_max,
                confidence_percent: parsed.confidence_percent,
                reasoning: parsed.reasoning,
                similar_deals_count: similarDealsCount,
                avg_historical_price: avgPrice,
                win_rate_at_price: winRate * 100,
                user_entered_price: current_price
              });
            }
          }
        }
      } catch (aiError) {
        console.error('AI pricing error:', aiError);
      }
    }

    // Determine risk level
    let riskLevel = 'normal';
    if (current_price) {
      if (current_price < guardrailMin) {
        riskLevel = 'high';
      } else if (current_price < recommendedMin) {
        riskLevel = 'high';
      } else if (current_price > recommendedMax) {
        riskLevel = 'low';
      }
    }

    return new Response(
      JSON.stringify({
        success: true,
        recommendation: {
          recommended_price: aiRecommendation.recommended_price,
          price_range: {
            min: Math.max(guardrailMin, minHistorical * 0.9),
            ideal: avgPrice || aiRecommendation.recommended_price,
            max: guardrailMax || maxHistorical * 1.1
          },
          confidence_percent: aiRecommendation.confidence,
          reasoning: aiRecommendation.reasoning,
          risk_level: riskLevel,
          guardrails: {
            minimum: guardrailMin,
            maximum: guardrailMax,
            recommended_min: recommendedMin,
            recommended_max: recommendedMax
          },
          historical_data: {
            similar_deals_count: similarDealsCount,
            average_price: avgPrice,
            win_rate: winRate * 100
          }
        }
      }),
      {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      }
    );
  } catch (error) {
    console.error('Pricing advisor error:', error);
    return new Response(
      JSON.stringify({ 
        success: false, 
        error: error instanceof Error ? error.message : 'Unknown error' 
      }),
      {
        status: 500,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      }
    );
  }
});
