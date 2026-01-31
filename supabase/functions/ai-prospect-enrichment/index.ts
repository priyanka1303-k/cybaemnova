import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.39.3";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

interface EnrichmentRequest {
  prospectId?: string;
  prospectIds?: string[];
  enrichmentType: 'company_research' | 'intent_detection' | 'full_enrichment';
}

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const LOVABLE_API_KEY = Deno.env.get("LOVABLE_API_KEY");
    if (!LOVABLE_API_KEY) {
      throw new Error("LOVABLE_API_KEY is not configured");
    }

    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const supabaseServiceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const supabase = createClient(supabaseUrl, supabaseServiceKey);

    const { prospectId, prospectIds, enrichmentType } = await req.json() as EnrichmentRequest;
    
    const idsToProcess = prospectIds || (prospectId ? [prospectId] : []);
    
    if (idsToProcess.length === 0) {
      return new Response(
        JSON.stringify({ error: "No prospect IDs provided" }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const results: Array<{ id: string; success: boolean; error?: string }> = [];

    for (const id of idsToProcess) {
      try {
        // Get prospect data
        const { data: prospect, error: fetchError } = await supabase
          .from("ai_prospects")
          .select("*")
          .eq("id", id)
          .single();

        if (fetchError || !prospect) {
          results.push({ id, success: false, error: "Prospect not found" });
          continue;
        }

        // Log enrichment start
        const { data: logEntry } = await supabase
          .from("ai_prospect_enrichment_logs")
          .insert({
            prospect_id: id,
            enrichment_source: "lovable_ai",
            enrichment_type: enrichmentType,
            status: "in_progress",
            tenant_id: prospect.tenant_id,
          })
          .select()
          .single();

        // Update prospect status
        await supabase
          .from("ai_prospects")
          .update({ status: "enriching" })
          .eq("id", id);

        // Build AI prompt based on enrichment type
        let systemPrompt = "";
        let userPrompt = "";

        if (enrichmentType === "company_research" || enrichmentType === "full_enrichment") {
          systemPrompt = `You are a B2B sales intelligence analyst. Analyze the provided company information and generate actionable insights for sales teams. Be specific, practical, and focus on information that helps close deals.`;
          
          userPrompt = `Analyze this B2B prospect and provide sales intelligence:

Company: ${prospect.company_name}
Website: ${prospect.website || "Not provided"}
Industry: ${prospect.industry || "Unknown"}
Location: ${prospect.city || ""}, ${prospect.country || "India"}
Employee Size: ${prospect.employee_size_label || "Unknown"}

Provide a JSON response with EXACTLY this structure:
{
  "ai_research_summary": "2-3 paragraph executive summary of the company, their market position, and sales opportunity potential",
  "ai_business_challenges": ["List 3-5 likely business challenges they face based on industry and size"],
  "ai_growth_focus_areas": ["List 3-4 areas where they're likely investing or growing"],
  "ai_likely_service_needs": ["List 3-5 services/products they might need based on their profile"],
  "ai_sales_talking_points": ["List 4-5 specific conversation starters or value propositions for sales calls"],
  "estimated_employee_range": {"min": number, "max": number, "label": "e.g. 50-200"},
  "estimated_revenue_range": {"min": number, "max": number, "label": "e.g. $1M-$5M"},
  "company_type": "startup|sme|enterprise|agency",
  "sub_industry": "More specific industry classification"
}`;
        }

        if (enrichmentType === "intent_detection" || enrichmentType === "full_enrichment") {
          const intentPrompt = `
Based on the company profile, identify potential buying signals and intent indicators:

Company: ${prospect.company_name}
Industry: ${prospect.industry || "Unknown"}
Size: ${prospect.employee_size_label || "Unknown"}

Provide intent signals in this JSON structure:
{
  "intent_signals": [
    {
      "signal_type": "hiring|tech_adoption|expansion|cost_saving|vendor_change|funding|general",
      "signal_title": "Brief title of the signal",
      "signal_description": "Why this indicates buying intent",
      "strength": 50-100,
      "confidence_score": 50-100
    }
  ],
  "overall_intent_level": "low|medium|high",
  "recommended_approach": "Best way to approach this prospect"
}`;
          
          if (enrichmentType === "intent_detection") {
            systemPrompt = "You are a B2B sales intelligence analyst specializing in identifying buying intent signals.";
            userPrompt = intentPrompt;
          } else {
            userPrompt += "\n\nAdditionally, " + intentPrompt;
          }
        }

        // Call Lovable AI
        const aiResponse = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
          method: "POST",
          headers: {
            Authorization: `Bearer ${LOVABLE_API_KEY}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            model: "google/gemini-3-flash-preview",
            messages: [
              { role: "system", content: systemPrompt },
              { role: "user", content: userPrompt },
            ],
            temperature: 0.3,
          }),
        });

        if (!aiResponse.ok) {
          const errorText = await aiResponse.text();
          console.error("AI API error:", aiResponse.status, errorText);
          
          if (aiResponse.status === 429) {
            results.push({ id, success: false, error: "Rate limit exceeded, please try again later" });
          } else if (aiResponse.status === 402) {
            results.push({ id, success: false, error: "AI credits exhausted, please add credits" });
          } else {
            results.push({ id, success: false, error: `AI API error: ${aiResponse.status}` });
          }

          // Update log with error
          await supabase
            .from("ai_prospect_enrichment_logs")
            .update({
              status: "failed",
              error_message: `AI API error: ${aiResponse.status}`,
              completed_at: new Date().toISOString(),
            })
            .eq("id", logEntry?.id);

          continue;
        }

        const aiData = await aiResponse.json();
        const content = aiData.choices?.[0]?.message?.content;

        if (!content) {
          results.push({ id, success: false, error: "No AI response content" });
          continue;
        }

        // Parse AI response (handle markdown code blocks)
        let parsedResponse;
        try {
          const jsonMatch = content.match(/```json\n?([\s\S]*?)\n?```/) || content.match(/```\n?([\s\S]*?)\n?```/);
          const jsonStr = jsonMatch ? jsonMatch[1] : content;
          parsedResponse = JSON.parse(jsonStr.trim());
        } catch (parseError) {
          console.error("Failed to parse AI response:", content);
          results.push({ id, success: false, error: "Failed to parse AI response" });
          continue;
        }

        // Update prospect with enriched data
        const updateData: Record<string, unknown> = {
          status: "enriched",
          last_enriched_at: new Date().toISOString(),
          next_refresh_at: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString(), // 30 days
          data_freshness_score: 100,
        };

        if (parsedResponse.ai_research_summary) {
          updateData.ai_research_summary = parsedResponse.ai_research_summary;
        }
        if (parsedResponse.ai_business_challenges) {
          updateData.ai_business_challenges = parsedResponse.ai_business_challenges;
        }
        if (parsedResponse.ai_growth_focus_areas) {
          updateData.ai_growth_focus_areas = parsedResponse.ai_growth_focus_areas;
        }
        if (parsedResponse.ai_likely_service_needs) {
          updateData.ai_likely_service_needs = parsedResponse.ai_likely_service_needs;
        }
        if (parsedResponse.ai_sales_talking_points) {
          updateData.ai_sales_talking_points = parsedResponse.ai_sales_talking_points;
        }
        if (parsedResponse.estimated_employee_range) {
          updateData.employee_size_min = parsedResponse.estimated_employee_range.min;
          updateData.employee_size_max = parsedResponse.estimated_employee_range.max;
          updateData.employee_size_label = parsedResponse.estimated_employee_range.label;
        }
        if (parsedResponse.estimated_revenue_range) {
          updateData.revenue_range_min = parsedResponse.estimated_revenue_range.min;
          updateData.revenue_range_max = parsedResponse.estimated_revenue_range.max;
          updateData.revenue_range_label = parsedResponse.estimated_revenue_range.label;
        }
        if (parsedResponse.company_type) {
          updateData.company_type = parsedResponse.company_type;
        }
        if (parsedResponse.sub_industry) {
          updateData.sub_industry = parsedResponse.sub_industry;
        }

        await supabase
          .from("ai_prospects")
          .update(updateData)
          .eq("id", id);

        // Insert intent signals if detected
        if (parsedResponse.intent_signals && Array.isArray(parsedResponse.intent_signals)) {
          for (const signal of parsedResponse.intent_signals) {
            await supabase
              .from("ai_prospect_intent_signals")
              .insert({
                prospect_id: id,
                tenant_id: prospect.tenant_id,
                signal_type: signal.signal_type || "general",
                signal_title: signal.signal_title,
                signal_description: signal.signal_description,
                strength: signal.strength || 50,
                confidence_score: signal.confidence_score || 50,
                signal_source: "ai_analysis",
              });
          }
        }

        // Recalculate lead score
        await supabase.rpc("calculate_ai_prospect_lead_score", { p_prospect_id: id });

        // Update enrichment log
        await supabase
          .from("ai_prospect_enrichment_logs")
          .update({
            status: "completed",
            fields_updated: Object.keys(updateData),
            new_values: updateData,
            response_payload: parsedResponse,
            completed_at: new Date().toISOString(),
          })
          .eq("id", logEntry?.id);

        results.push({ id, success: true });
      } catch (prospectError) {
        console.error(`Error processing prospect ${id}:`, prospectError);
        results.push({ 
          id, 
          success: false, 
          error: prospectError instanceof Error ? prospectError.message : "Unknown error" 
        });
      }
    }

    const successCount = results.filter(r => r.success).length;
    
    return new Response(
      JSON.stringify({
        success: true,
        processed: results.length,
        successful: successCount,
        failed: results.length - successCount,
        results,
      }),
      { status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  } catch (error) {
    console.error("Enrichment error:", error);
    const errorMessage = error instanceof Error ? error.message : "Unknown error";
    return new Response(
      JSON.stringify({ success: false, error: errorMessage }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});
