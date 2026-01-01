import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.89.0";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

// AI Governance Constants
const AI_DISCLAIMER = "AI suggestions are advisory only. Final decisions require human approval.";
const LOW_CONFIDENCE_THRESHOLD = 60;
const RATE_LIMIT_REQUESTS = 10;
const RATE_LIMIT_WINDOW_SECONDS = 300; // 5 minutes

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const { userId, action } = await req.json();
    const LOVABLE_API_KEY = Deno.env.get("LOVABLE_API_KEY");
    const SUPABASE_URL = Deno.env.get("SUPABASE_URL");
    const SUPABASE_SERVICE_ROLE_KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");

    if (!LOVABLE_API_KEY) throw new Error("LOVABLE_API_KEY not configured");

    const supabase = createClient(SUPABASE_URL!, SUPABASE_SERVICE_ROLE_KEY!);

    // Rate limiting check
    const { data: rateLimitOk, error: rateLimitError } = await supabase.rpc('check_rate_limit', {
      p_user_id: userId,
      p_action_type: `ai_${action}`,
      p_max_requests: RATE_LIMIT_REQUESTS,
      p_window_seconds: RATE_LIMIT_WINDOW_SECONDS,
    });

    if (rateLimitError) {
      console.error("Rate limit check error:", rateLimitError);
    }

    if (!rateLimitOk) {
      return new Response(JSON.stringify({ 
        error: "Rate limit exceeded. Please wait a few minutes before trying again.",
        retryAfter: RATE_LIMIT_WINDOW_SECONDS,
      }), {
        status: 429,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // Fetch user's historical performance data
    const { data: profile } = await supabase
      .from("profiles")
      .select("full_name")
      .eq("id", userId)
      .single();

    const { data: leads } = await supabase
      .from("leads")
      .select("id, created_at, call_status, interested_services")
      .eq("sales_executive_id", userId)
      .eq("is_archived", false); // Exclude archived leads

    const { data: closures } = await supabase
      .from("closures")
      .select("id, created_at, lead_id, amount, selected_services, payment_status")
      .eq("sales_executive_id", userId)
      .eq("payment_status", "received")
      .eq("is_archived", false); // Exclude archived closures

    const totalLeads = leads?.length || 0;
    const totalClosures = closures?.length || 0;
    const conversionRate = totalLeads > 0 ? ((totalClosures / totalLeads) * 100).toFixed(1) : 0;
    const totalRevenue = closures?.reduce((sum, c) => sum + (c.amount || 0), 0) || 0;

    // Calculate average closure time
    let avgClosureHours = 0;
    let closuresWithLeads = 0;
    closures?.forEach((closure) => {
      if (closure.lead_id) {
        const lead = leads?.find((l) => l.id === closure.lead_id);
        if (lead) {
          const hours = (new Date(closure.created_at).getTime() - new Date(lead.created_at).getTime()) / (1000 * 60 * 60);
          avgClosureHours += hours;
          closuresWithLeads++;
        }
      }
    });
    avgClosureHours = closuresWithLeads > 0 ? avgClosureHours / closuresWithLeads : 0;

    // Calculate recent trends (last 30 days)
    const thirtyDaysAgo = new Date();
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
    const recentClosures = closures?.filter((c) => new Date(c.created_at) > thirtyDaysAgo) || [];
    const recentLeads = leads?.filter((l) => new Date(l.created_at) > thirtyDaysAgo) || [];

    // Data factors for explainability
    const dataFactors = {
      historicalConversionRate: { weight: 35, value: conversionRate },
      recent30DayPerformance: { weight: 30, value: recentClosures.length },
      closureSpeed: { weight: 20, value: Math.round(avgClosureHours) },
      marketTrends: { weight: 15, value: "analyzed" },
    };

    let prompt = "";
    let systemPrompt = "";

    if (action === "predict") {
      systemPrompt = `You are an AI sales performance analyst for a CRM system. Analyze the sales data and provide predictions.
      
IMPORTANT GOVERNANCE RULES:
- You are providing ADVISORY predictions only
- All predictions require human review before action
- Include confidence level in all outputs
- Mark predictions with confidence < ${LOW_CONFIDENCE_THRESHOLD}% as "Low Confidence"
- Never recommend automatic financial actions

IMPORTANT: Respond with ONLY valid JSON, no markdown, no code blocks, no extra text.
The JSON must have this exact structure:
{
  "next7DaysDeals": number,
  "next30DaysDeals": number,
  "expectedRevenueMin": number,
  "expectedRevenueMax": number,
  "dailyTargetProbability": number (0-100),
  "monthlyTargetProbability": number (0-100),
  "confidencePercent": number (0-100),
  "riskLevel": "Low" | "Medium" | "High",
  "insights": ["string", "string", "string"],
  "disclaimer": "${AI_DISCLAIMER}",
  "dataFactors": object with factors used
}`;

      prompt = `Analyze this sales executive's performance and predict future performance:

Name: ${profile?.full_name || "Unknown"}
Total Leads: ${totalLeads}
Total Closures: ${totalClosures}
Conversion Rate: ${conversionRate}%
Total Revenue: ₹${totalRevenue.toLocaleString()}
Avg Closure Time: ${Math.round(avgClosureHours)} hours
Recent 30-day Closures: ${recentClosures.length}
Recent 30-day Leads: ${recentLeads.length}
Daily Target: 4 deals
Monthly Target: 80 deals

Data Factors Used:
${JSON.stringify(dataFactors, null, 2)}

Based on historical trends, predict:
1. Expected deals in next 7 and 30 days
2. Expected revenue range
3. Probability of meeting targets (daily 4 deals, monthly 80 deals)
4. Risk level and confidence
5. Include data factors in response for explainability`;

    } else if (action === "coach") {
      systemPrompt = `You are an AI sales coach for a CRM system. Provide personalized, actionable coaching tips.

IMPORTANT GOVERNANCE RULES:
- You are providing ADVISORY suggestions only
- All suggestions require human judgment
- Never suggest automating financial decisions
- Never suggest changing prices or contracts

IMPORTANT: Respond with ONLY valid JSON, no markdown, no code blocks, no extra text.
The JSON must have this exact structure:
{
  "suggestions": [
    {
      "title": "string (max 50 chars)",
      "description": "string (max 150 chars)",
      "priority": "high" | "medium" | "low",
      "category": "conversion" | "speed" | "follow-up" | "service-focus"
    }
  ],
  "topStrength": "string (max 100 chars)",
  "focusArea": "string (max 100 chars)",
  "disclaimer": "${AI_DISCLAIMER}"
}`;

      prompt = `Generate personalized coaching suggestions for this sales executive:

Name: ${profile?.full_name || "Unknown"}
Conversion Rate: ${conversionRate}%
Avg Closure Time: ${Math.round(avgClosureHours)} hours
Total Deals This Month: ${recentClosures.length}
Daily Target: 4 deals (${recentClosures.length >= 4 ? "Met" : "Not Met"})

Provide 3-5 actionable coaching tips based on:
- If conversion rate < 20%, focus on qualification
- If closure time > 72 hours, focus on faster follow-up
- If targets not met, provide motivation and tactics`;
    }

    console.log("Calling Lovable AI with prompt:", prompt.substring(0, 200));

    const response = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${LOVABLE_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: "google/gemini-2.5-flash",
        messages: [
          { role: "system", content: systemPrompt },
          { role: "user", content: prompt },
        ],
      }),
    });

    if (!response.ok) {
      if (response.status === 429) {
        return new Response(JSON.stringify({ error: "AI rate limit exceeded. Please try again later." }), {
          status: 429,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }
      if (response.status === 402) {
        return new Response(JSON.stringify({ error: "AI credits depleted. Please add credits." }), {
          status: 402,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }
      const errorText = await response.text();
      console.error("AI Gateway error:", response.status, errorText);
      throw new Error(`AI Gateway error: ${response.status}`);
    }

    const data = await response.json();
    const content = data.choices?.[0]?.message?.content;

    console.log("AI Response:", content?.substring(0, 500));

    // Parse JSON from response
    let result;
    try {
      // Clean the response - remove markdown code blocks if present
      let cleanContent = content?.trim() || "{}";
      if (cleanContent.startsWith("```json")) {
        cleanContent = cleanContent.replace(/```json\n?/, "").replace(/\n?```$/, "");
      } else if (cleanContent.startsWith("```")) {
        cleanContent = cleanContent.replace(/```\n?/, "").replace(/\n?```$/, "");
      }
      result = JSON.parse(cleanContent);
      
      // Ensure disclaimer is always present
      result.disclaimer = AI_DISCLAIMER;
      
      // Add data factors for explainability
      if (action === "predict") {
        result.dataFactors = dataFactors;
        result.generatedAt = new Date().toISOString();
      }
    } catch (e) {
      console.error("Failed to parse AI response:", e, content);
      // Return fallback data
      if (action === "predict") {
        result = {
          next7DaysDeals: Math.round(recentClosures.length / 4),
          next30DaysDeals: recentClosures.length,
          expectedRevenueMin: recentClosures.length * 12000,
          expectedRevenueMax: recentClosures.length * 18000,
          dailyTargetProbability: Number(conversionRate) > 15 ? 60 : 30,
          monthlyTargetProbability: Number(conversionRate) > 15 ? 50 : 20,
          confidencePercent: 50, // Lower confidence for fallback
          riskLevel: Number(conversionRate) < 15 ? "High" : "Medium",
          insights: ["Based on historical data", "Continue current pace", "Focus on conversion improvement"],
          disclaimer: AI_DISCLAIMER,
          dataFactors: dataFactors,
          generatedAt: new Date().toISOString(),
          isFallback: true,
        };
      } else {
        result = {
          suggestions: [
            { title: "Improve Follow-up Speed", description: "Respond to leads within 2 hours", priority: "high", category: "speed" },
            { title: "Focus on High-Value Services", description: "Prioritize services with better margins", priority: "medium", category: "service-focus" },
          ],
          topStrength: "Consistent performance",
          focusArea: "Conversion rate improvement",
          disclaimer: AI_DISCLAIMER,
          isFallback: true,
        };
      }
    }

    // Cache the result
    if (action === "predict") {
      await supabase.from("ai_performance_predictions").upsert({
        user_id: userId,
        prediction_type: "sales",
        predictions: result,
        generated_at: new Date().toISOString(),
        expires_at: new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString(),
      }, { onConflict: "user_id,prediction_type" });
    } else if (action === "coach") {
      await supabase.from("ai_coaching_suggestions").upsert({
        user_id: userId,
        suggestions: result,
        generated_at: new Date().toISOString(),
        expires_at: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString(),
      }, { onConflict: "user_id" });
    }

    return new Response(JSON.stringify({ success: true, data: result }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (error) {
    console.error("AI Sales Coach error:", error);
    return new Response(JSON.stringify({ error: error instanceof Error ? error.message : "Unknown error" }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
