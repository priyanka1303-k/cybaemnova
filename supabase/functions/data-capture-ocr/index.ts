import { serve } from "https://deno.land/std@0.168.0/http/server.ts";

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
    fields: [
      "first_name",
      "last_name",
      "designation",
      "company_name",
      "mobile",
      "phone",
      "email",
      "website",
      "address",
    ],
    hint:
      "Identify the person's name (split first/last), job title, employer/company, primary mobile, email, website, and full address.",
  },
  invoice: {
    fields: [
      "invoice_number",
      "po_number",
      "invoice_date",
      "vendor_name",
      "bill_to",
      "gst_number",
      "pan_number",
      "subtotal",
      "tax_amount",
      "amount",
      "email",
      "mobile",
    ],
    hint:
      "Extract invoice metadata, vendor and bill-to names, tax IDs, subtotal, tax amount, and grand total. Numeric amounts only (no currency symbols).",
  },
  resume: {
    fields: [
      "candidate_name",
      "email",
      "mobile",
      "skills",
      "experience",
      "education",
      "location",
      "linkedin_url",
    ],
    hint:
      "Extract candidate full name, contact details, comma-separated key skills, total years of experience, highest education, current location, LinkedIn URL.",
  },
  visitor_form: {
    fields: [
      "visitor_name",
      "company_name",
      "mobile",
      "email",
      "purpose_of_visit",
      "host_name",
    ],
    hint: "Extract visitor details from a printed/handwritten visitor log entry.",
  },
  customer_form: {
    fields: [
      "customer_name",
      "contact_person",
      "mobile",
      "email",
      "company_name",
      "address",
      "gst_number",
    ],
    hint: "Extract customer registration/onboarding details.",
  },
  other: {
    fields: ["email", "mobile", "website", "name", "company_name", "address"],
    hint: "Extract any obvious contact and identifier fields.",
  },
};

const buildPrompt = (docType: DocType) => {
  const spec = SCHEMA_BY_DOC[docType] ?? SCHEMA_BY_DOC.other;
  return `You are a precise document data extraction engine. The user uploaded a "${docType.replace(
    /_/g,
    " ",
  )}".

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

serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });

  try {
    const LOVABLE_API_KEY = Deno.env.get("LOVABLE_API_KEY");
    if (!LOVABLE_API_KEY) throw new Error("LOVABLE_API_KEY is not configured");

    const body = await req.json().catch(() => ({}));
    const { file_url, mime_type, doc_type } = body as {
      file_url?: string;
      mime_type?: string;
      doc_type?: DocType;
    };

    if (!file_url) {
      return new Response(JSON.stringify({ error: "file_url is required" }), {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const docType: DocType = (doc_type ?? "other") as DocType;

    // Fetch file
    const fileRes = await fetch(file_url);
    if (!fileRes.ok) throw new Error(`Failed to fetch file (${fileRes.status})`);
    const buf = new Uint8Array(await fileRes.arrayBuffer());
    let mime = mime_type || fileRes.headers.get("content-type") || "image/jpeg";
    if (mime.startsWith("application/octet-stream")) mime = "image/jpeg";

    // base64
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
        model: "google/gemini-2.5-flash",
        messages: [
          {
            role: "user",
            content: [
              { type: "text", text: prompt },
              { type: "image_url", image_url: { url: dataUrl } },
            ],
          },
        ],
        response_format: { type: "json_object" },
      }),
    });

    if (!aiRes.ok) {
      const errTxt = await aiRes.text();
      if (aiRes.status === 429) {
        return new Response(
          JSON.stringify({ error: "AI rate limit reached, please retry shortly." }),
          { status: 429, headers: { ...corsHeaders, "Content-Type": "application/json" } },
        );
      }
      if (aiRes.status === 402) {
        return new Response(
          JSON.stringify({ error: "AI credits exhausted. Add credits in Workspace > Usage." }),
          { status: 402, headers: { ...corsHeaders, "Content-Type": "application/json" } },
        );
      }
      throw new Error(`AI gateway error ${aiRes.status}: ${errTxt}`);
    }

    const aiJson = await aiRes.json();
    const content: string = aiJson?.choices?.[0]?.message?.content ?? "{}";

    let parsed: { raw_text?: string; fields?: Record<string, string>; confidence?: number } = {};
    try {
      parsed = JSON.parse(content);
    } catch {
      const m = content.match(/\{[\s\S]*\}/);
      if (m) {
        try {
          parsed = JSON.parse(m[0]);
        } catch {
          parsed = {};
        }
      }
    }

    const fields = Object.fromEntries(
      Object.entries(parsed.fields ?? {}).filter(([, v]) => v != null && String(v).trim() !== ""),
    );

    return new Response(
      JSON.stringify({
        raw_text: parsed.raw_text ?? "",
        fields,
        confidence: Math.max(0, Math.min(100, Math.round(parsed.confidence ?? 0))),
      }),
      { headers: { ...corsHeaders, "Content-Type": "application/json" } },
    );
  } catch (e) {
    return new Response(
      JSON.stringify({ error: e instanceof Error ? e.message : String(e) }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } },
    );
  }
});
