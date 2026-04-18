// Server-side legal-grade PDF renderer for Agreements.
// Uses Browserless / Puppeteer-equivalent via Deno's built-in fetch — we
// generate the same HTML the browser uses and let any of three strategies
// fulfill it:
//   1) If BROWSERLESS_TOKEN secret is set, we POST to https://chrome.browserless.io/pdf
//   2) Otherwise we return the HTML so the client falls back to its native print path
//
// This keeps the function fully self-contained while supporting a
// production-grade headless-Chromium pipeline once the secret is configured.

import { createClient } from "https://esm.sh/@supabase/supabase-js@2.45.0";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

interface RequestBody {
  agreement_id: string;
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const SUPABASE_URL = Deno.env.get("SUPABASE_URL")!;
    const SUPABASE_ANON_KEY = Deno.env.get("SUPABASE_ANON_KEY")!;
    const SUPABASE_SERVICE_ROLE = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const BROWSERLESS_TOKEN = Deno.env.get("BROWSERLESS_TOKEN");

    const authHeader = req.headers.get("Authorization") || "";
    if (!authHeader) {
      return json({ error: "Missing authorization header" }, 401);
    }

    // Validate JWT and resolve user
    const supabaseAuthed = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
      global: { headers: { Authorization: authHeader } },
    });
    const { data: userData, error: userError } = await supabaseAuthed.auth.getUser();
    if (userError || !userData.user) {
      return json({ error: "Invalid auth" }, 401);
    }
    const userId = userData.user.id;

    const body = (await req.json()) as RequestBody;
    if (!body?.agreement_id) {
      return json({ error: "agreement_id required" }, 400);
    }

    // Service role for cross-table reads (RLS still enforced on returned data via tenant scoping below)
    const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE);

    // Resolve user's tenant
    const { data: profile } = await supabase
      .from("profiles")
      .select("tenant_id")
      .eq("id", userId)
      .maybeSingle();
    const tenantId = profile?.tenant_id;
    if (!tenantId) return json({ error: "Tenant not found" }, 403);

    // Fetch agreement (must belong to tenant)
    const { data: agreement, error: agErr } = await supabase
      .from("agreements")
      .select("*")
      .eq("id", body.agreement_id)
      .eq("tenant_id", tenantId)
      .maybeSingle();
    if (agErr || !agreement) return json({ error: "Agreement not found" }, 404);

    const { data: sections } = await supabase
      .from("agreement_sections")
      .select("*")
      .eq("agreement_id", body.agreement_id)
      .order("display_order", { ascending: true });

    const { data: parties } = await supabase
      .from("agreement_parties")
      .select("*")
      .eq("agreement_id", body.agreement_id);

    const { data: company } = await supabase
      .from("tenant_organization_profile")
      .select("*")
      .eq("tenant_id", tenantId)
      .maybeSingle();

    // Validate completeness
    const missing: string[] = [];
    if (!company) missing.push("Company profile not configured");
    else {
      if (!company.legal_name && !company.company_name) missing.push("Legal Name");
      const address = resolveAddress(company);
      if (!address) missing.push("Registered Address");
      if (!company.gst_number && !company.cin_number) missing.push("GST or CIN");
      if (!company.authorized_signatory_name) missing.push("Authorized Signatory");
    }
    if (missing.length > 0) {
      return json({ error: "Company profile incomplete", missing_fields: missing }, 422);
    }

    // Build HTML
    const html = buildHtml({ agreement, sections: sections || [], parties: parties || [], company });

    // If no headless service configured, return HTML so client falls back to print
    if (!BROWSERLESS_TOKEN) {
      return json({
        ok: true,
        mode: "client_print",
        html,
        message:
          "No BROWSERLESS_TOKEN configured. Returning HTML for client-side print fallback. Add the secret to enable server-rendered PDFs.",
      }, 200);
    }

    // Call Browserless to render PDF
    const renderResp = await fetch(
      `https://chrome.browserless.io/pdf?token=${BROWSERLESS_TOKEN}`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          html,
          options: {
            format: "A4",
            margin: { top: "22mm", right: "16mm", bottom: "20mm", left: "16mm" },
            printBackground: true,
            preferCSSPageSize: true,
            displayHeaderFooter: false,
          },
        }),
      },
    );
    if (!renderResp.ok) {
      const txt = await renderResp.text();
      return json({ error: "PDF render failed", details: txt.slice(0, 400) }, 502);
    }

    const pdfBytes = new Uint8Array(await renderResp.arrayBuffer());
    const path = `${tenantId}/${body.agreement_id}/${agreement.agreement_number || "agreement"}-${Date.now()}.pdf`;

    const { error: upErr } = await supabase.storage
      .from("agreement-pdfs")
      .upload(path, pdfBytes, { contentType: "application/pdf", upsert: true });
    if (upErr) return json({ error: "Upload failed", details: upErr.message }, 500);

    const { data: signed } = await supabase.storage
      .from("agreement-pdfs")
      .createSignedUrl(path, 60 * 60 * 24 * 7);

    await supabase
      .from("agreements")
      .update({
        pdf_url: signed?.signedUrl || null,
        pdf_generated_at: new Date().toISOString(),
      })
      .eq("id", body.agreement_id);

    return json({
      ok: true,
      mode: "server_pdf",
      pdf_url: signed?.signedUrl,
      path,
    });
  } catch (e) {
    console.error("generate-agreement-pdf error", e);
    return json({ error: (e as Error).message }, 500);
  }
});

function json(obj: unknown, status = 200) {
  return new Response(JSON.stringify(obj), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });
}

function resolveAddress(c: any): string {
  if (!c) return "";
  if (c.registered_address) return c.registered_address;
  return [
    c.address_line1,
    c.address_line2,
    [c.city, c.state, c.postal_code].filter(Boolean).join(", "),
    c.country,
  ].filter(Boolean).join(", ");
}

function escape(s: string): string {
  return (s || "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}

function formatDate(d?: string | null): string {
  if (!d) return "";
  try { return new Date(d).toLocaleDateString("en-IN", { day: "2-digit", month: "long", year: "numeric" }); }
  catch { return d; }
}

function formatINR(v?: number | null): string {
  if (v === null || v === undefined) return "";
  return "₹ " + Number(v).toLocaleString("en-IN");
}

function bodyToHtml(body: string): string {
  // Lightweight markdown-ish to HTML — paragraphs, bullets, bold.
  const lines = (body || "").split(/\r?\n/);
  let html = "";
  let inUl = false;
  for (const raw of lines) {
    const line = raw.trim();
    if (!line) {
      if (inUl) { html += "</ul>"; inUl = false; }
      continue;
    }
    if (line.startsWith("- ") || line.startsWith("* ")) {
      if (!inUl) { html += "<ul>"; inUl = true; }
      html += `<li>${formatInline(line.slice(2))}</li>`;
    } else {
      if (inUl) { html += "</ul>"; inUl = false; }
      html += `<p>${formatInline(line)}</p>`;
    }
  }
  if (inUl) html += "</ul>";
  return html;
}
function formatInline(s: string): string {
  return s.replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>");
}

function renderTemplate(body: string, vars: Record<string, any>): string {
  return (body || "").replace(/\{\{\s*(\w+)\s*\}\}/g, (_, k) => {
    const v = vars[k];
    return v === undefined || v === null ? `{{${k}}}` : String(v);
  });
}

function buildHtml(opts: { agreement: any; sections: any[]; parties: any[]; company: any }): string {
  const { agreement, sections, parties, company } = opts;
  const primary = company?.brand_color_primary || "#4338ca";
  const accent = company?.brand_color_secondary || "#8b5cf6";
  const companyName = company?.legal_name || company?.company_name || "Your Company";
  const address = resolveAddress(company);
  const logo = company?.logo_url || "";
  const sigName = company?.authorized_signatory_name || "";
  const sigDesg = company?.authorized_signatory_designation || "";
  const signatureImg = company?.signature_image_url || "";
  const stampImg = company?.company_stamp_url || "";
  const cin = company?.cin_number || "";
  const gst = company?.gst_number || "";
  const subtitle = (agreement.agreement_type || "").replace(/_/g, " ");

  const variables: Record<string, any> = {
    company_name: company?.company_name || companyName,
    legal_name: companyName,
    company_legal_name: companyName,
    company_address: address,
    company_logo: logo,
    company_email: company?.primary_email || "",
    company_phone: company?.primary_phone || "",
    company_website: company?.website || "",
    gst_number: gst,
    cin_number: cin,
    pan_number: company?.pan_number || company?.tax_id || "",
    authorized_signatory: sigName,
    signatory_designation: sigDesg,
    counterparty_legal_name: agreement.counterparty_legal_name || agreement.counterparty_name || "",
    counterparty_address: agreement.counterparty_address || "",
    counterparty_email: agreement.counterparty_email || "",
    effective_date: formatDate(agreement.effective_date),
    start_date: formatDate(agreement.start_date),
    end_date: formatDate(agreement.end_date),
    contract_value: formatINR(agreement.contract_value),
    governing_law: agreement.governing_law || "India",
    jurisdiction: agreement.jurisdiction || "Hyderabad, Telangana",
    ...(agreement.variables || {}),
  };

  const mainSections = sections.filter((s) => !s.is_annexure);
  const annexSections = sections.filter((s) => s.is_annexure);

  const sectionsHtml = mainSections.map((s, idx) => `
    <section class="clause">
      <h2><span class="num">${idx + 1}.0</span>${escape(s.section_title)}</h2>
      <div class="body">${bodyToHtml(renderTemplate(s.section_body, variables))}</div>
    </section>
  `).join("");

  const annexHtml = annexSections.length === 0 ? "" : `
    <div class="page-break"></div>
    <div class="annex-cover">
      <div class="kicker">Schedules &amp; Annexures</div>
      <h1>Annexures</h1>
    </div>
    ${annexSections.map((s, i) => `
      <section class="clause">
        <h2><span class="num">${String.fromCharCode(65 + i)}</span>${escape(s.section_title)}</h2>
        <div class="body">${bodyToHtml(renderTemplate(s.section_body, variables))}</div>
      </section>`).join("")}
  `;

  const externalSigners = (parties || []).filter((p: any) => (p.role || "").toLowerCase() !== "company");
  const sigPartyName = externalSigners[0]?.legal_name || externalSigners[0]?.party_name
    || agreement.counterparty_legal_name || agreement.counterparty_name || "—";

  return `<!DOCTYPE html>
<html><head><meta charset="utf-8"/>
<title>${escape(agreement.agreement_number)} — ${escape(agreement.title)}</title>
<style>
@page { size: A4; margin: 22mm 16mm 20mm 16mm;
  @top-left { content: element(pageHeader); }
  @bottom-left { content: element(pageFooter); }
}
@media print { body { -webkit-print-color-adjust: exact; } tr, .clause, .sig-card { page-break-inside: avoid; } thead { display: table-header-group; } }
* { box-sizing: border-box; }
body { font-family: 'Helvetica', 'Arial', sans-serif; color: #0f172a; line-height: 1.6; font-size: 10.5pt; margin: 0; }

.page-header {
  position: running(pageHeader);
  display: flex; justify-content: space-between; align-items: center;
  border-bottom: 1px solid #e2e8f0; padding-bottom: 4px; font-size: 8.5pt; color: #64748b;
}
.page-header .left { display: flex; align-items: center; gap: 8px; }
.page-header img { height: 22px; }
.page-header .name { font-weight: 700; color: #0f172a; }
.page-footer {
  position: running(pageFooter);
  display: flex; justify-content: space-between; align-items: center;
  border-top: 1px solid #e2e8f0; padding-top: 4px; font-size: 8pt; color: #94a3b8;
}
.page-footer .conf { color: ${primary}; font-weight: 600; letter-spacing: 1px; text-transform: uppercase; }
.page-footer .page::after { content: counter(page) " of " counter(pages); }

.cover { page-break-after: always; padding: 0; min-height: 240mm; position: relative; }
.cover .ribbon { height: 6px; background: linear-gradient(90deg, ${primary}, ${accent}); }
.cover-head { display: flex; align-items: center; gap: 16px; margin-top: 24mm; }
.cover-head img { max-height: 60px; max-width: 200px; object-fit: contain; }
.cover-head .nm { font-weight: 800; font-size: 16pt; }
.cover-head .nm small { display: block; font-size: 9pt; color: #64748b; font-weight: 500; letter-spacing: 1px; text-transform: uppercase; margin-top: 2px; }
.cover-kicker { display: inline-block; margin-top: 36mm; padding: 6px 14px; background: ${primary}; color: #fff; font-size: 8pt; font-weight: 700; letter-spacing: 2px; text-transform: uppercase; border-radius: 4px; }
.cover-title { font-size: 32pt; font-weight: 800; margin: 12px 0 6px; line-height: 1.1; max-width: 160mm; }
.cover-subtitle { font-size: 13pt; color: #475569; margin-bottom: 24px; }
.cover-rule { width: 80px; height: 4px; background: linear-gradient(90deg, ${primary}, ${accent}); border-radius: 2px; margin: 24px 0; }
.cover-parties { margin-top: 30mm; border: 1px solid #e2e8f0; border-radius: 12px; padding: 16px; background: #fff; }
.cover-parties .grid { display: grid; grid-template-columns: 1fr 1fr; gap: 12px 24px; }
.cover-parties .lbl { font-size: 7.5pt; text-transform: uppercase; letter-spacing: 1.2px; color: #64748b; font-weight: 700; }
.cover-parties .val { font-size: 11pt; font-weight: 600; color: #0f172a; margin-top: 2px; }
.cover-parties .val.num { font-family: monospace; color: ${primary}; background: ${primary}10; padding: 2px 8px; border-radius: 4px; display: inline-block; }
.cover-foot { margin-top: 18px; padding-top: 12px; border-top: 1px dashed #cbd5e1; display: flex; justify-content: space-between; font-size: 8.5pt; color: #64748b; }
.cover-foot .conf { color: ${primary}; font-weight: 700; letter-spacing: 1.2px; text-transform: uppercase; }

.toc h3 { font-size: 11pt; color: ${primary}; text-transform: uppercase; letter-spacing: 2px; margin: 0 0 10px; font-weight: 700; }
.toc ol { columns: 2; column-gap: 24px; padding-left: 18px; margin: 0 0 24px; font-size: 9.5pt; color: #334155; }
.toc li { margin-bottom: 4px; break-inside: avoid; }

.clause { margin-bottom: 18px; page-break-inside: avoid; }
h2 { font-size: 12pt; font-weight: 700; margin: 22px 0 10px; display: flex; align-items: center; gap: 12px; padding-bottom: 6px; border-bottom: 1px solid #e2e8f0; }
h2 .num { display: inline-flex; align-items: center; justify-content: center; min-width: 36px; height: 24px; padding: 0 8px; background: linear-gradient(135deg, ${primary}, ${accent}); color: #fff; font-size: 9pt; font-weight: 700; border-radius: 4px; }
.body p { margin: 6px 0; text-align: justify; }
.body ul { padding-left: 22px; margin: 8px 0; }
.body li { margin-bottom: 4px; text-align: justify; }
.body strong { color: #0f172a; }

table { width: 100%; border-collapse: collapse; margin: 12px 0; font-size: 9.5pt; border: 1px solid #e2e8f0; }
th { background: ${primary}; color: #fff; font-weight: 600; padding: 8px 10px; text-align: left; font-size: 8.5pt; text-transform: uppercase; letter-spacing: 0.4px; }
td { padding: 8px 10px; border-bottom: 1px solid #e2e8f0; vertical-align: top; }
tr:nth-child(even) td { background: #f8fafc; }

.signature-block { margin-top: 28px; page-break-inside: avoid; }
.sig-intro { font-style: italic; color: #475569; font-size: 10pt; margin: 6px 0 18px; text-align: justify; }
.sig-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 16px; }
.sig-card { border: 1px solid #e2e8f0; border-radius: 10px; padding: 16px; background: #fafbff; }
.sig-label { font-size: 7.5pt; text-transform: uppercase; letter-spacing: 1.5px; color: #64748b; font-weight: 700; }
.sig-party { font-size: 11pt; font-weight: 700; margin: 4px 0 14px; color: #0f172a; }
.sig-image { display: block; max-height: 50px; max-width: 180px; margin: 6px 0 0; }
.sig-line { border-bottom: 1.5px solid #0f172a; margin: 22px 0 12px; }
.sig-line.tall { margin-top: 50px; }
.sig-meta { font-size: 9pt; color: #334155; }
.sig-meta div { margin-bottom: 4px; }
.sig-meta span { color: #64748b; font-weight: 600; display: inline-block; min-width: 75px; }
.stamp-image { display: block; margin-top: 12px; max-height: 70px; max-width: 100px; opacity: 0.85; }
.stamp-placeholder { margin-top: 12px; height: 60px; width: 100px; border: 1px dashed #cbd5e1; border-radius: 50%; display: flex; align-items: center; justify-content: center; font-size: 7.5pt; color: #94a3b8; text-transform: uppercase; letter-spacing: 1px; }

.annex-cover { padding: 30mm 0 18mm; text-align: center; }
.annex-cover h1 { font-size: 28pt; font-weight: 800; margin: 0 0 8px; }
.annex-cover .kicker { color: ${primary}; font-weight: 700; letter-spacing: 3px; font-size: 9pt; text-transform: uppercase; margin-bottom: 8px; }
.page-break { page-break-before: always; }
</style>
</head>
<body>

<div class="page-header">
  <div class="left">
    ${logo ? `<img src="${logo}" alt="logo"/>` : ""}
    <div>
      <div class="name">${escape(companyName)}</div>
      <div>${escape(address)}</div>
    </div>
  </div>
  <div style="text-align:right;">
    ${[company?.primary_email, company?.primary_phone, company?.website].filter(Boolean).map(escape).join(" · ")}
  </div>
</div>

<div class="page-footer">
  <span class="conf">Confidential</span>
  <span>${escape(companyName)}${cin ? ` · CIN ${escape(cin)}` : ""}${gst ? ` · GSTIN ${escape(gst)}` : ""}</span>
  <span>Page <span class="page"></span></span>
</div>

<!-- COVER -->
<div class="cover">
  <div class="ribbon"></div>
  <div class="cover-head">
    ${logo ? `<img src="${logo}" alt="logo"/>` : ""}
    <div class="nm">${escape(companyName)}<small>${escape(address)}</small></div>
  </div>
  <span class="cover-kicker">${escape(subtitle)}</span>
  <div class="cover-title">${escape(agreement.title)}</div>
  <div class="cover-subtitle">${escape(subtitle)}</div>
  <div class="cover-rule"></div>

  <div class="cover-parties">
    <div class="grid">
      <div><div class="lbl">Agreement No.</div><div class="val num">${escape(agreement.agreement_number)}</div></div>
      <div><div class="lbl">Effective Date</div><div class="val">${escape(formatDate(agreement.effective_date) || "—")}</div></div>
      <div><div class="lbl">Service Provider</div><div class="val">${escape(companyName)}</div></div>
      <div><div class="lbl">Counterparty</div><div class="val">${escape(agreement.counterparty_legal_name || agreement.counterparty_name || "—")}</div></div>
      ${agreement.contract_value ? `<div><div class="lbl">Contract Value</div><div class="val">${escape(formatINR(agreement.contract_value))}</div></div>` : ""}
      ${agreement.start_date || agreement.end_date ? `<div><div class="lbl">Term</div><div class="val">${escape(formatDate(agreement.start_date) || "—")} — ${escape(formatDate(agreement.end_date) || "—")}</div></div>` : ""}
      ${cin ? `<div><div class="lbl">CIN</div><div class="val">${escape(cin)}</div></div>` : ""}
      ${gst ? `<div><div class="lbl">GSTIN</div><div class="val">${escape(gst)}</div></div>` : ""}
    </div>
    <div class="cover-foot">
      <span>Prepared on ${formatDate(new Date().toISOString())}</span>
      <span class="conf">Strictly Confidential</span>
    </div>
  </div>
</div>

<!-- TOC -->
<div class="toc">
  <h3>Table of Contents</h3>
  <ol>
    ${mainSections.map((s) => `<li>${escape(s.section_title)}</li>`).join("")}
    ${annexSections.length ? `<li><strong>Annexures</strong></li>` : ""}
    <li><strong>Signatures</strong></li>
  </ol>
</div>

${sectionsHtml}

<section class="signature-block">
  <h2><span class="num">✎</span>In Witness Whereof</h2>
  <p class="sig-intro">The Parties, having read and understood the terms set forth in this Agreement, hereby execute it on the Effective Date stated above through their duly authorised representatives.</p>
  <div class="sig-grid">
    <div class="sig-card">
      <div class="sig-label">For &amp; on behalf of</div>
      <div class="sig-party">${escape(companyName)}</div>
      ${signatureImg ? `<img class="sig-image" src="${signatureImg}" alt="signature"/>` : ""}
      <div class="sig-line"></div>
      <div class="sig-meta">
        <div><span>Name:</span> ${escape(sigName) || "___________________________"}</div>
        <div><span>Designation:</span> ${escape(sigDesg) || "___________________________"}</div>
        <div><span>Date:</span> ___________________________</div>
        <div><span>Place:</span> ___________________________</div>
      </div>
      ${stampImg ? `<img class="stamp-image" src="${stampImg}" alt="stamp"/>` : `<div class="stamp-placeholder">Company Stamp</div>`}
    </div>
    <div class="sig-card">
      <div class="sig-label">For &amp; on behalf of</div>
      <div class="sig-party">${escape(sigPartyName)}</div>
      <div class="sig-line tall"></div>
      <div class="sig-meta">
        <div><span>Name:</span> ___________________________</div>
        <div><span>Designation:</span> ___________________________</div>
        <div><span>Date:</span> ___________________________</div>
        <div><span>Place:</span> ___________________________</div>
      </div>
      <div class="stamp-placeholder">Authorised Stamp</div>
    </div>
  </div>
</section>

${annexHtml}

</body></html>`;
}
