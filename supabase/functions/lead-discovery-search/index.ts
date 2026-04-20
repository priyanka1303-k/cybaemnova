// Lead Discovery — Search edge function
// Routes: ai | google_maps | firecrawl | csv (csv handled client-side, this just stores)
// Discovers candidates, scores them, dedup-checks against prospects/leads/closures, stores in lead_discovery_results.
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.89.0";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

const LOVABLE_API_KEY = Deno.env.get("LOVABLE_API_KEY");
const GOOGLE_PLACES_API_KEY = Deno.env.get("GOOGLE_PLACES_API_KEY");
const FIRECRAWL_API_KEY = Deno.env.get("FIRECRAWL_API_KEY");

interface SearchPayload {
  source: "ai" | "google_maps" | "firecrawl" | "csv";
  industry?: string;
  location?: string;
  country?: string;
  city?: string;
  companySize?: string;
  keywords?: string;
  count?: number;
  // for csv:
  rows?: Array<Record<string, string>>;
  // for firecrawl:
  url?: string;
}

interface Candidate {
  company_name: string;
  contact_name?: string;
  email?: string;
  phone?: string;
  website?: string;
  linkedin_url?: string;
  industry?: string;
  country?: string;
  city?: string;
  employee_size?: string;
  business_type?: string;
  service_need?: string;
  lead_score: number;
  tags: string[];
  ai_analysis?: string;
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

    const { data: profile, error: profErr } = await supabase
      .from("profiles").select("tenant_id").eq("id", userId).single();
    if (profErr || !profile?.tenant_id) return json({ error: "Tenant not found" }, 400);
    const tenantId = profile.tenant_id as string;

    const payload = (await req.json()) as SearchPayload;
    if (!payload.source) return json({ error: "source is required" }, 400);

    let candidates: Candidate[] = [];
    let providerError: string | null = null;

    try {
      switch (payload.source) {
        case "ai":
          candidates = await runAI(payload);
          break;
        case "csv":
          candidates = runCSV(payload);
          break;
        case "google_maps":
          if (!GOOGLE_PLACES_API_KEY) {
            providerError = "Google Places API key not configured";
            break;
          }
          candidates = await runGoogleMaps(payload);
          break;
        case "firecrawl":
          if (!FIRECRAWL_API_KEY) {
            providerError = "Firecrawl is not connected";
            break;
          }
          candidates = await runFirecrawl(payload);
          break;
      }
    } catch (e) {
      providerError = e instanceof Error ? e.message : "Provider error";
    }

    if (providerError) return json({ error: providerError, source: payload.source }, 400);

    // Generate batch id
    const batchId = crypto.randomUUID();

    // Load tenant discovery settings (auto_import gating)
    const { data: settings } = await supabase
      .from("discovery_settings")
      .select("auto_import, default_assignee, min_score_threshold, default_tags")
      .eq("tenant_id", tenantId)
      .maybeSingle();
    const autoImport = !!settings?.auto_import;
    const minScore = settings?.min_score_threshold ?? 80;
    const defaultAssignee = settings?.default_assignee ?? null;
    const defaultTags: string[] = settings?.default_tags ?? ["Lead Discovery"];

    // Score + dedup-check + insert
    const inserted: any[] = [];
    let duplicates = 0;
    let unique = 0;
    let autoImported = 0;

    for (const c of candidates.slice(0, 50)) {
      // Strict dedup: exact email/phone/business_name+city via RPC
      let dupStatus: "unique" | "duplicate" | "similar" = "unique";
      let dupOfType: string | null = null;
      let dupOfId: string | null = null;

      try {
        const { data: leadDups } = await supabase.rpc("detect_duplicate_leads", {
          p_tenant_id: tenantId,
          p_email: c.email || null,
          p_mobile: c.phone || null,
          p_business_name: c.company_name,
          p_website: c.website || null,
          p_threshold: 80,
        });
        if (Array.isArray(leadDups) && leadDups.length > 0) {
          dupStatus = "duplicate";
          dupOfType = "lead";
          dupOfId = (leadDups[0] as any).id ?? null;
        }
      } catch (_) { /* ignore */ }

      if (dupStatus === "unique") {
        try {
          const { data: closeDups } = await supabase.rpc("detect_duplicate_closures", {
            p_tenant_id: tenantId,
            p_business_name: c.company_name,
            p_email: c.email || null,
            p_mobile: c.phone || null,
            p_threshold: 80,
          });
          if (Array.isArray(closeDups) && closeDups.length > 0) {
            dupStatus = "duplicate";
            dupOfType = "closure";
            dupOfId = (closeDups[0] as any).id ?? null;
          }
        } catch (_) { /* ignore */ }
      }

      // Also check existing prospects by exact email/phone/company+city
      if (dupStatus === "unique") {
        let q = supabase.from("prospects").select("id").eq("tenant_id", tenantId).limit(1);
        if (c.email) q = q.eq("email", c.email);
        else if (c.phone) q = q.eq("mobile", c.phone);
        else q = q.ilike("business_name", c.company_name);
        const { data: prospHit } = await q;
        if (prospHit && prospHit.length > 0) {
          dupStatus = "duplicate";
          dupOfType = "prospect";
          dupOfId = prospHit[0].id;
        }
      }

      const row = {
        tenant_id: tenantId,
        created_by: userId,
        search_batch_id: batchId,
        source: payload.source,
        search_query: payload as any,
        company_name: c.company_name,
        contact_name: c.contact_name || null,
        email: c.email || null,
        phone: c.phone || null,
        website: c.website || null,
        linkedin_url: c.linkedin_url || null,
        industry: c.industry || payload.industry || null,
        country: c.country || payload.country || null,
        city: c.city || payload.city || null,
        employee_size: c.employee_size || payload.companySize || null,
        business_type: c.business_type || null,
        service_need: c.service_need || null,
        lead_score: Math.max(0, Math.min(100, Math.round(c.lead_score || 50))),
        tags: c.tags || [],
        ai_analysis: c.ai_analysis || null,
        duplicate_status: dupStatus,
        duplicate_of_type: dupOfType,
        duplicate_of_id: dupOfId,
      };

      const { data: insRow, error: insErr } = await supabase
        .from("lead_discovery_results").insert(row).select().single();
      if (!insErr && insRow) {
        inserted.push(insRow);
        if (dupStatus === "duplicate") {
          duplicates++;
        } else {
          unique++;

          // AUTO-IMPORT: push qualifying leads straight into Prospect Hub
          if (autoImport && row.lead_score >= minScore) {
            try {
              const mobile = row.phone || `LD-${Date.now()}-${Math.floor(Math.random() * 1000)}`;
              const tags = Array.from(new Set([...(row.tags || []), ...defaultTags, "Auto-Imported"]));
              const { data: prospect, error: pErr } = await supabase.from("prospects").insert({
                tenant_id: tenantId,
                business_name: row.company_name,
                contact_person: row.contact_name,
                mobile,
                email: row.email,
                city: row.city,
                website: row.website,
                source: "ai_auto_discovery",
                source_detail: `Lead Discovery: ${row.source}`,
                assigned_to: defaultAssignee,
                created_by_user_id: userId,
                ai_score: row.lead_score,
                intent_signal: row.service_need,
                tags,
                description: row.ai_analysis,
                raw_data: { lead_discovery_id: insRow.id, original_source: row.source, search_query: row.search_query },
              }).select("id").single();

              if (!pErr && prospect) {
                await supabase.from("lead_discovery_results")
                  .update({ status: "imported", imported_prospect_id: prospect.id })
                  .eq("id", insRow.id);
                autoImported++;
              }
            } catch (e) {
              console.error("auto-import err", e);
            }
          }
        }
      } else if (insErr) {
        console.error("insert err", insErr);
      }
    }

    return json({
      success: true,
      batch_id: batchId,
      total: inserted.length,
      unique,
      duplicates,
      auto_imported: autoImported,
      results: inserted,
    });
  } catch (err) {
    console.error("lead-discovery-search error:", err);
    return json({ error: err instanceof Error ? err.message : "Unknown error" }, 500);
  }
});

function json(body: any, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });
}

// --- Providers ---

async function runAI(p: SearchPayload): Promise<Candidate[]> {
  if (!LOVABLE_API_KEY) throw new Error("AI service not configured");
  const count = Math.min(p.count || 10, 20);
  const prompt = `Generate ${count} REALISTIC B2B prospect candidates as JSON.

Targeting:
- Industry: ${p.industry || "Any"}
- Country: ${p.country || "India"}
- City: ${p.city || "Any major city"}
- Company size: ${p.companySize || "50-500 employees"}
- Keywords/Intent: ${p.keywords || "general"}

For each candidate produce:
{
  "company_name": "...",
  "contact_name": "...",
  "email": "...",
  "phone": "+91...",
  "website": "https://...",
  "industry": "...",
  "country": "...",
  "city": "...",
  "employee_size": "50-200",
  "business_type": "B2B SaaS / Services / etc.",
  "service_need": "what they likely need (e.g. cybersecurity audit)",
  "lead_score": 0-100,
  "tags": ["High Potential", "Digital Need"],
  "ai_analysis": "1-2 sentence reason this is a quality lead"
}

Return ONLY a JSON object: { "candidates": [...] }. No markdown.`;

  const resp = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${LOVABLE_API_KEY}`,
    },
    body: JSON.stringify({
      model: "google/gemini-2.5-flash",
      messages: [
        { role: "system", content: "You are a B2B lead generation expert. Output only valid JSON." },
        { role: "user", content: prompt },
      ],
      response_format: { type: "json_object" },
    }),
  });
  if (!resp.ok) {
    const t = await resp.text();
    throw new Error(`AI gateway: ${resp.status} ${t.slice(0, 200)}`);
  }
  const data = await resp.json();
  const content = data.choices?.[0]?.message?.content || "{}";
  let parsed: any = {};
  try { parsed = JSON.parse(content); } catch { /* */ }
  return Array.isArray(parsed.candidates) ? parsed.candidates : [];
}

function runCSV(p: SearchPayload): Candidate[] {
  if (!Array.isArray(p.rows)) return [];
  return p.rows.map((r): Candidate => {
    const get = (...k: string[]) => {
      for (const key of k) {
        for (const rk of Object.keys(r)) {
          if (rk.toLowerCase().trim() === key.toLowerCase()) return (r[rk] || "").trim();
        }
      }
      return "";
    };
    const company = get("company", "company_name", "business", "business_name", "organization");
    return {
      company_name: company || "Unknown",
      contact_name: get("name", "contact", "contact_name", "full_name") || undefined,
      email: get("email") || undefined,
      phone: get("phone", "mobile", "phone_number") || undefined,
      website: get("website", "url") || undefined,
      linkedin_url: get("linkedin", "linkedin_url") || undefined,
      industry: get("industry") || undefined,
      country: get("country") || undefined,
      city: get("city", "location") || undefined,
      employee_size: get("size", "employees", "employee_size") || undefined,
      lead_score: 60,
      tags: ["CSV Import"],
    };
  }).filter(c => c.company_name && c.company_name !== "Unknown");
}

async function runGoogleMaps(p: SearchPayload): Promise<Candidate[]> {
  const query = `${p.industry || "businesses"} in ${p.city || p.country || "India"}`;
  const url = `https://maps.googleapis.com/maps/api/place/textsearch/json?query=${encodeURIComponent(query)}&key=${GOOGLE_PLACES_API_KEY}`;
  const r = await fetch(url);
  if (!r.ok) throw new Error(`Google Places: ${r.status}`);
  const data = await r.json();
  const results = (data.results || []).slice(0, p.count || 15);

  // Fetch details for phone/website
  const candidates: Candidate[] = [];
  for (const place of results) {
    let phone: string | undefined;
    let website: string | undefined;
    try {
      const detUrl = `https://maps.googleapis.com/maps/api/place/details/json?place_id=${place.place_id}&fields=formatted_phone_number,website,international_phone_number&key=${GOOGLE_PLACES_API_KEY}`;
      const dr = await fetch(detUrl);
      const dd = await dr.json();
      phone = dd.result?.international_phone_number || dd.result?.formatted_phone_number;
      website = dd.result?.website;
    } catch (_) { /* ignore */ }

    candidates.push({
      company_name: place.name,
      city: place.formatted_address?.split(",").slice(-3, -2)[0]?.trim() || p.city,
      country: p.country,
      industry: p.industry,
      phone,
      website,
      lead_score: Math.round((place.rating || 3) * 18 + 30),
      tags: ["Google Maps", place.business_status === "OPERATIONAL" ? "Active" : "Inactive"],
      ai_analysis: `Rating ${place.rating || "N/A"} (${place.user_ratings_total || 0} reviews). ${place.formatted_address || ""}`,
    });
  }
  return candidates;
}

async function runFirecrawl(p: SearchPayload): Promise<Candidate[]> {
  if (!p.url && !p.keywords) throw new Error("Firecrawl needs a URL or search keywords");

  // Use Firecrawl SEARCH if no URL, otherwise SCRAPE
  if (!p.url) {
    const r = await fetch("https://api.firecrawl.dev/v2/search", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${FIRECRAWL_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        query: `${p.industry || ""} companies ${p.city || p.country || ""} ${p.keywords || ""}`.trim(),
        limit: Math.min(p.count || 10, 15),
      }),
    });
    if (!r.ok) throw new Error(`Firecrawl search: ${r.status}`);
    const data = await r.json();
    const results = data.data || data.web || [];
    return results.map((res: any): Candidate => ({
      company_name: (res.title || res.url || "").split(/[-–|]/)[0].trim().slice(0, 100) || "Unknown",
      website: res.url,
      industry: p.industry,
      city: p.city,
      country: p.country,
      lead_score: 55,
      tags: ["Firecrawl", "Web Discovery"],
      ai_analysis: res.description?.slice(0, 200),
    }));
  }

  // Scrape a single URL
  const r = await fetch("https://api.firecrawl.dev/v2/scrape", {
    method: "POST",
    headers: { Authorization: `Bearer ${FIRECRAWL_API_KEY}`, "Content-Type": "application/json" },
    body: JSON.stringify({ url: p.url, formats: ["markdown"], onlyMainContent: true }),
  });
  if (!r.ok) throw new Error(`Firecrawl scrape: ${r.status}`);
  const data = await r.json();
  const md = data.markdown || data.data?.markdown || "";
  const meta = data.metadata || data.data?.metadata || {};

  // Extract emails / phones from markdown
  const emails = Array.from(new Set((md.match(/[\w.+-]+@[\w-]+\.[\w.-]+/g) || []) as string[])).slice(0, 5);
  const phones = Array.from(new Set((md.match(/\+?\d[\d\s().-]{8,}\d/g) || []) as string[])).slice(0, 5);

  return [{
    company_name: (meta.title || p.url || "Website").split(/[-–|]/)[0].trim().slice(0, 100),
    website: p.url,
    email: emails[0],
    phone: phones[0],
    industry: p.industry,
    city: p.city,
    country: p.country,
    lead_score: emails.length > 0 ? 70 : 50,
    tags: ["Firecrawl", "Scraped"],
    ai_analysis: meta.description?.slice(0, 200) || `Extracted ${emails.length} email(s), ${phones.length} phone(s).`,
  }];
}
