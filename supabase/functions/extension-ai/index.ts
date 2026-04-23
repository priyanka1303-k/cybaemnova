import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

const LOVABLE_AI_URL = "https://ai.gateway.lovable.dev/v1/chat/completions";
const DEFAULT_MODEL = "google/gemini-2.5-flash";

function jsonResponse(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });
}

async function callAI(apiKey: string, system: string, user: string, opts: {
  json?: boolean;
  maxTokens?: number;
} = {}): Promise<{ ok: true; text: string } | { ok: false; status: number; error: string }> {
  const body: Record<string, unknown> = {
    model: DEFAULT_MODEL,
    messages: [
      { role: "system", content: system },
      { role: "user", content: user },
    ],
    max_tokens: opts.maxTokens ?? 600,
  };
  if (opts.json) {
    body.response_format = { type: "json_object" };
  }
  const r = await fetch(LOVABLE_AI_URL, {
    method: "POST",
    headers: { Authorization: `Bearer ${apiKey}`, "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  if (!r.ok) {
    const t = await r.text().catch(() => "");
    return { ok: false, status: r.status, error: t || `AI request failed (${r.status})` };
  }
  const data = await r.json();
  const text = data?.choices?.[0]?.message?.content ?? "";
  return { ok: true, text };
}

function safeParseJSON<T = unknown>(text: string): T | null {
  try {
    return JSON.parse(text) as T;
  } catch {
    const m = text.match(/\{[\s\S]*\}/);
    if (m) {
      try { return JSON.parse(m[0]) as T; } catch { /* ignore */ }
    }
    return null;
  }
}

const SERVICES_LINE = `Cybaem Nova Services: IT Infrastructure Management, Managed IT Services / AMC, Cloud Services & DevOps, Cybersecurity, Website Development, Digital Marketing, IT Staff Augmentation.`;

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const authHeader = req.headers.get("Authorization");
    if (!authHeader?.startsWith("Bearer ")) {
      return jsonResponse({ error: "Unauthorized" }, 401);
    }

    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const supabaseKey = Deno.env.get("SUPABASE_ANON_KEY")!;
    const LOVABLE_API_KEY = Deno.env.get("LOVABLE_API_KEY");
    if (!LOVABLE_API_KEY) {
      return jsonResponse({ error: "AI service not configured" }, 500);
    }

    const supabase = createClient(supabaseUrl, supabaseKey, {
      global: { headers: { Authorization: authHeader } },
    });

    const token = authHeader.replace("Bearer ", "");
    const { data: claimsData, error: claimsError } = await supabase.auth.getUser(token);
    if (claimsError || !claimsData?.user) {
      return jsonResponse({ error: "Invalid token" }, 401);
    }
    const userId = claimsData.user.id;

    const payload = await req.json().catch(() => ({}));
    const action: string = payload.action || payload.queryType || "needs";

    const { data: profile } = await supabase
      .from("profiles")
      .select("tenant_id, full_name")
      .eq("id", userId)
      .single();
    const tenantId = profile?.tenant_id;

    const { data: settings } = await supabase
      .from("chrome_extension_settings")
      .select("ai_enabled")
      .eq("tenant_id", tenantId)
      .maybeSingle();
    if (settings && settings.ai_enabled === false) {
      return jsonResponse({ error: "AI assist is disabled for your organization" }, 403);
    }

    // ============= NEW: Intent detection on a LinkedIn post =============
    if (action === "intent") {
      const text: string = (payload.text || "").toString().slice(0, 4000);
      const author: string = (payload.author || "").toString().slice(0, 200);
      if (text.length < 10) {
        return jsonResponse({ error: "Post text too short" }, 400);
      }
      const sys = `You are a B2B intent-analysis engine. ${SERVICES_LINE}
Return STRICT JSON only with the schema:
{
  "intent_score": number (0-100),
  "is_high_intent": boolean,
  "intent_type": "looking_for_service" | "asking_recommendation" | "hiring" | "complaint" | "general",
  "service_required": string,
  "suggested_service": string,
  "industry": string,
  "urgency": "low" | "medium" | "high",
  "priority_tag": "Hot" | "Warm" | "Cold",
  "summary": string (under 40 words),
  "outreach_hook": string (one sentence the SDR could open with)
}`;
      const usr = `Author: ${author}\nPost:\n"""${text}"""\n\nAnalyze the post for B2B buying intent.`;
      const r = await callAI(LOVABLE_API_KEY, sys, usr, { json: true, maxTokens: 500 });
      if (!r.ok) return jsonResponse({ error: r.error }, r.status);
      const parsed = safeParseJSON<Record<string, unknown>>(r.text) ?? { intent_score: 0, is_high_intent: false };
      await supabase.from("chrome_extension_logs").insert({
        user_id: userId, tenant_id: tenantId, action: "ai_intent",
        metadata: { author, score: parsed.intent_score, type: parsed.intent_type },
      });
      return jsonResponse({ result: parsed });
    }

    // ============= NEW: AI profile summary =============
    if (action === "profile_summary") {
      const ctx = payload.context || {};
      const sys = `You are a B2B sales-intelligence analyst. ${SERVICES_LINE}
Return STRICT JSON only:
{
  "who_they_are": string (1-2 sentences),
  "what_they_need": string (1-2 sentences, IT-services lens),
  "business_potential": "Low" | "Medium" | "High",
  "potential_reason": string,
  "best_fit_service": string,
  "icebreaker": string (one personalised line),
  "talking_points": string[] (max 4 short bullets)
}`;
      const usr = `Name: ${ctx.name || "Unknown"}
Title: ${ctx.title || "Unknown"}
Company: ${ctx.company || "Unknown"}
Location: ${ctx.location || "Unknown"}
About: ${(ctx.about || "").toString().slice(0, 1500)}
Recent experience: ${(ctx.experience || "").toString().slice(0, 1000)}`;
      const r = await callAI(LOVABLE_API_KEY, sys, usr, { json: true, maxTokens: 700 });
      if (!r.ok) return jsonResponse({ error: r.error }, r.status);
      const parsed = safeParseJSON<Record<string, unknown>>(r.text) ?? {};
      await supabase.from("chrome_extension_logs").insert({
        user_id: userId, tenant_id: tenantId, action: "ai_profile_summary",
        metadata: { company: ctx.company, name: ctx.name },
      });
      return jsonResponse({ result: parsed });
    }

    // ============= NEW: Bulk import preview/save =============
    if (action === "bulk_import") {
      const profiles: Array<Record<string, unknown>> = Array.isArray(payload.profiles) ? payload.profiles : [];
      if (!profiles.length) return jsonResponse({ error: "No profiles provided" }, 400);
      const cap = Math.min(profiles.length, 50);
      const list = profiles.slice(0, cap);

      // Duplicate detection by linkedin URL or name+company
      const linkedins = list
        .map((p) => (p.linkedin || p.contact_linkedin || "").toString().trim())
        .filter(Boolean);
      const { data: existingByLi } = linkedins.length
        ? await supabase
            .from("ai_prospects")
            .select("id, primary_contact_linkedin, company_name, primary_contact_name")
            .eq("tenant_id", tenantId)
            .in("primary_contact_linkedin", linkedins)
        : { data: [] as Array<Record<string, unknown>> };
      const dupSet = new Set(((existingByLi || []) as Array<Record<string, unknown>>)
        .map((r) => (r.primary_contact_linkedin || "").toString()));

      const dryRun = payload.dry_run === true;
      const tagIds: string[] = Array.isArray(payload.tag_ids) ? payload.tag_ids : [];
      const assignedTo: string | null = payload.assigned_to || null;

      const results: Array<Record<string, unknown>> = [];
      for (const p of list) {
        const linkedin = (p.linkedin || p.contact_linkedin || "").toString().trim();
        const name = (p.name || p.contact_name || "").toString().trim();
        const company = (p.company || p.company_name || "Unknown Company").toString().trim();
        const isDup = linkedin && dupSet.has(linkedin);
        const item: Record<string, unknown> = {
          linkedin, name, company,
          title: p.title || p.contact_title || "",
          location: p.location || "",
          duplicate: isDup,
          status: isDup ? "skipped_duplicate" : (dryRun ? "preview" : "pending"),
        };
        if (!dryRun && !isDup) {
          const insertPayload: Record<string, unknown> = {
            company_name: company,
            primary_contact_name: name || null,
            primary_contact_title: item.title || null,
            primary_contact_linkedin: linkedin || null,
            city: item.location || null,
            data_source: "chrome_extension",
            source_details: linkedin || (p.source_url || ""),
            created_by: userId,
            tenant_id: tenantId,
            status: "new",
          };
          if (assignedTo) {
            insertPayload.assigned_to = assignedTo;
            insertPayload.assigned_at = new Date().toISOString();
          }
          const { data: inserted, error: insErr } = await supabase
            .from("ai_prospects")
            .insert(insertPayload)
            .select("id")
            .single();
          if (insErr || !inserted) {
            item.status = "failed";
            item.error = insErr?.message || "insert failed";
          } else {
            item.status = "created";
            item.prospect_id = inserted.id;
            if (tagIds.length) {
              await supabase.from("entity_tags").insert(
                tagIds.map((tag_id) => ({
                  entity_type: "ai_prospect",
                  entity_id: inserted.id,
                  tag_id,
                  tagged_by: userId,
                  tenant_id: tenantId,
                }))
              );
            }
          }
        }
        results.push(item);
      }

      const created = results.filter((r) => r.status === "created").length;
      const duplicates = results.filter((r) => r.duplicate).length;
      await supabase.from("chrome_extension_logs").insert({
        user_id: userId, tenant_id: tenantId,
        action: dryRun ? "bulk_preview" : "bulk_import",
        metadata: { count: results.length, created, duplicates },
      });
      return jsonResponse({
        results,
        summary: { total: results.length, created, duplicates, skipped: results.length - created - duplicates },
      });
    }

    // ============= LEGACY: needs / service / linkedin / email (unchanged) =============
    const queryType = action;
    const context = payload.context || {};
    const companyInfo = `Company: ${context.companyName || "Unknown"}
Industry: ${context.industry || "Unknown"}
Location: ${context.location || "Unknown"}
Signals: ${context.signals?.map((s: { label: string }) => s.label).join(", ") || "None detected"}`;

    const systemPrompt = `You are a B2B sales intelligence assistant for Cybaem Nova, an IT services company.
${SERVICES_LINE}
Be concise, actionable, and sales-focused. Keep responses under 150 words.`;

    let userPrompt: string;
    switch (queryType) {
      case "needs":
        userPrompt = `${companyInfo}\n\nBased on this company profile, assess if they likely need IT services. Provide YES/NO with 2-3 bullet reasons.`;
        break;
      case "service":
        userPrompt = `${companyInfo}\n\nWhat Cybaem Nova service best fits? Give: 1) Primary service 2) Secondary service 3) One-line value prop for each.`;
        break;
      case "linkedin":
        userPrompt = `${companyInfo}\nSender: ${profile?.full_name || "Sales Executive"} from Cybaem Nova\n\nWrite a LinkedIn message under 100 words: reference something specific, mention a relevant service, soft ask.`;
        break;
      case "email":
        userPrompt = `${companyInfo}\nSender: ${profile?.full_name || "Sales Executive"} from Cybaem Nova\n\nWrite a cold email under 150 words.\nFormat:\nSubject: [subject]\n[email body]`;
        break;
      default:
        userPrompt = `${companyInfo}\n\nProvide a quick sales-intelligence summary.`;
    }

    const r = await callAI(LOVABLE_API_KEY, systemPrompt, userPrompt, { maxTokens: 500 });
    if (!r.ok) return jsonResponse({ error: r.error }, r.status);

    await supabase.from("chrome_extension_logs").insert({
      user_id: userId, tenant_id: tenantId, action: "ai_query",
      metadata: { query_type: queryType, company_name: context.companyName },
    });

    return jsonResponse({ response: r.text });
  } catch (error) {
    console.error("Extension AI error:", error);
    return jsonResponse({ error: error instanceof Error ? error.message : "AI request failed" }, 500);
  }
});
