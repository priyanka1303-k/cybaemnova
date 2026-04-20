// Lead Discovery — Import edge function
// Bulk converts selected lead_discovery_results into prospects.
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.89.0";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

interface ImportPayload {
  ids: string[];
  assigned_to?: string | null;
  extra_tags?: string[];
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });

  try {
    const authHeader = req.headers.get("Authorization");
    if (!authHeader?.startsWith("Bearer ")) {
      return json({ error: "Missing authorization" }, 401);
    }
    const supabase = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_ANON_KEY")!,
      { global: { headers: { Authorization: authHeader } } }
    );
    const token = authHeader.replace("Bearer ", "");
    const { data: claims, error: authErr } = await supabase.auth.getClaims(token);
    if (authErr || !claims?.claims) return json({ error: "Unauthorized" }, 401);
    const userId = claims.claims.sub as string;

    const { data: profile } = await supabase
      .from("profiles").select("tenant_id").eq("id", userId).single();
    if (!profile?.tenant_id) return json({ error: "Tenant not found" }, 400);
    const tenantId = profile.tenant_id;

    const { ids, assigned_to, extra_tags } = (await req.json()) as ImportPayload;
    if (!Array.isArray(ids) || ids.length === 0) return json({ error: "ids required" }, 400);

    const { data: results, error: fErr } = await supabase
      .from("lead_discovery_results")
      .select("*")
      .in("id", ids)
      .eq("tenant_id", tenantId)
      .eq("status", "pending");
    if (fErr) throw fErr;

    let imported = 0;
    let skipped = 0;
    const errors: string[] = [];

    for (const r of results || []) {
      // Skip duplicates
      if (r.duplicate_status === "duplicate") {
        await supabase.from("lead_discovery_results")
          .update({ status: "rejected", rejection_reason: "Duplicate of existing record" })
          .eq("id", r.id);
        skipped++;
        continue;
      }

      const mobile = r.phone || `LD-${Date.now()}-${Math.floor(Math.random() * 1000)}`;
      const tags = Array.from(new Set([...(r.tags || []), ...(extra_tags || []), "Lead Discovery"]));

      const prospectRow: any = {
        tenant_id: tenantId,
        business_name: r.company_name,
        contact_person: r.contact_name,
        mobile,
        email: r.email,
        city: r.city,
        website: r.website,
        source: "ai_auto_discovery",
        source_detail: `Lead Discovery: ${r.source}`,
        assigned_to: assigned_to || null,
        created_by_user_id: userId,
        ai_score: r.lead_score,
        intent_signal: r.service_need,
        tags,
        description: r.ai_analysis,
        raw_data: { lead_discovery_id: r.id, original_source: r.source, search_query: r.search_query },
      };

      const { data: prospect, error: pErr } = await supabase
        .from("prospects").insert(prospectRow).select("id").single();

      if (pErr) {
        errors.push(`${r.company_name}: ${pErr.message}`);
        continue;
      }

      await supabase.from("lead_discovery_results")
        .update({ status: "imported", imported_prospect_id: prospect.id })
        .eq("id", r.id);
      imported++;
    }

    return json({ success: true, imported, skipped, errors });
  } catch (err) {
    console.error("lead-discovery-import error:", err);
    return json({ error: err instanceof Error ? err.message : "Unknown error" }, 500);
  }
});

function json(body: any, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });
}
