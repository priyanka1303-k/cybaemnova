// PDF generation for agreements via print-to-PDF (browser print dialog).
// Generates a fully branded, A4-formatted document with cover page, sections, and signatures.

import { renderTemplate, bodyToHtml } from './renderTemplate';
import type { Agreement, AgreementSection } from '@/hooks/useAgreements';

interface BrandConfig {
  company_name?: string;
  company_legal_name?: string;
  company_address?: string;
  primary_color?: string; // hex
  logo_url?: string;
}

export function generateAgreementPdf(opts: {
  agreement: Agreement;
  sections: AgreementSection[];
  brand?: BrandConfig;
}) {
  const { agreement, sections, brand = {} } = opts;
  const primary = brand.primary_color || '#4f46e5';
  const company = brand.company_legal_name || brand.company_name || 'Cybaem Tech Pvt. Ltd.';
  const logo = brand.logo_url;

  const variables: Record<string, any> = {
    company_legal_name: company,
    company_address: brand.company_address || '',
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

  const sectionsHtml = sections
    .filter(s => !s.is_annexure)
    .map((s, idx) => `
      <section class="clause">
        <h2>${idx + 1}. ${escape(s.section_title)}${s.is_locked ? ' <span class="locked">🔒</span>' : ''}</h2>
        <div class="body">${bodyToHtml(renderTemplate(s.section_body, variables))}</div>
      </section>
    `).join('\n');

  const annexures = sections.filter(s => s.is_annexure);
  const annexHtml = annexures.length === 0 ? '' : `
    <div class="page-break"></div>
    <h1 class="annex-title">Annexures</h1>
    ${annexures.map((s, i) => `
      <section class="clause">
        <h2>Annexure ${String.fromCharCode(65 + i)} — ${escape(s.section_title)}</h2>
        <div class="body">${bodyToHtml(renderTemplate(s.section_body, variables))}</div>
      </section>
    `).join('\n')}
  `;

  const html = `<!DOCTYPE html>
<html>
<head>
<meta charset="utf-8" />
<title>${escape(agreement.agreement_number)} — ${escape(agreement.title)}</title>
<style>
  @page { size: A4; margin: 20mm 18mm 22mm 18mm; }
  @media print { .no-print { display: none; } }
  * { box-sizing: border-box; }
  body {
    font-family: 'Plus Jakarta Sans', 'Segoe UI', system-ui, -apple-system, sans-serif;
    color: #1a1a2e; line-height: 1.55; font-size: 10.5pt; margin: 0;
  }
  .cover {
    min-height: 90vh; display: flex; flex-direction: column; justify-content: space-between;
    padding: 40px 0; page-break-after: always;
  }
  .cover-top { text-align: center; }
  .cover-logo { max-height: 60px; margin-bottom: 24px; }
  .cover-brand { font-size: 11pt; letter-spacing: 3px; color: ${primary}; font-weight: 700; }
  .cover-rule { width: 80px; height: 3px; background: ${primary}; margin: 24px auto; }
  .cover-type { font-size: 13pt; color: #555; text-transform: uppercase; letter-spacing: 2px; margin-bottom: 12px; }
  .cover-title { font-size: 28pt; font-weight: 800; color: #0f172a; line-height: 1.2; margin: 0 40px; }
  .cover-meta { margin-top: 36px; font-size: 11pt; color: #475569; }
  .cover-meta .num { font-family: monospace; background: #f1f5f9; padding: 4px 10px; border-radius: 4px; color: ${primary}; font-weight: 600; }
  .cover-parties { margin-top: 50px; padding: 24px; background: #f8fafc; border-left: 4px solid ${primary}; text-align: left; }
  .cover-parties .row { display: flex; gap: 24px; margin-bottom: 12px; }
  .cover-parties .row:last-child { margin-bottom: 0; }
  .cover-parties .label { font-size: 8pt; text-transform: uppercase; letter-spacing: 1px; color: #64748b; font-weight: 600; }
  .cover-parties .val { font-size: 12pt; color: #0f172a; font-weight: 600; }
  .cover-foot { text-align: center; font-size: 9pt; color: #94a3b8; }
  .clause { margin-bottom: 18px; page-break-inside: avoid; }
  h1.annex-title { font-size: 20pt; color: ${primary}; border-bottom: 2px solid ${primary}; padding-bottom: 8px; }
  h2 { font-size: 12pt; color: #0f172a; margin: 20px 0 8px; padding-left: 10px; border-left: 3px solid ${primary}; }
  h2 .locked { font-size: 9pt; color: #94a3b8; }
  .body p { margin: 6px 0; text-align: justify; }
  .body ul { padding-left: 20px; margin: 6px 0; }
  .body li { margin-bottom: 3px; }
  table { width: 100%; border-collapse: collapse; margin: 10px 0; font-size: 9.5pt; }
  th, td { border: 1px solid #e2e8f0; padding: 6px 8px; text-align: left; vertical-align: top; }
  th { background: ${primary}; color: white; font-weight: 600; }
  tr:nth-child(even) td { background: #f8fafc; }
  .page-break { page-break-before: always; }
  .footer-print {
    position: fixed; bottom: 8mm; left: 18mm; right: 18mm;
    font-size: 8pt; color: #94a3b8; display: flex; justify-content: space-between;
    border-top: 1px solid #e2e8f0; padding-top: 4px;
  }
  .review-banner {
    background: #fef3c7; border-left: 4px solid #f59e0b; padding: 10px 14px;
    font-size: 9pt; color: #78350f; margin: 16px 0; border-radius: 4px;
  }
</style>
</head>
<body>
  <!-- COVER -->
  <div class="cover">
    <div class="cover-top">
      ${logo ? `<img src="${logo}" class="cover-logo" alt="logo" />` : ''}
      <div class="cover-brand">${escape((company || '').toUpperCase())}</div>
      <div class="cover-rule"></div>
      <div class="cover-type">${escape(agreement.agreement_type.replace(/_/g, ' '))}</div>
      <h1 class="cover-title">${escape(agreement.title)}</h1>
      <div class="cover-meta">
        <span class="num">${escape(agreement.agreement_number)}</span>
        &nbsp;&nbsp;·&nbsp;&nbsp;
        Effective: ${escape(formatDate(agreement.effective_date) || '—')}
      </div>
      <div class="cover-parties">
        <div class="row">
          <div style="flex:1">
            <div class="label">Service Provider</div>
            <div class="val">${escape(company)}</div>
          </div>
          <div style="flex:1">
            <div class="label">Counterparty</div>
            <div class="val">${escape(agreement.counterparty_legal_name || agreement.counterparty_name || '—')}</div>
          </div>
        </div>
        ${agreement.contract_value ? `<div class="row">
          <div style="flex:1">
            <div class="label">Contract Value</div>
            <div class="val">${formatINR(agreement.contract_value)}</div>
          </div>
          <div style="flex:1">
            <div class="label">Currency</div>
            <div class="val">${escape(agreement.currency || 'INR')}</div>
          </div>
        </div>` : ''}
      </div>
    </div>
    <div class="cover-foot">
      Confidential · Prepared by ${escape(company)} · ${new Date().toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' })}
    </div>
  </div>

  <!-- BODY -->
  <div class="review-banner">
    <strong>Legal Review Recommended:</strong> This agreement uses AI-drafted India-standard clauses.
    Please have it reviewed by qualified legal counsel before execution.
  </div>
  ${sectionsHtml}
  ${annexHtml}

  <div class="footer-print">
    <span>${escape(company)}</span>
    <span>${escape(agreement.agreement_number)}</span>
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
  document.body.appendChild(iframe);

  const doc = iframe.contentDocument || iframe.contentWindow?.document;
  if (!doc) throw new Error('Could not open print frame');
  doc.open();
  doc.write(html);
  doc.close();

  setTimeout(() => {
    iframe.contentWindow?.focus();
    iframe.contentWindow?.print();
    setTimeout(() => document.body.removeChild(iframe), 1500);
  }, 600);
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
