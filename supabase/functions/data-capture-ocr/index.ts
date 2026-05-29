import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.45.0";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type",
};

type DocType =
  | "business_card"
  | "invoice"
  | "resume"
  | "visitor_form"
  | "customer_form"
  | "other";

const SCHEMA_BY_DOC: Record<DocType, { fields: string[]; hint: string }> = {
  business_card: {
    fields: ["first_name","last_name","designation","company_name","mobile","phone","email","website","address"],
    hint: "Identify the person's name (split first/last), job title, employer/company, primary mobile, email, website, and full address.",
  },
  invoice: {
    fields: ["invoice_number","po_number","invoice_date","vendor_name","bill_to","gst_number","pan_number","subtotal","tax_amount","amount","email","mobile"],
    hint: "Extract invoice metadata, vendor and bill-to names, tax IDs, subtotal, tax amount, and grand total. Numeric amounts only (no currency symbols).",
  },
  resume: {
    fields: ["candidate_name","email","mobile","skills","experience","education","location","linkedin_url"],
    hint: "Extract candidate full name, contact details, comma-separated key skills, total years of experience, highest education, current location, LinkedIn URL.",
  },
  visitor_form: {
    fields: ["visitor_name","company_name","mobile","email","purpose_of_visit","host_name"],
    hint: "Extract visitor details from a printed/handwritten visitor log entry.",
  },
  customer_form: {
    fields: ["customer_name","contact_person","mobile","email","company_name","address","gst_number"],
    hint: "Extract customer registration/onboarding details.",
  },
  other: {
    fields: ["email","mobile","website","name","company_name","address"],
    hint: "Extract any obvious contact and identifier fields.",
  },
};

const buildPrompt = (docType: DocType) => {
  const spec = SCHEMA_BY_DOC[docType] ?? SCHEMA_BY_DOC.other;
  return `You are a precise document data extraction engine. The user uploaded a "${docType.replace(/_/g, " ")}".

${spec.hint}

Return ONLY a strict JSON object — no markdown, no commentary — with exactly this shape:
{
  "raw_text": "<verbatim text you can read in the document, line-broken as it appears>",
  "fields": {
${spec.fields.map((f) => `    "${f}": "<value or empty string>"`).join(",\n")}
  },
  "confidence": <integer 0-100 reflecting how confident you are the values are correct>
}

Rules:
- Use empty string "" for any field you cannot confidently read.
- Phone numbers: digits only, optional leading +country code. Strip spaces, dashes, brackets.
- Emails: lowercase.
- Amounts: numeric only (e.g. "1234.50"), no currency symbol or commas.
- Names: proper case unless the card is clearly all-caps branding.
- Do NOT invent or guess values that are not visibly present.`;
};

const jsonRes = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });

const MODEL = "google/gemini-2.5-flash";

serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });

  try {
    const LOVABLE_API_KEY = Deno.env.get("LOVABLE_API_KEY");
    const SUPABASE_URL = Deno.env.get("SUPABASE_URL")!;
    const SUPABASE_ANON_KEY = Deno.env.get("SUPABASE_ANON_KEY")!;
    const SUPABASE_SERVICE_ROLE_KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    if (!LOVABLE_API_KEY) throw new Error("LOVABLE_API_KEY is not configured");

    const authHeader = req.headers.get("Authorization") ?? "";
    if (!authHeader) return jsonRes({ error: "Unauthorized" }, 401);

    // User-scoped client to resolve identity + tenant via RLS
    const userClient = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
      global: { headers: { Authorization: authHeader } },
    });
    const { data: userRes } = await userClient.auth.getUser();
    const user = userRes?.user;
    if (!user) return jsonRes({ error: "Unauthorized" }, 401);

    const body = await req.json().catch(() => ({}));
    const { file_url, mime_type, doc_type, upload_id, tenant_id: tenantIdInput } = body as {
      file_url?: string;
      mime_type?: string;
      doc_type?: DocType;
      upload_id?: string;
      tenant_id?: string;
    };

    if (!file_url) return jsonRes({ error: "file_url is required" }, 400);
    const docType: DocType = (doc_type ?? "other") as DocType;

    // Service client for settings, usage & cross-checks
    const admin = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY);

    // Resolve tenant: prefer upload row, else explicit tenant_id, else first membership
    let tenantId = tenantIdInput ?? null;
    if (upload_id) {
      const { data: up } = await admin
        .from("data_capture_uploads")
        .select("tenant_id")
        .eq("id", upload_id)
        .maybeSingle();
      if (up?.tenant_id) tenantId = up.tenant_id;
    }
    if (!tenantId) {
      const { data: mem } = await admin
        .from("tenant_memberships")
        .select("tenant_id")
        .eq("user_id", user.id)
        .limit(1)
        .maybeSingle();
      tenantId = mem?.tenant_id ?? null;
    }
    if (!tenantId) return jsonRes({ error: "No tenant context" }, 400);

    // Confirm user belongs to tenant
    const { data: membership } = await admin
      .from("tenant_memberships")
      .select("tenant_id")
      .eq("user_id", user.id)
      .eq("tenant_id", tenantId)
      .maybeSingle();
    if (!membership) return jsonRes({ error: "Forbidden" }, 403);

    // Load (or create default) per-tenant settings
    let { data: settings } = await admin
      .from("data_capture_settings")
      .select("*")
      .eq("tenant_id", tenantId)
      .maybeSingle();
    if (!settings) {
      const { data: created } = await admin
        .from("data_capture_settings")
        .insert({ tenant_id: tenantId, updated_by: user.id })
        .select("*")
        .single();
      settings = created;
    }

    if (settings && settings.is_enabled === false) {
      return jsonRes({ error: "Smart Data Capture is disabled for this tenant." }, 403);
    }
    if (settings && Array.isArray(settings.enabled_doc_types) &&
        !settings.enabled_doc_types.includes(docType)) {
      return jsonRes({ error: `Document type "${docType}" is not enabled for this tenant.` }, 403);
    }

    // Enforce monthly quota
    const quota: number = settings?.monthly_quota ?? 500;
    const { data: usageCount } = await admin.rpc("data_capture_month_usage", { _tenant_id: tenantId });
    const used = Number(usageCount ?? 0);
    if (quota > 0 && used >= quota) {
      await admin.from("data_capture_usage").insert({
        tenant_id: tenantId, upload_id: upload_id ?? null, user_id: user.id,
        doc_type: docType, model: MODEL, success: false, error: "quota_exceeded",
      });
      return jsonRes({
        error: `Monthly OCR quota reached (${used}/${quota}). Ask a tenant admin to increase it.`,
        quota, used,
      }, 429);
    }

    // Fetch file
    const fileRes = await fetch(file_url);
    if (!fileRes.ok) throw new Error(`Failed to fetch file (${fileRes.status})`);
    const buf = new Uint8Array(await fileRes.arrayBuffer());
    let mime = mime_type || fileRes.headers.get("content-type") || "image/jpeg";
    if (mime.startsWith("application/octet-stream")) mime = "image/jpeg";

    let binary = "";
    const chunk = 0x8000;
    for (let i = 0; i < buf.length; i += chunk) {
      binary += String.fromCharCode(...buf.subarray(i, i + chunk));
    }
    const b64 = btoa(binary);
    const dataUrl = `data:${mime};base64,${b64}`;

    const prompt = buildPrompt(docType);

    const aiRes = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${LOVABLE_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: MODEL,
        messages: [{
          role: "user",
          content: [
            { type: "text", text: prompt },
            { type: "image_url", image_url: { url: dataUrl } },
          ],
        }],
        response_format: { type: "json_object" },
      }),
    });

    if (!aiRes.ok) {
      const errTxt = await aiRes.text();
      await admin.from("data_capture_usage").insert({
        tenant_id: tenantId, upload_id: upload_id ?? null, user_id: user.id,
        doc_type: docType, model: MODEL, success: false, error: `ai_${aiRes.status}`,
      });
      if (aiRes.status === 429) return jsonRes({ error: "AI rate limit reached, please retry shortly." }, 429);
      if (aiRes.status === 402) return jsonRes({ error: "AI credits exhausted. Add credits in Workspace > Usage." }, 402);
      throw new Error(`AI gateway error ${aiRes.status}: ${errTxt}`);
    }

    const aiJson = await aiRes.json();
    const content: string = aiJson?.choices?.[0]?.message?.content ?? "{}";

    let parsed: { raw_text?: string; fields?: Record<string, string>; confidence?: number } = {};
    try { parsed = JSON.parse(content); }
    catch {
      const m = content.match(/\{[\s\S]*\}/);
      if (m) { try { parsed = JSON.parse(m[0]); } catch { parsed = {}; } }
    }

    const fields = Object.fromEntries(
      Object.entries(parsed.fields ?? {}).filter(([, v]) => v != null && String(v).trim() !== ""),
    );
    const confidence = Math.max(0, Math.min(100, Math.round(parsed.confidence ?? 0)));

    await admin.from("data_capture_usage").insert({
      tenant_id: tenantId, upload_id: upload_id ?? null, user_id: user.id,
      doc_type: docType, model: MODEL, success: true,
    });

    return jsonRes({
      raw_text: parsed.raw_text ?? "",
      fields,
      confidence,
      quota: { limit: quota, used: used + 1 },
    });
  } catch (e) {
    return jsonRes({ error: e instanceof Error ? e.message : String(e) }, 500);
  }
});
