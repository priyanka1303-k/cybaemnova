import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const supabaseKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    const lovableApiKey = Deno.env.get('LOVABLE_API_KEY');

    const supabase = createClient(supabaseUrl, supabaseKey);
    const { action } = await req.json();

    // Fetch historical performance data
    const { data: closures } = await supabase
      .from('closures')
      .select('*')
      .order('created_at', { ascending: false })
      .limit(500);

    const { data: commissionRecords } = await supabase
      .from('commission_records')
      .select('*')
      .order('created_at', { ascending: false })
      .limit(500);

    const { data: commissionRules } = await supabase
      .from('commission_rules')
      .select('*')
      .eq('is_active', true);

    const { data: profiles } = await supabase
      .from('profiles')
      .select('id, full_name');

    // Calculate metrics
    const totalRevenue = closures?.reduce((sum, c) => sum + (c.amount || 0), 0) || 0;
    const totalDeals = closures?.length || 0;
    const totalCommissions = commissionRecords?.reduce((sum, r) => sum + (r.total_commission || 0), 0) || 0;
    
    // Calculate deal quality metrics
    const paidDeals = closures?.filter(c => c.payment_status === 'received') || [];
    const cancelledDeals = closures?.filter(c => c.payment_status === 'pending' && c.wrong_commitment) || [];
    
    const dealQualityRate = totalDeals > 0 ? (paidDeals.length / totalDeals * 100) : 0;
    const cancellationRate = totalDeals > 0 ? (cancelledDeals.length / totalDeals * 100) : 0;

    // Calculate commission efficiency
    const commissionEfficiency = totalRevenue > 0 ? (totalCommissions / totalRevenue * 100) : 0;

    // Calculate per-user metrics
    const userMetrics: Record<string, { deals: number; revenue: number; commission: number }> = {};
    closures?.forEach(c => {
      if (!userMetrics[c.sales_executive_id]) {
        userMetrics[c.sales_executive_id] = { deals: 0, revenue: 0, commission: 0 };
      }
      userMetrics[c.sales_executive_id].deals++;
      userMetrics[c.sales_executive_id].revenue += c.amount || 0;
    });
    commissionRecords?.forEach(r => {
      if (userMetrics[r.sales_executive_id]) {
        userMetrics[r.sales_executive_id].commission += r.total_commission || 0;
      }
    });

    const inputSignals = {
      total_revenue: totalRevenue,
      total_deals: totalDeals,
      total_commissions: totalCommissions,
      deal_quality_rate: dealQualityRate,
      cancellation_rate: cancellationRate,
      commission_efficiency: commissionEfficiency,
      current_rules_count: commissionRules?.length || 0,
      user_count: Object.keys(userMetrics).length,
    };

    // Generate AI suggestions
    if (!lovableApiKey) {
      // Return fallback suggestions without AI
      const suggestions = generateFallbackSuggestions(inputSignals, commissionRules || []);
      
      await supabase.from('ai_incentive_suggestions').insert(
        suggestions.map(s => ({
          suggestion_type: s.type,
          current_config: s.current,
          suggested_config: s.suggested,
          reasoning: s.reasoning,
          confidence_score: s.confidence,
          input_signals: inputSignals,
          status: 'pending',
          expires_at: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString(),
        }))
      );

      return new Response(JSON.stringify({ 
        success: true, 
        suggestions,
        disclaimer: 'AI-generated suggestions based on historical data analysis. Admin approval required.',
      }), {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    const systemPrompt = `You are an AI Sales Incentive Optimization expert. Analyze the provided sales and commission data to suggest optimal incentive structures.

CRITICAL RULES:
1. All suggestions are ADVISORY ONLY - they require human approval
2. Never suggest changes that could destabilize existing incentive structures
3. Focus on data-driven recommendations
4. Consider both sales team motivation and company profitability
5. Flag any suggestions with confidence below 60% as "Low Confidence"

OUTPUT FORMAT (JSON):
{
  "suggestions": [
    {
      "type": "slab_optimization" | "target_adjustment" | "team_individual_balance" | "bonus_structure",
      "current": { current configuration },
      "suggested": { suggested configuration },
      "reasoning": "explanation",
      "confidence": 0-100,
      "expected_impact": "description of expected impact"
    }
  ],
  "analysis_summary": "brief summary of findings",
  "risk_factors": ["list of risk factors to consider"]
}`;

    const userPrompt = `Analyze this incentive data and provide optimization suggestions:

CURRENT METRICS:
- Total Revenue: ₹${totalRevenue.toLocaleString()}
- Total Deals: ${totalDeals}
- Total Commissions Paid: ₹${totalCommissions.toLocaleString()}
- Deal Quality Rate: ${dealQualityRate.toFixed(1)}%
- Cancellation Rate: ${cancellationRate.toFixed(1)}%
- Commission Efficiency: ${commissionEfficiency.toFixed(2)}%

CURRENT COMMISSION RULES:
${JSON.stringify(commissionRules, null, 2)}

TOP PERFORMERS:
${Object.entries(userMetrics)
  .sort((a, b) => b[1].revenue - a[1].revenue)
  .slice(0, 5)
  .map(([id, m]) => {
    const profile = profiles?.find(p => p.id === id);
    return `- ${profile?.full_name || 'Unknown'}: ${m.deals} deals, ₹${m.revenue.toLocaleString()} revenue, ₹${m.commission.toLocaleString()} commission`;
  })
  .join('\n')}

Provide specific, actionable suggestions to optimize the incentive structure.`;

    const response = await fetch('https://ai.gateway.lovable.dev/v1/chat/completions', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${lovableApiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model: 'google/gemini-2.5-flash',
        messages: [
          { role: 'system', content: systemPrompt },
          { role: 'user', content: userPrompt },
        ],
      }),
    });

    if (!response.ok) {
      const errorText = await response.text();
      console.error('AI Gateway error:', errorText);
      
      // Fallback to rule-based suggestions
      const suggestions = generateFallbackSuggestions(inputSignals, commissionRules || []);
      return new Response(JSON.stringify({ 
        success: true, 
        suggestions,
        disclaimer: 'AI service unavailable. Showing rule-based suggestions.',
      }), {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    const aiResult = await response.json();
    const content = aiResult.choices?.[0]?.message?.content || '';
    
    let parsedResult;
    try {
      const jsonMatch = content.match(/\{[\s\S]*\}/);
      parsedResult = jsonMatch ? JSON.parse(jsonMatch[0]) : null;
    } catch {
      parsedResult = null;
    }

    if (parsedResult?.suggestions) {
      // Store suggestions in database
      await supabase.from('ai_incentive_suggestions').insert(
        parsedResult.suggestions.map((s: Record<string, unknown>) => ({
          suggestion_type: s.type,
          current_config: s.current,
          suggested_config: s.suggested,
          reasoning: s.reasoning,
          confidence_score: s.confidence,
          input_signals: inputSignals,
          status: 'pending',
          expires_at: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString(),
        }))
      );
    }

    return new Response(JSON.stringify({ 
      success: true, 
      ...parsedResult,
      inputSignals,
      disclaimer: 'AI-generated suggestions are advisory only. Admin approval required before implementation.',
    }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });

  } catch (error) {
    console.error('AI Incentive Optimization error:', error);
    return new Response(JSON.stringify({ 
      error: error instanceof Error ? error.message : 'Unknown error' 
    }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }
});

function generateFallbackSuggestions(
  metrics: Record<string, number>, 
  currentRules: Array<Record<string, unknown>>
): Array<{
  type: string;
  current: Record<string, unknown>;
  suggested: Record<string, unknown>;
  reasoning: string;
  confidence: number;
}> {
  const suggestions = [];

  // Commission efficiency suggestion
  if (metrics.commission_efficiency > 15) {
    suggestions.push({
      type: 'slab_optimization',
      current: { commission_efficiency: metrics.commission_efficiency },
      suggested: { target_efficiency: 12 },
      reasoning: 'Commission efficiency is above industry average. Consider adjusting slab thresholds.',
      confidence: 70,
    });
  }

  // High cancellation rate warning
  if (metrics.cancellation_rate > 10) {
    suggestions.push({
      type: 'bonus_structure',
      current: { cancellation_rate: metrics.cancellation_rate },
      suggested: { add_quality_bonus: true, quality_threshold: 95 },
      reasoning: 'High cancellation rate detected. Consider adding quality-based bonuses.',
      confidence: 75,
    });
  }

  // Team vs individual balance
  if (metrics.user_count > 5) {
    suggestions.push({
      type: 'team_individual_balance',
      current: { individual_focus: 100 },
      suggested: { individual_focus: 70, team_focus: 30 },
      reasoning: 'With growing team size, consider adding team-based incentives for collaboration.',
      confidence: 65,
    });
  }

  // Default suggestion if none generated
  if (suggestions.length === 0) {
    suggestions.push({
      type: 'target_adjustment',
      current: { status: 'healthy' },
      suggested: { action: 'maintain_current' },
      reasoning: 'Current incentive structure appears optimized. Continue monitoring.',
      confidence: 80,
    });
  }

  return suggestions;
}
