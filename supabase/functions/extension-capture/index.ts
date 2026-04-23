import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const authHeader = req.headers.get("Authorization");
    if (!authHeader?.startsWith("Bearer ")) {
      return new Response(
        JSON.stringify({ error: "Unauthorized" }),
        { status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const supabaseKey = Deno.env.get("SUPABASE_ANON_KEY")!;

    const supabase = createClient(supabaseUrl, supabaseKey, {
      global: { headers: { Authorization: authHeader } },
    });

    // Verify user
    const token = authHeader.replace("Bearer ", "");
    const { data: claimsData, error: claimsError } = await supabase.auth.getUser(token);

    if (claimsError || !claimsData?.user) {
      return new Response(
        JSON.stringify({ error: "Invalid token" }),
        { status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const userId = claimsData.user.id;

    // Get user profile for tenant
    const { data: profile } = await supabase
      .from("profiles")
      .select("tenant_id")
      .eq("id", userId)
      .single();

    if (!profile) {
      return new Response(
        JSON.stringify({ error: "User profile not found" }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const prospectData = await req.json();

    if (!prospectData.company_name) {
      return new Response(
        JSON.stringify({ error: "Company name is required" }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // Check rate limit (daily captures)
    const { data: settings } = await supabase
      .from("chrome_extension_settings")
      .select("daily_capture_limit")
      .eq("tenant_id", profile.tenant_id)
      .single();

    const dailyLimit = settings?.daily_capture_limit || 50;

    const today = new Date().toISOString().split("T")[0];
    const { count: todayCount } = await supabase
      .from("chrome_extension_logs")
      .select("*", { count: "exact", head: true })
      .eq("user_id", userId)
      .eq("action", "capture")
      .gte("created_at", `${today}T00:00:00`);

    if ((todayCount || 0) >= dailyLimit) {
      return new Response(
        JSON.stringify({ error: `Daily capture limit reached (${dailyLimit})` }),
        { status: 429, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // Check for duplicate by company name or website
    const { data: existing } = await supabase
      .from("ai_prospects")
      .select("id, company_name")
      .eq("tenant_id", profile.tenant_id)
      .or(`company_name.ilike.%${prospectData.company_name}%,website.eq.${prospectData.website || ''}`)
      .limit(1)
      .single();

    if (existing) {
      // Log as duplicate match
      await supabase.from("chrome_extension_logs").insert({
        user_id: userId,
        tenant_id: profile.tenant_id,
        action: "capture_duplicate",
        metadata: {
          source_url: prospectData.source_url,
          matched_prospect_id: existing.id,
          matched_name: existing.company_name,
        },
      });

      return new Response(
        JSON.stringify({ 
          warning: "Similar prospect already exists",
          existing_id: existing.id,
          existing_name: existing.company_name 
        }),
        { status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // Map signals to intent signals format
    const signalTypes = {
      hiring: "hiring",
      tech: "tech_adoption",
      growth: "expansion",
      funding: "funding",
    };

    const prospectId = crypto.randomUUID();

    // Create AI prospect record
    const insertPayload: Record<string, unknown> = {
      id: prospectId,
      company_name: prospectData.company_name,
      website: prospectData.website,
      industry: prospectData.industry,
      city: prospectData.city,
      employee_size_label: prospectData.employee_size_label,
      primary_contact_name: prospectData.primary_contact_name,
      primary_contact_title: prospectData.primary_contact_title,
      primary_contact_linkedin: prospectData.primary_contact_linkedin,
      primary_contact_email: prospectData.primary_contact_email,
      primary_contact_phone: prospectData.primary_contact_phone,
      data_source: "crm_lead",
      source_details: prospectData.source_url,
      created_by: userId,
      tenant_id: profile.tenant_id,
      status: "new",
    };
    if (prospectData.assigned_to) {
      insertPayload.assigned_to = prospectData.assigned_to;
      insertPayload.assigned_at = new Date().toISOString();
    }
    if (prospectData.service) {
      insertPayload.ai_recommended_services = [prospectData.service];
    }
    if (prospectData.notes) {
      insertPayload.ai_research_summary = prospectData.notes;
    }

    const { data: prospect, error: insertError } = await supabase
      .from("ai_prospects")
      .insert(insertPayload)
      .select()
      .single();

    if (insertError) {
      throw insertError;
    }

    // Attach tags via entity_tags
    if (Array.isArray(prospectData.tag_ids) && prospectData.tag_ids.length > 0) {
      const tagRows = prospectData.tag_ids
        .filter((t: unknown) => typeof t === "string" && t.length > 0)
        .map((tag_id: string) => ({
          entity_type: "ai_prospect",
          entity_id: prospect.id,
          tag_id,
          tagged_by: userId,
          tenant_id: profile.tenant_id,
        }));
      if (tagRows.length) {
        await supabase.from("entity_tags").insert(tagRows);
      }
    }

    // Add intent signals if detected
    if (prospectData.signals && prospectData.signals.length > 0) {
      const signalInserts = prospectData.signals.map((signal: any) => ({
        prospect_id: prospect.id,
        signal_type: signalTypes[signal.type as keyof typeof signalTypes] || "other",
        signal_title: signal.label,
        signal_source: "chrome_extension",
        is_active: true,
        strength: 70,
        tenant_id: profile.tenant_id,
      }));

      await supabase.from("ai_prospect_intent_signals").insert(signalInserts);
    }

    // Calculate lead score
    const { data: scoreData } = await supabase.rpc("calculate_ai_prospect_lead_score", {
      p_prospect_id: prospect.id,
    });

    // Mirror into the unified prospects table so captured records appear in the main Prospect UI
    const unifiedProspectPayload: Record<string, unknown> = {
      id: prospectId,
      tenant_id: profile.tenant_id,
      business_name: prospectData.company_name,
      contact_person: prospectData.primary_contact_name || null,
      mobile: prospectData.primary_contact_phone || "N/A",
      email: prospectData.primary_contact_email || null,
      city: prospectData.city || null,
      website: prospectData.website || null,
      assigned_to: prospectData.assigned_to || null,
      notes: prospectData.notes || null,
      description: prospectData.notes || null,
      source: "manual",
      source_detail: prospectData.source_url || null,
      status: "not_called",
      created_by_user_id: userId,
      ai_score: typeof scoreData === "number" ? scoreData : prospect.lead_score,
      intent_signal: Array.isArray(prospectData.signals) && prospectData.signals.length > 0
        ? (prospectData.signals[0]?.label || prospectData.signals[0]?.type || null)
        : null,
      service_category: prospectData.service || null,
      raw_data: {
        source: "chrome_extension",
        source_url: prospectData.source_url || null,
        captured_payload: prospectData,
      },
    };

    const { error: unifiedInsertError } = await supabase
      .from("prospects")
      .insert(unifiedProspectPayload);

    if (unifiedInsertError) {
      throw unifiedInsertError;
    }

    // Log the capture
    await supabase.from("chrome_extension_logs").insert({
      user_id: userId,
      tenant_id: profile.tenant_id,
      action: "capture",
      metadata: {
        prospect_id: prospect.id,
        source_url: prospectData.source_url,
        signals_count: prospectData.signals?.length || 0,
      },
    });

    return new Response(
      JSON.stringify({
        success: true,
        prospect_id: prospect.id,
        lead_score: scoreData || prospect.lead_score,
        message: "Prospect captured successfully",
      }),
      { headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  } catch (error) {
    console.error("Extension capture error:", error);
    return new Response(
      JSON.stringify({ error: error instanceof Error ? error.message : "Failed to capture prospect" }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});
