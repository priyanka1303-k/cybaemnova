import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

interface InsightRequest {
  type: "sales_performance" | "service_profitability" | "weekly_summary" | "pipeline_risk" | "exit_risk";
}

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const supabaseKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const lovableApiKey = Deno.env.get("LOVABLE_API_KEY");
    
    if (!lovableApiKey) {
      throw new Error("LOVABLE_API_KEY is not configured");
    }

    const supabase = createClient(supabaseUrl, supabaseKey);
    const authHeader = req.headers.get("authorization");
    
    // Verify user is authenticated and is admin
    if (!authHeader) {
      return new Response(JSON.stringify({ error: "Unauthorized" }), {
        status: 401,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const { data: { user }, error: authError } = await supabase.auth.getUser(
      authHeader.replace("Bearer ", "")
    );

    if (authError || !user) {
      return new Response(JSON.stringify({ error: "Unauthorized" }), {
        status: 401,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // Check if user is admin
    const { data: roleData } = await supabase
      .from("user_roles")
      .select("role")
      .eq("user_id", user.id)
      .single();

    if (roleData?.role !== "admin") {
      return new Response(JSON.stringify({ error: "Admin access required" }), {
        status: 403,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const { type }: InsightRequest = await req.json();

    // Check if AI feature is enabled
    const { data: aiConfig } = await supabase
      .from("ai_configuration")
      .select("*")
      .eq("feature_key", type)
      .single();

    if (!aiConfig?.is_enabled) {
      return new Response(JSON.stringify({ error: "This AI feature is disabled" }), {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // Fetch relevant data based on insight type
    let contextData: Record<string, unknown> = {};
    let systemPrompt = "";

    const currentMonth = new Date().toISOString().slice(0, 7);
    const thirtyDaysAgo = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString();

    switch (type) {
      case "sales_performance": {
        const { data: closures } = await supabase
          .from("closures")
          .select("*, profiles:sales_executive_id(full_name)")
          .gte("created_at", thirtyDaysAgo);

        const { data: leads } = await supabase
          .from("leads")
          .select("*, profiles:sales_executive_id(full_name)")
          .gte("created_at", thirtyDaysAgo);

        const { data: profiles } = await supabase
          .from("profiles")
          .select("id, full_name, employee_status, salary, pod");

        contextData = { closures, leads, profiles };
        systemPrompt = `You are a Sales Performance AI Analyst. Analyze the sales data and provide:
1. Top 3 performers with key metrics
2. Bottom 3 performers needing attention
3. Performance trends (improving/declining)
4. Specific corrective actions for underperformers
5. Quick wins to boost team performance

Be specific with names and numbers. Format as structured insights.
Return a JSON object with: { insights: [{ title, summary, priority, recommendations }], confidence }`;
        break;
      }

      case "service_profitability": {
        const { data: closures } = await supabase
          .from("closures")
          .select("selected_services, amount, created_at")
          .gte("created_at", thirtyDaysAgo);

        const { data: services } = await supabase
          .from("services")
          .select("id, name, default_sla_hours");

        const { data: profiles } = await supabase
          .from("profiles")
          .select("id, full_name, salary, services_owned");

        contextData = { closures, services, profiles };
        systemPrompt = `You are a Service Profitability AI Analyst. Analyze service data and provide:
1. Revenue breakdown by service
2. Salary allocation per service (based on services_owned)
3. Profitability ranking
4. Clear recommendations: KILL (unprofitable), SCALE (high potential), MAINTAIN (stable)
5. Specific actions to improve profitability

Return a JSON object with: { insights: [{ service_name, revenue, recommendation, action, priority }], summary, confidence }`;
        break;
      }

      case "weekly_summary": {
        const weekAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString();
        
        const { data: closures } = await supabase
          .from("closures")
          .select("*")
          .gte("created_at", weekAgo);

        const { data: leads } = await supabase
          .from("leads")
          .select("*")
          .gte("created_at", weekAgo);

        const { data: slaItems } = await supabase
          .from("delivery_sla")
          .select("*")
          .gte("created_at", weekAgo);

        const { data: pipRecords } = await supabase
          .from("pip_records")
          .select("*")
          .eq("status", "active");

        contextData = { closures, leads, slaItems, pipRecords };
        systemPrompt = `You are a Weekly Business Review AI. Generate a concise weekly summary with:
1. Key Metrics: Revenue, deals, conversion rate
2. Top 5-7 insights (mix of wins, risks, opportunities)
3. One-line "Founder Focus This Week" recommendation
4. Critical alerts requiring immediate attention
5. Quick action items for the coming week

Return a JSON object with: { founder_focus, key_metrics, insights: [{ title, type, priority }], alerts, action_items, confidence }`;
        break;
      }

      case "pipeline_risk": {
        const { data: leads } = await supabase
          .from("leads")
          .select("*")
          .eq("is_converted", false)
          .eq("is_archived", false);

        const { data: founderPipeline } = await supabase
          .from("founder_pipeline")
          .select("*");

        contextData = { leads, founderPipeline };
        systemPrompt = `You are a Pipeline Risk AI Analyst. Analyze the sales pipeline and predict:
1. Deals likely to slip (30/60/90 day forecast)
2. Weak pipeline areas by source, stage, or owner
3. Conversion probability adjustments
4. Specific interventions to prevent slippage
5. Pipeline health score (0-100)

Return a JSON object with: { pipeline_health_score, at_risk_deals: [{ deal, risk_reason, mitigation }], weak_areas, recommendations, confidence }`;
        break;
      }

      case "exit_risk": {
        const { data: profiles } = await supabase
          .from("profiles")
          .select("id, full_name, employee_status, salary, start_date, pod");

        const { data: weeklyPerformance } = await supabase
          .from("weekly_performance")
          .select("*")
          .order("week_start", { ascending: false })
          .limit(100);

        const { data: pipRecords } = await supabase
          .from("pip_records")
          .select("*");

        const { data: warnings } = await supabase
          .from("performance_warnings")
          .select("*");

        contextData = { profiles, weeklyPerformance, pipRecords, warnings };
        systemPrompt = `You are an Employee Exit Risk AI Analyst. Predict exit probability based on:
1. Performance trends (consecutive misses)
2. PIP history
3. Warning history
4. Workload indicators
5. Tenure and engagement signals

For each at-risk employee, provide:
- Exit probability (%)
- Key risk factors
- Retention recommendations

Return a JSON object with: { at_risk_employees: [{ name, exit_probability, risk_factors, retention_actions }], overall_retention_score, confidence }`;
        break;
      }
    }

    // Call Lovable AI
    const aiResponse = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${lovableApiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: "google/gemini-3-flash-preview",
        messages: [
          { role: "system", content: systemPrompt },
          { 
            role: "user", 
            content: `Analyze this business data and provide insights:\n\n${JSON.stringify(contextData, null, 2)}\n\nProvide your analysis as a valid JSON object. Be specific with names, numbers, and actionable recommendations. Include a confidence score (0-1) based on data quality and completeness.` 
          },
        ],
        temperature: 0.3,
      }),
    });

    if (!aiResponse.ok) {
      if (aiResponse.status === 429) {
        return new Response(JSON.stringify({ error: "Rate limit exceeded. Please try again later." }), {
          status: 429,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }
      if (aiResponse.status === 402) {
        return new Response(JSON.stringify({ error: "AI credits exhausted. Please add funds." }), {
          status: 402,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }
      throw new Error(`AI gateway error: ${aiResponse.status}`);
    }

    const aiData = await aiResponse.json();
    const content = aiData.choices?.[0]?.message?.content;

    if (!content) {
      throw new Error("No content from AI");
    }

    // Parse AI response (handle potential JSON in markdown)
    let parsedContent;
    try {
      const jsonMatch = content.match(/```json\n?([\s\S]*?)\n?```/) || 
                        content.match(/```\n?([\s\S]*?)\n?```/);
      const jsonStr = jsonMatch ? jsonMatch[1] : content;
      parsedContent = JSON.parse(jsonStr.trim());
    } catch {
      parsedContent = { raw_response: content, confidence: 0.5 };
    }

    // Check confidence threshold
    const confidence = parsedContent.confidence || 0.5;
    const lowConfidence = confidence < aiConfig.confidence_threshold;

    // Store the insight
    const { data: insight, error: insertError } = await supabase
      .from("ai_insights")
      .insert({
        insight_type: type,
        title: getInsightTitle(type),
        summary: parsedContent.founder_focus || parsedContent.summary || "AI analysis complete",
        details: parsedContent,
        confidence_score: confidence,
        priority: lowConfidence ? "low" : determinePriority(parsedContent),
        recommendations: parsedContent.recommendations || parsedContent.action_items || [],
        expires_at: new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString(), // 24 hours
      })
      .select()
      .single();

    if (insertError) {
      console.error("Failed to store insight:", insertError);
    }

    return new Response(
      JSON.stringify({
        success: true,
        insight: {
          ...parsedContent,
          id: insight?.id,
          type,
          confidence,
          low_confidence_warning: lowConfidence,
          generated_at: new Date().toISOString(),
        },
      }),
      { headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  } catch (error) {
    console.error("AI Intelligence error:", error);
    return new Response(
      JSON.stringify({ error: error instanceof Error ? error.message : "Unknown error" }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});

function getInsightTitle(type: string): string {
  const titles: Record<string, string> = {
    sales_performance: "Sales Performance Analysis",
    service_profitability: "Service Profitability Report",
    weekly_summary: "Weekly Business Review",
    pipeline_risk: "Pipeline Risk Assessment",
    exit_risk: "Employee Retention Analysis",
  };
  return titles[type] || "AI Insight";
}

function determinePriority(data: Record<string, unknown>): string {
  // Simple heuristic - check for alerts or at-risk items
  const alerts = data.alerts as unknown[] | undefined;
  const atRiskEmployees = data.at_risk_employees as unknown[] | undefined;
  const atRiskDeals = data.at_risk_deals as unknown[] | undefined;
  const pipelineScore = data.pipeline_health_score as number | undefined;
  
  if ((alerts?.length || 0) > 0 || (atRiskEmployees?.length || 0) > 2 || (atRiskDeals?.length || 0) > 3) {
    return "high";
  }
  if (pipelineScore && pipelineScore < 50) {
    return "high";
  }
  return "medium";
}
