import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.39.3";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

interface EnrichmentRequest {
  prospectId?: string;
  prospectIds?: string[];
  enrichmentType: 'company_research' | 'intent_detection' | 'full_enrichment' | 'it_needs_analysis' | 'generate_outreach';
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
        // Get prospect data (primary from ai_prospects, fallback from prospects)
        let prospect: Record<string, any> | null = null;

        const { data: aiProspect } = await supabase
          .from("ai_prospects")
          .select("*")
          .eq("id", id)
          .maybeSingle();

        if (aiProspect) {
          prospect = aiProspect;
        } else {
          const { data: baseProspect, error: fetchBaseError } = await supabase
            .from("prospects")
            .select("*")
            .eq("id", id)
            .single();

          if (fetchBaseError || !baseProspect) {
            results.push({ id, success: false, error: "Prospect not found" });
            continue;
          }

          const inferredDomain = baseProspect.email?.includes("@")
            ? baseProspect.email.split("@")[1]?.toLowerCase()
            : null;

          const { data: seededAIProspect, error: seedError } = await supabase
            .from("ai_prospects")
            .upsert(
              {
                id: baseProspect.id,
                tenant_id: baseProspect.tenant_id,
                company_name: baseProspect.business_name,
                city: baseProspect.city,
                domain: inferredDomain,
                primary_contact_name: baseProspect.contact_person,
                primary_contact_email: baseProspect.email,
                primary_contact_phone: baseProspect.mobile,
                source_details: baseProspect.source_detail,
                ai_research_summary: baseProspect.notes,
                lead_score: baseProspect.ai_score,
                intent_level: baseProspect.intent_signal,
                enrichment_status: "pending",
                status: "new",
              },
              { onConflict: "id" }
            )
            .select("*")
            .single();

          if (seedError || !seededAIProspect) {
            results.push({ id, success: false, error: seedError?.message || "Failed to initialize AI profile" });
            continue;
          }

          prospect = seededAIProspect;
        }

        if (!prospect) {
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
          .update({ status: "enriching", enrichment_status: "in_progress" })
          .eq("id", id);

        // Build AI prompt based on enrichment type
        let systemPrompt = "";
        let userPrompt = "";

        // IT Needs Analysis (Core differentiator for Cybaem Nova AI)
        if (enrichmentType === "it_needs_analysis" || enrichmentType === "full_enrichment") {
          systemPrompt = `You are Cybaem Nova AI, an expert B2B IT sales intelligence analyst specializing in identifying companies that need IT services RIGHT NOW. You analyze company profiles, hiring patterns, tech stacks, and growth signals to detect active IT requirements. Focus on:
- Cloud/DevOps needs (AWS, Azure, GCP migrations)
- Cybersecurity gaps
- IT infrastructure scaling
- Software development needs
- Managed IT services
Be specific and actionable. Prioritize signals that indicate IMMEDIATE buying intent.`;
          
          userPrompt = `Analyze this B2B prospect for IT service needs and generate sales intelligence:

COMPANY PROFILE:
- Name: ${prospect.company_name}
- Website: ${prospect.website || "Not provided"}
- Industry: ${prospect.industry || "Unknown"}
- Sub-industry: ${prospect.sub_industry || "Not specified"}
- Location: ${prospect.city || ""}, ${prospect.country || "India"}
- Employee Size: ${prospect.employee_size_label || "Unknown"} (${prospect.employee_size_min || "?"}-${prospect.employee_size_max || "?"} employees)
- Company Type: ${prospect.company_type || "Unknown"}
- Tech Stack Detected: ${JSON.stringify(prospect.tech_stack || [])}

Provide a COMPREHENSIVE JSON response with this EXACT structure:
{
  "ai_research_summary": "3-4 paragraph executive summary covering: company overview, market position, technology maturity, and IT service opportunity potential",
  
  "ai_it_needs_summary": "Focused 2-paragraph summary of their likely IT pain points and how Cybaem Nova can help. Be specific about services.",
  
  "ai_business_challenges": ["List 5 likely business/tech challenges they face based on industry, size, and tech signals"],
  
  "ai_growth_focus_areas": ["List 4 areas where they're investing or growing that require IT support"],
  
  "ai_likely_service_needs": [
    {"service": "Service Name", "priority": "high|medium|low", "reason": "Why they need this"}
  ],
  
  "ai_recommended_services": [
    {"name": "Managed Cloud Services", "match_score": 85, "pitch_angle": "How to position this service"},
    {"name": "DevOps Support", "match_score": 75, "pitch_angle": "Specific value proposition"}
  ],
  
  "ai_sales_talking_points": ["5-6 specific conversation starters that reference their situation"],
  
  "it_signals_detected": [
    {
      "signal_category": "job_posting|tech_adoption|funding|expansion|migration|security|hiring_burst",
      "signal_title": "Brief title",
      "signal_detail": "Why this indicates IT need",
      "tech_stack_detected": ["AWS", "Docker"],
      "points_awarded": 10-30,
      "source_platform": "inferred"
    }
  ],
  
  "decision_makers_likely": [
    {
      "role_title": "CTO",
      "role_category": "cto|founder|it_head|devops|operations",
      "is_decision_maker": true,
      "approach_strategy": "How to reach this person"
    }
  ],
  
  "estimated_employee_range": {"min": 25, "max": 100, "label": "25-100"},
  "estimated_revenue_range": {"min": 1000000, "max": 5000000, "label": "$1M-$5M"},
  "company_type": "startup|sme|enterprise|agency",
  "sub_industry": "More specific classification",
  "tech_keywords": ["cloud", "devops", "security"],
  "detected_cloud_platform": "AWS|Azure|GCP|hybrid|none",
  "has_security_concern": true|false,
  "is_outsourcing_friendly": true|false,
  "overall_intent_level": "low|medium|high",
  "call_immediately": true|false,
  "call_reason": "Why to call now (if applicable)"
}`;
        }

        // Generate Outreach Templates
        if (enrichmentType === "generate_outreach") {
          systemPrompt = `You are an expert B2B sales copywriter for Cybaem Nova, an IT services company. Create personalized, professional outreach messages that:
- Reference specific company details and pain points
- Lead with value, not pitch
- Are concise and action-oriented
- Sound human, not AI-generated`;
          
          userPrompt = `Create personalized outreach templates for this prospect:

COMPANY: ${prospect.company_name}
INDUSTRY: ${prospect.industry || "Technology"}
SIZE: ${prospect.employee_size_label || "SME"}
IT NEEDS: ${prospect.ai_it_needs_summary || prospect.ai_research_summary || "General IT services"}
CHALLENGES: ${JSON.stringify(prospect.ai_business_challenges || [])}

Generate JSON with:
{
  "ai_personalized_opener": "2-sentence attention-grabbing opener referencing their specific situation",
  
  "ai_email_template": "Full email (subject + body) that's personalized, value-focused, under 150 words. Include clear CTA.",
  
  "ai_whatsapp_template": "Brief WhatsApp message (under 50 words) that's casual but professional. Include soft CTA."
}`;
        }

        // Standard company research (enhanced)
        if (enrichmentType === "company_research") {
          systemPrompt = `You are a B2B sales intelligence analyst for Cybaem Nova. Analyze company profiles and generate actionable sales insights focused on IT service opportunities.`;
          
          userPrompt = `Analyze this B2B prospect and provide sales intelligence:

Company: ${prospect.company_name}
Website: ${prospect.website || "Not provided"}
Industry: ${prospect.industry || "Unknown"}
Location: ${prospect.city || ""}, ${prospect.country || "India"}
Employee Size: ${prospect.employee_size_label || "Unknown"}

Provide JSON response:
{
  "ai_research_summary": "2-3 paragraph executive summary",
  "ai_business_challenges": ["3-5 business challenges"],
  "ai_growth_focus_areas": ["3-4 growth areas"],
  "ai_likely_service_needs": ["3-5 services they might need"],
  "ai_sales_talking_points": ["4-5 conversation starters"],
  "estimated_employee_range": {"min": number, "max": number, "label": "string"},
  "company_type": "startup|sme|enterprise|agency",
  "sub_industry": "specific classification"
}`;
        }

        // Intent detection
        if (enrichmentType === "intent_detection") {
          systemPrompt = "You are a B2B sales intelligence analyst specializing in identifying IT buying intent signals.";
          userPrompt = `Analyze this company for IT buying signals:

Company: ${prospect.company_name}
Industry: ${prospect.industry || "Unknown"}
Size: ${prospect.employee_size_label || "Unknown"}
Tech Stack: ${JSON.stringify(prospect.tech_stack || [])}

Provide intent analysis JSON:
{
  "intent_signals": [
    {
      "signal_type": "cloud_devops|cybersecurity|it_manager_hiring|tech_adoption|hiring|expansion|funding|office_expansion|tech_migration|general",
      "signal_title": "Signal title",
      "signal_description": "Why this indicates buying intent",
      "strength": 50-100,
      "confidence_score": 50-100
    }
  ],
  "overall_intent_level": "low|medium|high",
  "call_immediately": true|false,
  "recommended_approach": "Best outreach strategy"
}`;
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

          await supabase
            .from("ai_prospect_enrichment_logs")
            .update({
              status: "failed",
              error_message: `AI API error: ${aiResponse.status}`,
              completed_at: new Date().toISOString(),
            })
            .eq("id", logEntry?.id);

          // Also update prospect enrichment_status
          await supabase
            .from("ai_prospects")
            .update({ enrichment_status: "failed", status: "new" })
            .eq("id", id);

          continue;
        }

        const aiData = await aiResponse.json();
        const content = aiData.choices?.[0]?.message?.content;

        if (!content) {
          results.push({ id, success: false, error: "No AI response content" });

          await supabase
            .from("ai_prospect_enrichment_logs")
            .update({
              status: "failed",
              error_message: "No AI response content",
              completed_at: new Date().toISOString(),
            })
            .eq("id", logEntry?.id);

          await supabase
            .from("ai_prospects")
            .update({ enrichment_status: "failed" })
            .eq("id", id);

          continue;
        }

        // Parse AI response
        let parsedResponse;
        try {
          const jsonMatch = content.match(/```json\n?([\s\S]*?)\n?```/) || content.match(/```\n?([\s\S]*?)\n?```/);
          const jsonStr = jsonMatch ? jsonMatch[1] : content;
          parsedResponse = JSON.parse(jsonStr.trim());
        } catch (parseError) {
          console.error("Failed to parse AI response:", content);
          results.push({ id, success: false, error: "Failed to parse AI response" });

          await supabase
            .from("ai_prospect_enrichment_logs")
            .update({
              status: "failed",
              error_message: "Failed to parse AI response",
              completed_at: new Date().toISOString(),
            })
            .eq("id", logEntry?.id);

          await supabase
            .from("ai_prospects")
            .update({ enrichment_status: "failed" })
            .eq("id", id);

          continue;
        }

        // Update prospect with enriched data
        const updateData: Record<string, unknown> = {
          status: "enriched",
          enrichment_status: "completed",
          last_enriched_at: new Date().toISOString(),
          next_refresh_at: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString(),
          data_freshness_score: 100,
          last_activity_at: new Date().toISOString(),
        };

        // Map all response fields to update data
        const fieldMappings = [
          'ai_research_summary', 'ai_it_needs_summary', 'ai_business_challenges',
          'ai_growth_focus_areas', 'ai_likely_service_needs', 'ai_recommended_services',
          'ai_sales_talking_points', 'ai_personalized_opener', 'ai_email_template',
          'ai_whatsapp_template', 'tech_keywords', 'detected_cloud_platform',
          'has_security_concern', 'is_outsourcing_friendly', 'company_type', 'sub_industry'
        ];

        for (const field of fieldMappings) {
          if (parsedResponse[field] !== undefined) {
            updateData[field] = parsedResponse[field];
          }
        }

        if (parsedResponse.call_immediately !== undefined) {
          updateData.call_immediately = parsedResponse.call_immediately;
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

        await supabase
          .from("ai_prospects")
          .update(updateData)
          .eq("id", id);

        // Insert IT signals if detected
        if (parsedResponse.it_signals_detected && Array.isArray(parsedResponse.it_signals_detected)) {
          for (const signal of parsedResponse.it_signals_detected) {
            await supabase
              .from("ai_prospect_it_signals")
              .insert({
                prospect_id: id,
                tenant_id: prospect.tenant_id,
                signal_category: signal.signal_category || "tech_adoption",
                signal_title: signal.signal_title,
                signal_detail: signal.signal_detail,
                tech_stack_detected: signal.tech_stack_detected || [],
                points_awarded: signal.points_awarded || 10,
                source_platform: signal.source_platform || "ai_analysis",
              });
          }
        }

        // Insert intent signals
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

        // Insert decision makers
        if (parsedResponse.decision_makers_likely && Array.isArray(parsedResponse.decision_makers_likely)) {
          for (const dm of parsedResponse.decision_makers_likely) {
            await supabase
              .from("ai_prospect_decision_makers")
              .insert({
                prospect_id: id,
                tenant_id: prospect.tenant_id,
                full_name: dm.full_name || `${dm.role_title} (To be identified)`,
                role_title: dm.role_title,
                role_category: dm.role_category || "other",
                is_decision_maker: dm.is_decision_maker !== false,
                source: "ai_inferred",
              });
          }
        }

        // Recalculate lead scores
        await supabase.rpc("calculate_it_prospect_score", { p_prospect_id: id });

        // Calculate unified intent score for intent card (best effort)
        const { error: unifiedIntentError } = await supabase.rpc("calculate_unified_intent_score", {
          p_prospect_id: id,
        });
        if (unifiedIntentError) {
          console.warn("Unified intent scoring failed:", unifiedIntentError.message);
        }

        // Sync core AI score/intent back to prospects table used by list views
        const { data: refreshedAI } = await supabase
          .from("ai_prospects")
          .select("lead_score, intent_level, ai_research_summary")
          .eq("id", id)
          .maybeSingle();

        if (refreshedAI) {
          await supabase
            .from("prospects")
            .update({
              ai_score: refreshedAI.lead_score,
              intent_signal: refreshedAI.intent_level,
              notes: refreshedAI.ai_research_summary,
            })
            .eq("id", id);
        }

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
