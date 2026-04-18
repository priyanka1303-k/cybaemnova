// Premium, multi-page corporate PDF for business agreements.
// Uses browser print-to-PDF with running header/footer, cover page, parties block,
// numbered clauses, signature panel and annexures.

import { renderTemplate, bodyToHtml } from './renderTemplate';
import type { Agreement, AgreementSection } from '@/hooks/useAgreements';

interface BrandConfig {
  company_name?: string;
  company_legal_name?: string;
  company_address?: string;
  company_email?: string;
  company_phone?: string;
  company_website?: string;
  primary_color?: string; // hex
  accent_color?: string;  // hex
  logo_url?: string;
}

interface SignerInfo {
  party_name: string;
  legal_name?: string | null;
  designation?: string | null;
  email?: string | null;
  role?: string | null;
}

const TYPE_LABEL: Record<string, string> = {
  amc_infra: 'Annual Maintenance Agreement — IT Infrastructure',
  amc_software: 'Annual Maintenance Agreement — Software',
  amc_cloud: 'Annual Maintenance Agreement — Cloud',
  project_networking: 'Project Agreement — Networking',
  project_software: 'Project Agreement — Software Development',
  project_cloud: 'Project Agreement — Cloud Services',
  project_staffing: 'Project Agreement — Staffing',
  nda_mutual: 'Mutual Non-Disclosure Agreement',
  nda_oneway: 'One-Way Non-Disclosure Agreement',
  vendor: 'Vendor Agreement',
  partnership: 'Partnership Agreement',
  investor: 'Investor Agreement',
};

export function generateAgreementPdf(opts: {
  agreement: Agreement;
  sections: AgreementSection[];
  brand?: BrandConfig;
  signers?: SignerInfo[];
}) {
  const { agreement, sections, brand = {}, signers = [] } = opts;

  const primary = brand.primary_color || '#4338ca';   // Indigo 700
  const accent  = brand.accent_color  || '#8b5cf6';   // Violet 500
  const company = brand.company_legal_name || brand.company_name || 'Cybaem Tech Pvt. Ltd.';
  const website = brand.company_website || 'www.cybaemtech.com';
  const contact = brand.company_email || 'hello@cybaemtech.com';
  const address = brand.company_address || 'Hyderabad, Telangana, India';
  const logo    = brand.logo_url;

  const subtitle = TYPE_LABEL[agreement.agreement_type] || agreement.agreement_type.replace(/_/g, ' ');

  const variables: Record<string, any> = {
    company_legal_name: company,
    company_address: address,
    counterparty_legal_name: agreement.counterparty_legal_name || agreement.counterparty_name || '',
    counterparty_address: (agreement as any).counterparty_address || '',
    effective_date: formatDate(agreement.effective_date),
    start_date: formatDate(agreement.start_date),
    end_date: formatDate(agreement.end_date),
    contract_value: formatINR(agreement.contract_value),
    governing_law: (agreement as any).governing_law || 'India',
    jurisdiction: (agreement as any).jurisdiction || 'Hyderabad, Telangana',
    ...(agreement.variables || {}),
  };

  const mainSections   = sections.filter(s => !s.is_annexure);
  const annexSections  = sections.filter(s => s.is_annexure);

  const sectionsHtml = mainSections.map((s, idx) => `
    <section class="clause">
      <h2><span class="num">${String(idx + 1).padStart(2, '0')}</span>${escape(s.section_title)}</h2>
      <div class="body">${bodyToHtml(renderTemplate(s.section_body, variables))}</div>
    </section>
  `).join('\n');

  const annexHtml = annexSections.length === 0 ? '' : `
    <div class="page-break"></div>
    <div class="annex-cover">
      <div class="kicker">Schedules &amp; Annexures</div>
      <h1>Annexures</h1>
      <p>The following schedules form an integral part of this Agreement.</p>
    </div>
    ${annexSections.map((s, i) => `
      <section class="clause">
        <h2><span class="num">${String.fromCharCode(65 + i)}</span>${escape(s.section_title)}</h2>
        <div class="body">${bodyToHtml(renderTemplate(s.section_body, variables))}</div>
      </section>
    `).join('\n')}
  `;

  // Signature block — pair company with each external signer (or fallback to counterparty)
  const externalSigners = signers.length > 0
    ? signers.filter(s => (s.role || '').toLowerCase() !== 'company')
    : [{ party_name: agreement.counterparty_legal_name || agreement.counterparty_name || '—', designation: '', email: agreement.counterparty_email || '' }];

  const signatureHtml = `
    <section class="signature-block">
      <h2><span class="num">✎</span>In Witness Whereof</h2>
      <p class="sig-intro">The Parties, having read and understood the terms set forth in this Agreement, hereby execute it on the Effective Date stated above through their duly authorised representatives.</p>
      <div class="sig-grid">
        <div class="sig-card">
          <div class="sig-label">For &amp; on behalf of</div>
          <div class="sig-party">${escape(company)}</div>
          <div class="sig-line"></div>
          <div class="sig-meta">
            <div><span>Name:</span> ___________________________</div>
            <div><span>Designation:</span> ___________________________</div>
            <div><span>Date:</span> ___________________________</div>
            <div><span>Place:</span> ___________________________</div>
          </div>
        </div>
        ${externalSigners.map(s => `
          <div class="sig-card">
            <div class="sig-label">For &amp; on behalf of</div>
            <div class="sig-party">${escape(s.legal_name || s.party_name)}</div>
            <div class="sig-line"></div>
            <div class="sig-meta">
              <div><span>Name:</span> ${escape(s.party_name) || '___________________________'}</div>
              <div><span>Designation:</span> ${escape(s.designation || '') || '___________________________'}</div>
              <div><span>Date:</span> ___________________________</div>
              <div><span>Place:</span> ___________________________</div>
            </div>
          </div>
        `).join('')}
      </div>
    </section>
  `;

  const html = `<!DOCTYPE html>
<html>
<head>
<meta charset="utf-8" />
<title>${escape(agreement.agreement_number)} — ${escape(agreement.title)}</title>
<link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800&family=Plus+Jakarta+Sans:wght@600;700;800&display=swap" rel="stylesheet">
<style>
  /* ---------- PAGE & PRINT ---------- */
  @page {
    size: A4;
    margin: 22mm 16mm 20mm 16mm;
    @top-left { content: ""; }
    @bottom-center { content: ""; }
  }
  @media print {
    .no-print { display: none !important; }
    body { -webkit-print-color-adjust: exact; print-color-adjust: exact; }
    thead { display: table-header-group; }
  }
  * { box-sizing: border-box; }
  html, body { margin: 0; padding: 0; }
  body {
    font-family: 'Inter', 'Segoe UI', system-ui, -apple-system, sans-serif;
    color: #0f172a;
    line-height: 1.6;
    font-size: 10.5pt;
    background: #ffffff;
  }

  /* ---------- RUNNING HEADER (fixed, every page) ---------- */
  .running-header {
    position: fixed; top: -16mm; left: 0; right: 0; height: 14mm;
    display: flex; align-items: center; justify-content: space-between;
    border-bottom: 1px solid #e2e8f0; padding: 0 2mm;
  }
  .running-header .left { display: flex; align-items: center; gap: 8px; }
  .running-header .logo-mark {
    width: 26px; height: 26px; border-radius: 6px;
    background: linear-gradient(135deg, ${primary}, ${accent});
    color: #fff; font-weight: 800; font-size: 12pt;
    display: inline-flex; align-items: center; justify-content: center;
    font-family: 'Plus Jakarta Sans', sans-serif;
  }
  .running-header .brand { font-weight: 700; font-size: 9.5pt; color: #0f172a; }
  .running-header .brand small { display: block; font-weight: 500; font-size: 7.5pt; color: #64748b; letter-spacing: 0.5px; text-transform: uppercase; }
  .running-header .right { font-size: 8.5pt; color: #64748b; text-align: right; }
  .running-header .right .pill {
    display: inline-block; background: ${primary}14; color: ${primary};
    padding: 2px 8px; border-radius: 999px; font-weight: 600; font-size: 7.5pt;
    letter-spacing: 0.4px; text-transform: uppercase;
  }

  /* ---------- RUNNING FOOTER ---------- */
  .running-footer {
    position: fixed; bottom: -14mm; left: 0; right: 0; height: 12mm;
    display: flex; align-items: center; justify-content: space-between;
    border-top: 1px solid #e2e8f0; padding: 4mm 2mm 0;
    font-size: 8pt; color: #94a3b8;
  }
  .running-footer .conf {
    color: ${primary}; font-weight: 600; letter-spacing: 1.2px; text-transform: uppercase;
  }
  .running-footer .pn::before { content: "Page " counter(page) " of " counter(pages); }

  /* ---------- COVER ---------- */
  .cover {
    position: relative; min-height: 252mm; padding: 0; margin: 0;
    page-break-after: always; overflow: hidden;
  }
  .cover::before {
    content: ""; position: absolute; inset: 0;
    background:
      radial-gradient(circle at 0% 0%, ${primary}1a, transparent 50%),
      radial-gradient(circle at 100% 100%, ${accent}1a, transparent 50%),
      linear-gradient(180deg, #ffffff 0%, #fafbff 100%);
    z-index: -1;
  }
  .cover .ribbon {
    position: absolute; top: 0; left: 0; right: 0; height: 8px;
    background: linear-gradient(90deg, ${primary}, ${accent});
  }
  .cover-inner { padding: 18mm 12mm 14mm; display: flex; flex-direction: column; height: 100%; min-height: 248mm; }
  .cover-head { display: flex; align-items: center; gap: 14px; margin-bottom: 28mm; }
  .cover-head .logo-mark {
    width: 56px; height: 56px; border-radius: 12px;
    background: linear-gradient(135deg, ${primary}, ${accent});
    color: #fff; font-weight: 800; font-size: 26pt;
    display: inline-flex; align-items: center; justify-content: center;
    font-family: 'Plus Jakarta Sans', sans-serif;
    box-shadow: 0 8px 24px ${primary}40;
  }
  .cover-head .name { font-family: 'Plus Jakarta Sans', sans-serif; font-weight: 800; font-size: 16pt; color: #0f172a; }
  .cover-head .name small { display: block; font-weight: 500; font-size: 9pt; color: #64748b; letter-spacing: 1.5px; text-transform: uppercase; margin-top: 2px; }
  .cover-logo-img { max-height: 50px; }

  .cover-kicker {
    display: inline-block; padding: 6px 14px;
    background: ${primary}; color: #fff;
    font-size: 8pt; font-weight: 700; letter-spacing: 2px; text-transform: uppercase;
    border-radius: 4px; margin-bottom: 18px;
  }
  .cover-title {
    font-family: 'Plus Jakarta Sans', sans-serif;
    font-size: 36pt; font-weight: 800; color: #0f172a;
    line-height: 1.1; margin: 0 0 12px; letter-spacing: -1px;
    max-width: 160mm;
  }
  .cover-subtitle { font-size: 14pt; color: #475569; font-weight: 500; margin-bottom: 24px; }
  .cover-rule { width: 80px; height: 4px; background: linear-gradient(90deg, ${primary}, ${accent}); border-radius: 2px; margin: 28px 0; }

  .cover-parties {
    margin-top: auto; background: #ffffff; border: 1px solid #e2e8f0;
    border-radius: 12px; padding: 18px; box-shadow: 0 4px 18px rgba(15, 23, 42, 0.04);
  }
  .cover-parties .grid { display: grid; grid-template-columns: 1fr 1fr; gap: 14px 24px; }
  .cover-parties .item .label {
    font-size: 7.5pt; text-transform: uppercase; letter-spacing: 1.5px;
    color: #64748b; font-weight: 700; margin-bottom: 4px;
  }
  .cover-parties .item .val { font-size: 11pt; color: #0f172a; font-weight: 600; }
  .cover-parties .item .val.num {
    font-family: 'JetBrains Mono', 'Courier New', monospace;
    color: ${primary}; background: ${primary}10;
    display: inline-block; padding: 2px 10px; border-radius: 4px; font-size: 10pt;
  }

  .cover-foot {
    margin-top: 18px; padding-top: 14px; border-top: 1px dashed #cbd5e1;
    display: flex; justify-content: space-between; align-items: center;
    font-size: 8.5pt; color: #64748b;
  }
  .cover-foot .conf { color: ${primary}; font-weight: 700; letter-spacing: 1.2px; text-transform: uppercase; }

  /* ---------- BODY CONTENT ---------- */
  .doc-body { padding-top: 4mm; }
  .review-banner {
    background: linear-gradient(90deg, #fef3c715, #fef3c705);
    border-left: 3px solid #f59e0b; padding: 10px 14px;
    font-size: 9pt; color: #78350f; margin: 0 0 18px; border-radius: 4px;
  }

  /* TOC */
  .toc { margin: 0 0 24px; }
  .toc h3 {
    font-family: 'Plus Jakarta Sans', sans-serif;
    font-size: 11pt; color: ${primary}; text-transform: uppercase; letter-spacing: 2px;
    margin: 0 0 10px; font-weight: 700;
  }
  .toc ol { columns: 2; column-gap: 24px; padding-left: 18px; margin: 0; font-size: 9.5pt; color: #334155; }
  .toc li { margin-bottom: 4px; break-inside: avoid; }

  /* Clauses */
  .clause { margin-bottom: 18px; page-break-inside: avoid; }
  h2 {
    font-family: 'Plus Jakarta Sans', sans-serif;
    font-size: 12.5pt; color: #0f172a; font-weight: 700;
    margin: 22px 0 10px; display: flex; align-items: center; gap: 12px;
    padding-bottom: 6px; border-bottom: 1px solid #e2e8f0;
  }
  h2 .num {
    display: inline-flex; align-items: center; justify-content: center;
    min-width: 28px; height: 28px; padding: 0 8px;
    background: linear-gradient(135deg, ${primary}, ${accent});
    color: #fff; font-size: 9.5pt; font-weight: 700;
    border-radius: 6px; font-family: 'Inter', sans-serif;
  }
  .body p { margin: 6px 0; text-align: justify; }
  .body ul, .body ol { padding-left: 22px; margin: 8px 0; }
  .body li { margin-bottom: 4px; }
  .body strong { color: #0f172a; }

  /* Tables */
  table {
    width: 100%; border-collapse: collapse; margin: 12px 0;
    font-size: 9.5pt; border: 1px solid #e2e8f0; border-radius: 6px; overflow: hidden;
  }
  th, td { padding: 9px 10px; text-align: left; vertical-align: top; border-bottom: 1px solid #e2e8f0; }
  th {
    background: linear-gradient(180deg, ${primary}, ${primary}dd);
    color: #fff; font-weight: 600; letter-spacing: 0.4px; text-transform: uppercase; font-size: 8.5pt;
  }
  tr:nth-child(even) td { background: #f8fafc; }
  tr:last-child td { border-bottom: none; }

  /* Highlight blocks */
  .callout {
    margin: 12px 0; padding: 12px 16px; border-radius: 8px;
    background: ${primary}08; border-left: 3px solid ${primary};
    font-size: 10pt; color: #1e293b;
  }
  .callout.sla { background: ${accent}08; border-left-color: ${accent}; }
  .callout .ttl { font-weight: 700; color: ${primary}; margin-bottom: 4px; font-size: 9pt; text-transform: uppercase; letter-spacing: 1px; }

  /* Annexure cover */
  .annex-cover { padding: 30mm 0 18mm; text-align: center; page-break-after: avoid; }
  .annex-cover .kicker { color: ${primary}; font-weight: 700; letter-spacing: 3px; font-size: 9pt; text-transform: uppercase; margin-bottom: 8px; }
  .annex-cover h1 {
    font-family: 'Plus Jakarta Sans', sans-serif;
    font-size: 28pt; color: #0f172a; margin: 0 0 8px; font-weight: 800; letter-spacing: -0.5px;
  }
  .annex-cover p { color: #64748b; font-size: 10.5pt; max-width: 120mm; margin: 0 auto; }

  /* Signature block */
  .signature-block { margin-top: 28px; page-break-inside: avoid; }
  .sig-intro { font-size: 10pt; color: #475569; margin: 6px 0 18px; font-style: italic; }
  .sig-grid {
    display: grid; grid-template-columns: 1fr 1fr; gap: 16px;
  }
  .sig-card {
    border: 1px solid #e2e8f0; border-radius: 10px; padding: 16px;
    background: linear-gradient(180deg, #ffffff, #fafbff);
  }
  .sig-label { font-size: 7.5pt; text-transform: uppercase; letter-spacing: 1.5px; color: #64748b; font-weight: 700; }
  .sig-party { font-size: 11.5pt; font-weight: 700; color: #0f172a; margin: 4px 0 36px; font-family: 'Plus Jakarta Sans', sans-serif; }
  .sig-line { border-bottom: 1.5px solid #0f172a; margin-bottom: 14px; }
  .sig-meta { font-size: 9pt; color: #334155; }
  .sig-meta div { margin-bottom: 4px; }
  .sig-meta span { color: #64748b; font-weight: 600; display: inline-block; min-width: 75px; }

  .page-break { page-break-before: always; }
</style>
</head>
<body>

  <!-- RUNNING HEADER (renders on every page after cover via fixed positioning trick in print preview) -->
  <div class="running-header">
    <div class="left">
      ${logo
        ? `<img src="${logo}" style="height:24px;" alt="logo" />`
        : `<span class="logo-mark">${escape(initials(company))}</span>`}
      <div class="brand">${escape(company)}<small>${escape(subtitle)}</small></div>
    </div>
    <div class="right">
      <div class="pill">${escape(agreement.agreement_number)}</div>
    </div>
  </div>

  <!-- RUNNING FOOTER -->
  <div class="running-footer">
    <span>${escape(website)} &middot; ${escape(contact)}</span>
    <span class="conf">Confidential</span>
    <span class="pn"></span>
  </div>

  <!-- ============== COVER PAGE ============== -->
  <div class="cover">
    <div class="ribbon"></div>
    <div class="cover-inner">
      <div class="cover-head">
        ${logo
          ? `<img src="${logo}" class="cover-logo-img" alt="logo" />`
          : `<span class="logo-mark">${escape(initials(company))}</span>`}
        <div class="name">${escape(company)}<small>${escape(address)}</small></div>
      </div>

      <div>
        <span class="cover-kicker">${escape(agreement.agreement_type.replace(/_/g, ' '))}</span>
        <h1 class="cover-title">${escape(agreement.title)}</h1>
        <div class="cover-subtitle">${escape(subtitle)}</div>
        <div class="cover-rule"></div>
      </div>

      <div class="cover-parties">
        <div class="grid">
          <div class="item">
            <div class="label">Agreement No.</div>
            <div class="val num">${escape(agreement.agreement_number)}</div>
          </div>
          <div class="item">
            <div class="label">Effective Date</div>
            <div class="val">${escape(formatDate(agreement.effective_date) || '—')}</div>
          </div>
          <div class="item">
            <div class="label">Service Provider</div>
            <div class="val">${escape(company)}</div>
          </div>
          <div class="item">
            <div class="label">Client / Counterparty</div>
            <div class="val">${escape(agreement.counterparty_legal_name || agreement.counterparty_name || '—')}</div>
          </div>
          ${agreement.contract_value ? `
          <div class="item">
            <div class="label">Contract Value</div>
            <div class="val">${escape(formatINR(agreement.contract_value))}</div>
          </div>
          <div class="item">
            <div class="label">Currency</div>
            <div class="val">${escape(agreement.currency || 'INR')}</div>
          </div>` : ''}
          ${agreement.start_date || agreement.end_date ? `
          <div class="item">
            <div class="label">Term</div>
            <div class="val">${escape(formatDate(agreement.start_date) || '—')} &mdash; ${escape(formatDate(agreement.end_date) || '—')}</div>
          </div>` : ''}
        </div>

        <div class="cover-foot">
          <span>Prepared by ${escape(company)} &middot; ${new Date().toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' })}</span>
          <span class="conf">Strictly Confidential</span>
        </div>
      </div>
    </div>
  </div>

  <!-- ============== BODY ============== -->
  <div class="doc-body">

    <div class="review-banner">
      <strong>Notice:</strong> This Agreement has been drafted using India-standard templates.
      Independent legal review is recommended prior to execution.
    </div>

    <div class="toc">
      <h3>Table of Contents</h3>
      <ol>
        ${mainSections.map((s, i) => `<li>${escape(s.section_title)}</li>`).join('')}
        ${annexSections.length ? `<li><strong>Annexures</strong></li>` : ''}
        <li><strong>Signatures</strong></li>
      </ol>
    </div>

    ${sectionsHtml}

    ${signatureHtml}

    ${annexHtml}
  </div>

</body>
</html>`;

  // Open in hidden iframe and trigger print
  const iframe = document.createElement('iframe');
  iframe.style.position = 'fixed';
  iframe.style.top = '-10000px';
  iframe.style.left = '-10000px';
  iframe.style.width = '210mm';
  iframe.style.height = '297mm';
  iframe.style.border = '0';
  document.body.appendChild(iframe);

  const doc = iframe.contentDocument || iframe.contentWindow?.document;
  if (!doc) throw new Error('Could not open print frame');
  doc.open();
  doc.write(html);
  doc.close();

  // Wait for fonts/images to settle, then print
  setTimeout(() => {
    iframe.contentWindow?.focus();
    iframe.contentWindow?.print();
    setTimeout(() => document.body.removeChild(iframe), 2000);
  }, 900);
}

function formatDate(d?: string | null): string {
  if (!d) return '';
  try {
    return new Date(d).toLocaleDateString('en-IN', { day: '2-digit', month: 'long', year: 'numeric' });
  } catch { return d; }
}
function formatINR(v?: number | null): string {
  if (v === null || v === undefined) return '';
  return '₹ ' + Number(v).toLocaleString('en-IN');
}
function escape(s: string): string {
  return (s || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}
function initials(name: string): string {
  return (name || '?')
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map(w => w[0]?.toUpperCase() || '')
    .join('') || '?';
}
