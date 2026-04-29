// Premium, multi-page corporate PDF for business agreements (browser quick-preview).
// For final, signature-ready PDFs the AgreementBuilder calls the
// `generate-agreement-pdf` edge function which uses the same template HTML
// rendered server-side via headless Chromium.

import { renderTemplate, bodyToHtml } from './renderTemplate';
import type { Agreement, AgreementSection } from '@/hooks/useAgreements';
import type { CompanyProfile } from '@/hooks/useCompanyProfile';
import { resolveCompanyAddress } from '@/hooks/useCompanyProfile';

interface SignerInfo {
  party_name: string;
  legal_name?: string | null;
  designation?: string | null;
  email?: string | null;
  role?: string | null;
}

const TYPE_LABEL: Record<string, string> = {
  amc_infrastructure: 'Annual Maintenance Agreement — IT Infrastructure',
  amc_computer: 'Annual Maintenance Agreement — Computer',
  amc_network: 'Annual Maintenance Agreement — Network',
  amc_server_cloud: 'Annual Maintenance Agreement — Server & Cloud',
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

export function buildAgreementVariables(
  agreement: Agreement,
  company?: CompanyProfile | null,
): Record<string, any> {
  const companyName = company?.legal_name || company?.company_name || 'Your Company';
  const companyAddress = resolveCompanyAddress(company || undefined);
  return {
    company_name: company?.company_name || companyName,
    legal_name: companyName,
    company_legal_name: companyName,
    company_address: companyAddress,
    company_logo: company?.logo_url || '',
    company_email: company?.primary_email || '',
    company_phone: company?.primary_phone || '',
    company_website: company?.website || '',
    gst_number: company?.gst_number || '',
    cin_number: company?.cin_number || '',
    pan_number: company?.pan_number || company?.tax_id || '',
    authorized_signatory: company?.authorized_signatory_name || '',
    signatory_designation: company?.authorized_signatory_designation || '',
    counterparty_legal_name: agreement.counterparty_legal_name || agreement.counterparty_name || '',
    counterparty_address: (agreement as any).counterparty_address || '',
    counterparty_email: agreement.counterparty_email || '',
    effective_date: formatDate(agreement.effective_date),
    start_date: formatDate(agreement.start_date),
    end_date: formatDate(agreement.end_date),
    contract_value: formatINR(agreement.contract_value),
    governing_law: (agreement as any).governing_law || 'India',
    jurisdiction: (agreement as any).jurisdiction || 'Hyderabad, Telangana',
    ...(agreement.variables || {}),
  };
}

interface PdfPageSetup {
  size: 'A4' | 'Letter' | 'Legal';
  orientation: 'portrait' | 'landscape';
  margins: { top: number; right: number; bottom: number; left: number }; // mm
}
const PDF_PAGE_DIMS: Record<'A4' | 'Letter' | 'Legal', { w: number; h: number }> = {
  A4:     { w: 210,   h: 297   },
  Letter: { w: 215.9, h: 279.4 },
  Legal:  { w: 215.9, h: 355.6 },
};

export interface PdfFinancials {
  payment?: {
    payment_type: string;
    total_amount: number;
    currency?: string;
    start_date?: string | null;
    end_date?: string | null;
    invoice_generation?: string;
    invoice_day?: number | null;
    grace_period_days?: number;
    late_fee_percent?: number | null;
  } | null;
  schedule?: Array<{
    installment_no: number;
    period_label?: string | null;
    amount: number;
    due_date: string;
    status?: string;
  }>;
  escalation?: Array<{
    level: number;
    contact_name: string;
    role_title?: string | null;
    email?: string | null;
    phone?: string | null;
    contact_type?: string;
    escalate_after_hours?: number;
  }>;
}

export function generateAgreementPdf(opts: {
  agreement: Agreement;
  sections: AgreementSection[];
  company?: CompanyProfile | null;
  signers?: SignerInfo[];
  pageSetup?: PdfPageSetup;
  financials?: PdfFinancials;
}) {
  const { agreement, sections, company, signers = [], pageSetup, financials } = opts;
  const ps: PdfPageSetup = pageSetup || { size: 'A4', orientation: 'portrait', margins: { top: 22, right: 20, bottom: 22, left: 20 } };
  const dim = PDF_PAGE_DIMS[ps.size];
  const pageW = ps.orientation === 'landscape' ? dim.h : dim.w;
  const pageH = ps.orientation === 'landscape' ? dim.w : dim.h;

  const primary = company?.brand_color_primary || '#4338ca';
  const accent  = company?.brand_color_secondary || '#8b5cf6';
  const companyName = company?.legal_name || company?.company_name || 'Your Company';
  const companyShort = company?.company_name || companyName;
  const website = company?.website || '';
  const contact = company?.primary_email || '';
  const phone = company?.primary_phone || '';
  const address = resolveCompanyAddress(company || undefined);
  const logo = company?.logo_url;
  const sigName = company?.authorized_signatory_name || '';
  const sigDesg = company?.authorized_signatory_designation || '';
  const signatureImg = company?.signature_image_url;
  const stampImg = company?.company_stamp_url;
  const cin = company?.cin_number;
  const gst = company?.gst_number;

  const subtitle = TYPE_LABEL[agreement.agreement_type] || agreement.agreement_type.replace(/_/g, ' ');
  const variables = buildAgreementVariables(agreement, company);

  const mainSections   = sections.filter(s => !s.is_annexure);
  const annexSections  = sections.filter(s => s.is_annexure);

  const sectionsHtml = mainSections.map((s, idx) => `
    <section class="clause">
      <h2><span class="num">${idx + 1}.0</span>${escape(s.section_title)}</h2>
      <div class="body">${bodyToHtml(renderTemplate(s.section_body, variables))}</div>
    </section>
  `).join('\n');

  const annexHtml = annexSections.length === 0 ? '' : `
    <div class="page-break"></div>
    <div class="annex-cover">
      <div class="kicker">Schedules &amp; Annexures</div>
      <h1>Annexures</h1>
      <p>The following schedules form an integral part of this Agreement.</p>
    </div>` + annexSections.map((s, i) => `
      <section class="clause">
        <h2><span class="num">${String.fromCharCode(65 + i)}</span>${escape(s.section_title)}</h2>
        <div class="body">${bodyToHtml(renderTemplate(s.section_body, variables))}</div>
      </section>
    `).join('\n');

  // Financial sections
  const fmtINR = (n: number) => '₹ ' + Number(n || 0).toLocaleString('en-IN');
  const fmtDt = (d?: string | null) => d ? new Date(d).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' }) : '—';
  const PAY_LBL: Record<string, string> = { one_time: 'One-time', monthly: 'Monthly Recurring', quarterly: 'Quarterly', half_yearly: 'Half-Yearly', yearly: 'Yearly', custom: 'Custom' };
  const INV_LBL: Record<string, string> = { advance: 'Advance', on_start_date: 'On Start Date', monthly: 'Monthly', quarterly: 'Quarterly', yearly: 'Yearly', milestone: 'Milestone-based', custom: 'Custom' };

  const financialHtml = !financials?.payment ? '' : `
    <section class="clause">
      <h2><span class="num">$</span>Payment Terms</h2>
      <div class="body">
        <table style="width:100%;border-collapse:collapse;margin:8px 0;font-size:10pt;">
          <tr><td style="padding:6px 10px;border:1px solid #e2e8f0;background:#f8fafc;font-weight:600;width:40%;">Payment Type</td><td style="padding:6px 10px;border:1px solid #e2e8f0;">${escape(PAY_LBL[financials.payment.payment_type] || financials.payment.payment_type)}</td></tr>
          <tr><td style="padding:6px 10px;border:1px solid #e2e8f0;background:#f8fafc;font-weight:600;">Total Amount</td><td style="padding:6px 10px;border:1px solid #e2e8f0;font-weight:700;">${fmtINR(financials.payment.total_amount)}</td></tr>
          <tr><td style="padding:6px 10px;border:1px solid #e2e8f0;background:#f8fafc;font-weight:600;">Invoice Generation</td><td style="padding:6px 10px;border:1px solid #e2e8f0;">${escape(INV_LBL[financials.payment.invoice_generation || ''] || '—')}${financials.payment.invoice_day ? ` (Day ${financials.payment.invoice_day} of period)` : ''}</td></tr>
          <tr><td style="padding:6px 10px;border:1px solid #e2e8f0;background:#f8fafc;font-weight:600;">Period</td><td style="padding:6px 10px;border:1px solid #e2e8f0;">${fmtDt(financials.payment.start_date)} → ${fmtDt(financials.payment.end_date)}</td></tr>
          <tr><td style="padding:6px 10px;border:1px solid #e2e8f0;background:#f8fafc;font-weight:600;">Grace Period</td><td style="padding:6px 10px;border:1px solid #e2e8f0;">${financials.payment.grace_period_days || 0} days</td></tr>
          ${financials.payment.late_fee_percent ? `<tr><td style="padding:6px 10px;border:1px solid #e2e8f0;background:#f8fafc;font-weight:600;">Late Fee</td><td style="padding:6px 10px;border:1px solid #e2e8f0;">${financials.payment.late_fee_percent}%</td></tr>` : ''}
        </table>
      </div>
    </section>
    ${(financials.schedule && financials.schedule.length > 0) ? `
    <section class="clause">
      <h2><span class="num">#</span>Payment Schedule</h2>
      <div class="body">
        <table style="width:100%;border-collapse:collapse;margin:8px 0;font-size:9.5pt;">
          <thead><tr style="background:${primary};color:#fff;">
            <th style="padding:6px 10px;border:1px solid ${primary};text-align:left;">#</th>
            <th style="padding:6px 10px;border:1px solid ${primary};text-align:left;">Period</th>
            <th style="padding:6px 10px;border:1px solid ${primary};text-align:right;">Amount</th>
            <th style="padding:6px 10px;border:1px solid ${primary};text-align:left;">Due Date</th>
            <th style="padding:6px 10px;border:1px solid ${primary};text-align:left;">Status</th>
          </tr></thead>
          <tbody>
            ${financials.schedule.map(r => `<tr>
              <td style="padding:5px 10px;border:1px solid #e2e8f0;">${r.installment_no}</td>
              <td style="padding:5px 10px;border:1px solid #e2e8f0;">${escape(r.period_label || '')}</td>
              <td style="padding:5px 10px;border:1px solid #e2e8f0;text-align:right;font-weight:600;">${fmtINR(r.amount)}</td>
              <td style="padding:5px 10px;border:1px solid #e2e8f0;">${fmtDt(r.due_date)}</td>
              <td style="padding:5px 10px;border:1px solid #e2e8f0;text-transform:capitalize;">${escape(r.status || 'pending')}</td>
            </tr>`).join('')}
            <tr style="background:#f8fafc;font-weight:700;">
              <td colspan="2" style="padding:6px 10px;border:1px solid #e2e8f0;text-align:right;">Total</td>
              <td style="padding:6px 10px;border:1px solid #e2e8f0;text-align:right;">${fmtINR(financials.schedule.reduce((a, r) => a + Number(r.amount || 0), 0))}</td>
              <td colspan="2" style="border:1px solid #e2e8f0;"></td>
            </tr>
          </tbody>
        </table>
      </div>
    </section>` : ''}
    ${(financials.escalation && financials.escalation.length > 0) ? `
    <section class="clause">
      <h2><span class="num">!</span>Escalation Matrix</h2>
      <div class="body">
        <p style="margin:0 0 8px;color:#475569;font-size:10pt;">In the event of any dispute, SLA breach, or unresolved issue, communications shall be escalated as follows:</p>
        <table style="width:100%;border-collapse:collapse;margin:8px 0;font-size:9.5pt;">
          <thead><tr style="background:${primary};color:#fff;">
            <th style="padding:6px 10px;border:1px solid ${primary};text-align:left;">Level</th>
            <th style="padding:6px 10px;border:1px solid ${primary};text-align:left;">Contact</th>
            <th style="padding:6px 10px;border:1px solid ${primary};text-align:left;">Role</th>
            <th style="padding:6px 10px;border:1px solid ${primary};text-align:left;">Email / Phone</th>
            <th style="padding:6px 10px;border:1px solid ${primary};text-align:left;">Escalate After</th>
          </tr></thead>
          <tbody>
            ${financials.escalation.map(e => `<tr>
              <td style="padding:5px 10px;border:1px solid #e2e8f0;font-weight:700;">L${e.level}</td>
              <td style="padding:5px 10px;border:1px solid #e2e8f0;">${escape(e.contact_name || '')}${e.contact_type === 'external' ? ' <span style="font-size:8pt;color:#64748b;">(External)</span>' : ''}</td>
              <td style="padding:5px 10px;border:1px solid #e2e8f0;">${escape(e.role_title || '—')}</td>
              <td style="padding:5px 10px;border:1px solid #e2e8f0;font-size:9pt;">${escape(e.email || '')}${e.email && e.phone ? '<br/>' : ''}${escape(e.phone || '')}</td>
              <td style="padding:5px 10px;border:1px solid #e2e8f0;">${e.escalate_after_hours || 24}h</td>
            </tr>`).join('')}
          </tbody>
        </table>
      </div>
    </section>` : ''}
  `;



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
          <div class="sig-party">${escape(companyName)}</div>
          ${signatureImg ? `<img class="sig-image" src="${signatureImg}" alt="signature" />` : ''}
          <div class="sig-line"></div>
          <div class="sig-meta">
            <div><span>Name:</span> ${escape(sigName) || '___________________________'}</div>
            <div><span>Designation:</span> ${escape(sigDesg) || '___________________________'}</div>
            <div><span>Date:</span> ___________________________</div>
            <div><span>Place:</span> ___________________________</div>
          </div>
          ${stampImg ? `<img class="stamp-image" src="${stampImg}" alt="stamp" />` : '<div class="stamp-placeholder">Company Stamp</div>'}
        </div>
        ${externalSigners.map(s => `
          <div class="sig-card">
            <div class="sig-label">For &amp; on behalf of</div>
            <div class="sig-party">${escape(s.legal_name || s.party_name)}</div>
            <div class="sig-line tall"></div>
            <div class="sig-meta">
              <div><span>Name:</span> ${escape(s.party_name) || '___________________________'}</div>
              <div><span>Designation:</span> ${escape(s.designation || '') || '___________________________'}</div>
              <div><span>Date:</span> ___________________________</div>
              <div><span>Place:</span> ___________________________</div>
            </div>
            <div class="stamp-placeholder">Authorised Stamp</div>
          </div>
        `).join('')}
      </div>
    </section>
  `;

  const html = `<!DOCTYPE html>
<html>
<head>
<meta charset="utf-8" />
<title>${escape(sanitizeFilename((agreement.counterparty_name || agreement.counterparty_legal_name || 'Counterparty') + '_' + agreement.agreement_number))}</title>
<link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800&family=Plus+Jakarta+Sans:wght@600;700;800&display=swap" rel="stylesheet">
<style>
  /* === Configurable page setup === */
  @page {
    size: ${ps.size === 'Letter' ? 'Letter' : ps.size === 'Legal' ? 'Legal' : 'A4'} ${ps.orientation};
    margin: ${ps.margins.top}mm ${ps.margins.right}mm ${ps.margins.bottom}mm ${ps.margins.left}mm;
  }
  @media print {
    body { -webkit-print-color-adjust: exact; print-color-adjust: exact; }
    thead { display: table-header-group; }
    tfoot { display: table-footer-group; }
    tr, .clause, .sig-card, .toc, table { page-break-inside: avoid; }
    h2 { page-break-after: avoid; }
    .page-break { page-break-before: always; }
  }
  * { box-sizing: border-box; }
  html, body { margin: 0; padding: 0; }
  body {
    font-family: 'Inter', 'Segoe UI', system-ui, sans-serif;
    color: #0f172a; line-height: 1.7; font-size: 10.5pt; background: #ffffff;
  }
  .doc-body, .clause, .signature-block, .toc, .review-banner {
    max-width: 170mm; margin-left: auto; margin-right: auto;
  }
  /* Running header/footer — sit INSIDE the @page margin box, fully aligned with content */
  .running-header {
    position: fixed; top: -12mm; left: 0; right: 0; height: 10mm;
    display: flex; align-items: center; justify-content: space-between;
    border-bottom: 1px solid #e2e8f0; padding: 0;
  }
  .running-header .left { display: flex; align-items: center; gap: 8px; }
  .running-header .logo-mark {
    width: 24px; height: 24px; border-radius: 6px;
    background: linear-gradient(135deg, ${primary}, ${accent});
    color: #fff; font-weight: 800; font-size: 11pt;
    display: inline-flex; align-items: center; justify-content: center;
  }
  .running-header .brand { font-weight: 700; font-size: 9pt; color: #0f172a; }
  .running-header .brand small { display: block; font-weight: 500; font-size: 7pt; color: #64748b; letter-spacing: 0.5px; text-transform: uppercase; }
  .running-header .right { font-size: 8.5pt; color: #64748b; text-align: right; }
  .running-header .right .pill {
    display: inline-block; background: ${primary}14; color: ${primary};
    padding: 2px 8px; border-radius: 999px; font-weight: 600; font-size: 7.5pt;
    letter-spacing: 0.4px; text-transform: uppercase;
  }
  .running-footer {
    position: fixed; bottom: -12mm; left: 0; right: 0; height: 10mm;
    display: flex; align-items: center; justify-content: space-between;
    border-top: 1px solid #e2e8f0; padding: 3mm 0 0;
    font-size: 8pt; color: #94a3b8;
  }
  .running-footer .conf { color: ${primary}; font-weight: 600; letter-spacing: 1.2px; text-transform: uppercase; }
  .running-footer .pn::before { content: "Page " counter(page) " of " counter(pages); }
  .cover {
    position: relative; min-height: 252mm; padding: 0; margin: 0;
    page-break-after: always; overflow: hidden;
  }
  .cover::before {
    content: ""; position: absolute; inset: -20mm -20mm -20mm -20mm;
    background:
      radial-gradient(circle at 0% 0%, ${primary}1a, transparent 50%),
      radial-gradient(circle at 100% 100%, ${accent}1a, transparent 50%),
      linear-gradient(180deg, #ffffff 0%, #fafbff 100%);
    z-index: -1;
  }
  .cover .ribbon { position: absolute; top: -20mm; left: -20mm; right: -20mm; height: 8px;
    background: linear-gradient(90deg, ${primary}, ${accent}); }
  .cover-inner { padding: 6mm 0 4mm; display: flex; flex-direction: column; height: 100%; min-height: 248mm; }
  .cover-head { display: flex; align-items: center; gap: 14px; margin-bottom: 28mm; }
  .cover-head .logo-mark {
    width: 56px; height: 56px; border-radius: 12px;
    background: linear-gradient(135deg, ${primary}, ${accent});
    color: #fff; font-weight: 800; font-size: 26pt;
    display: inline-flex; align-items: center; justify-content: center;
    box-shadow: 0 8px 24px ${primary}40;
  }
  .cover-head .name { font-family: 'Plus Jakarta Sans', sans-serif; font-weight: 800; font-size: 16pt; color: #0f172a; }
  .cover-head .name small { display: block; font-weight: 500; font-size: 9pt; color: #64748b; letter-spacing: 1.5px; text-transform: uppercase; margin-top: 2px; }
  .cover-logo-img { max-height: 60px; max-width: 200px; object-fit: contain; }
  .cover-kicker {
    display: inline-block; padding: 6px 14px;
    background: ${primary}; color: #fff;
    font-size: 8pt; font-weight: 700; letter-spacing: 2px; text-transform: uppercase;
    border-radius: 4px; margin-bottom: 18px;
  }
  .cover-title {
    font-family: 'Plus Jakarta Sans', sans-serif;
    font-size: 36pt; font-weight: 800; color: #0f172a;
    line-height: 1.1; margin: 0 0 12px; letter-spacing: -1px; max-width: 160mm;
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
    font-family: 'JetBrains Mono', monospace; color: ${primary}; background: ${primary}10;
    display: inline-block; padding: 2px 10px; border-radius: 4px; font-size: 10pt;
  }
  .cover-foot {
    margin-top: 18px; padding-top: 14px; border-top: 1px dashed #cbd5e1;
    display: flex; justify-content: space-between; align-items: center;
    font-size: 8.5pt; color: #64748b;
  }
  .cover-foot .conf { color: ${primary}; font-weight: 700; letter-spacing: 1.2px; text-transform: uppercase; }
  .doc-body { padding-top: 4mm; }
  .review-banner {
    background: linear-gradient(90deg, #fef3c715, #fef3c705);
    border-left: 3px solid #f59e0b; padding: 10px 14px;
    font-size: 9pt; color: #78350f; margin: 0 0 18px; border-radius: 4px;
  }
  .toc { margin: 0 0 24px; }
  .toc h3 {
    font-family: 'Plus Jakarta Sans', sans-serif;
    font-size: 11pt; color: ${primary}; text-transform: uppercase; letter-spacing: 2px;
    margin: 0 0 10px; font-weight: 700;
  }
  .toc ol { columns: 2; column-gap: 24px; padding-left: 18px; margin: 0; font-size: 9.5pt; color: #334155; }
  .toc li { margin-bottom: 4px; break-inside: avoid; }
  .clause { margin-bottom: 24px; page-break-inside: avoid; }
  h2 {
    font-family: 'Plus Jakarta Sans', sans-serif;
    font-size: 12.5pt; color: #0f172a; font-weight: 700;
    margin: 24px 0 12px; display: flex; align-items: center; gap: 12px;
    padding-bottom: 6px; border-bottom: 1px solid #e2e8f0;
    page-break-after: avoid;
  }
  h2 .num {
    display: inline-flex; align-items: center; justify-content: center;
    min-width: 36px; height: 24px; padding: 0 8px;
    background: linear-gradient(135deg, ${primary}, ${accent});
    color: #fff; font-size: 9pt; font-weight: 700; border-radius: 4px;
    font-family: 'Inter', sans-serif;
  }
  .body p { margin: 0 0 10px; text-align: justify; hyphens: auto; line-height: 1.7; }
  .body p:last-child { margin-bottom: 0; }
  .body h1, .body h2, .body h3 {
    font-family: 'Plus Jakarta Sans', sans-serif; color: #0f172a;
    margin: 16px 0 8px; padding: 0; border: 0; display: block;
  }
  .body h1 { font-size: 13pt; font-weight: 700; }
  .body h3 { font-size: 11pt; font-weight: 600; }
  .body ul, .body ol { padding-left: 22px; margin: 8px 0 10px; }
  .body li { margin-bottom: 5px; text-align: justify; }
  .body strong { color: #0f172a; }
  table {
    width: 100%; border-collapse: collapse; margin: 12px 0;
    font-size: 9.5pt; border: 1px solid #e2e8f0; border-radius: 6px;
    overflow: hidden; table-layout: fixed; word-wrap: break-word;
  }
  th, td { padding: 9px 10px; text-align: left; vertical-align: top; border-bottom: 1px solid #e2e8f0; word-wrap: break-word; overflow-wrap: break-word; }
  th {
    background: linear-gradient(180deg, ${primary}, ${primary}dd);
    color: #fff; font-weight: 600; letter-spacing: 0.4px; text-transform: uppercase; font-size: 8.5pt;
  }
  tr:nth-child(even) td { background: #f8fafc; }
  tr:last-child td { border-bottom: none; }
  .annex-cover { padding: 30mm 0 18mm; text-align: center; }
  .annex-cover .kicker { color: ${primary}; font-weight: 700; letter-spacing: 3px; font-size: 9pt; text-transform: uppercase; margin-bottom: 8px; }
  .annex-cover h1 { font-family: 'Plus Jakarta Sans', sans-serif; font-size: 28pt; color: #0f172a; margin: 0 0 8px; font-weight: 800; }
  .annex-cover p { color: #64748b; font-size: 10.5pt; max-width: 120mm; margin: 0 auto; }
  .signature-block { margin-top: 28px; }
  .sig-intro { font-size: 10pt; color: #475569; margin: 6px 0 18px; font-style: italic; text-align: justify; }
  .sig-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 16px; }
  .sig-card {
    border: 1px solid #e2e8f0; border-radius: 10px; padding: 16px;
    background: linear-gradient(180deg, #ffffff, #fafbff); position: relative;
  }
  .sig-label { font-size: 7.5pt; text-transform: uppercase; letter-spacing: 1.5px; color: #64748b; font-weight: 700; }
  .sig-party { font-size: 11.5pt; font-weight: 700; color: #0f172a; margin: 4px 0 14px; font-family: 'Plus Jakarta Sans', sans-serif; }
  .sig-image { display: block; max-height: 50px; max-width: 180px; margin: 6px 0 0; object-fit: contain; }
  .sig-line { border-bottom: 1.5px solid #0f172a; margin: 22px 0 12px; }
  .sig-line.tall { margin-top: 50px; }
  .sig-meta { font-size: 9pt; color: #334155; }
  .sig-meta div { margin-bottom: 4px; }
  .sig-meta span { color: #64748b; font-weight: 600; display: inline-block; min-width: 75px; }
  .stamp-image { display: block; margin-top: 12px; max-height: 70px; max-width: 100px; opacity: 0.85; }
  .stamp-placeholder {
    margin-top: 12px; height: 60px; width: 100px; border: 1px dashed #cbd5e1; border-radius: 50%;
    display: flex; align-items: center; justify-content: center;
    font-size: 7.5pt; color: #94a3b8; text-transform: uppercase; letter-spacing: 1px;
  }
  .page-break { page-break-before: always; }
</style>
</head>
<body>

  <div class="running-header">
    <div class="left">
      ${logo
        ? `<img src="${logo}" style="height:24px;" alt="logo" />`
        : `<span class="logo-mark">${escape(initials(companyShort))}</span>`}
      <div class="brand">${escape(companyName)}<small>${escape(subtitle)}</small></div>
    </div>
    <div class="right">
      <div class="pill">${escape(agreement.agreement_number)}</div>
    </div>
  </div>

  <div class="running-footer">
    <span>${[website, contact].filter(Boolean).map(escape).join(' &middot; ')}</span>
    <span class="conf">Confidential</span>
    <span class="pn"></span>
  </div>

  <!-- COVER -->
  <div class="cover">
    <div class="ribbon"></div>
    <div class="cover-inner">
      <div class="cover-head">
        ${logo
          ? `<img src="${logo}" class="cover-logo-img" alt="logo" />`
          : `<span class="logo-mark">${escape(initials(companyShort))}</span>`}
        <div class="name">${escape(companyName)}<small>${escape(address || '')}</small></div>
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
            <div class="val">${escape(companyName)}</div>
          </div>
          <div class="item">
            <div class="label">Counterparty</div>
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
          ${cin ? `<div class="item"><div class="label">CIN</div><div class="val">${escape(cin)}</div></div>` : ''}
          ${gst ? `<div class="item"><div class="label">GSTIN</div><div class="val">${escape(gst)}</div></div>` : ''}
        </div>

        <div class="cover-foot">
          <span>Prepared by ${escape(companyName)} &middot; ${new Date().toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' })}</span>
          <span class="conf">Strictly Confidential</span>
        </div>
      </div>
    </div>
  </div>

  <!-- BODY -->
  <div class="doc-body">
    <div class="review-banner">
      <strong>Notice:</strong> This Agreement has been drafted using India-standard templates.
      Independent legal review is recommended prior to execution.
    </div>

    <div class="toc">
      <h3>Table of Contents</h3>
      <ol>
        ${mainSections.map(s => `<li>${escape(s.section_title)}</li>`).join('')}
        ${annexSections.length ? `<li><strong>Annexures</strong></li>` : ''}
        <li><strong>Signatures</strong></li>
      </ol>
    </div>

    ${sectionsHtml}

    ${financialHtml}

    ${signatureHtml}

    ${annexHtml}
  </div>

</body>
</html>`;

  const iframe = document.createElement('iframe');
  iframe.style.position = 'fixed';
  iframe.style.top = '-10000px';
  iframe.style.left = '-10000px';
  iframe.style.width = `${pageW}mm`;
  iframe.style.height = `${pageH}mm`;
  iframe.style.border = '0';
  document.body.appendChild(iframe);

  const doc = iframe.contentDocument || iframe.contentWindow?.document;
  if (!doc) throw new Error('Could not open print frame');
  doc.open();
  doc.write(html);
  doc.close();

  setTimeout(() => {
    iframe.contentWindow?.focus();
    iframe.contentWindow?.print();
    setTimeout(() => document.body.removeChild(iframe), 2000);
  }, 900);
}

function formatDate(d?: string | null): string {
  if (!d) return '';
  try { return new Date(d).toLocaleDateString('en-IN', { day: '2-digit', month: 'long', year: 'numeric' }); }
  catch { return d; }
}
function formatINR(v?: number | null): string {
  if (v === null || v === undefined) return '';
  return '₹ ' + Number(v).toLocaleString('en-IN');
}
function escape(s: string): string {
  return (s || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}
function initials(name: string): string {
  return (name || '?').split(/\s+/).filter(Boolean).slice(0, 2).map(w => w[0]?.toUpperCase() || '').join('') || '?';
}
function sanitizeFilename(s: string): string {
  return (s || 'Agreement').replace(/[^\w\-]+/g, '_').replace(/_+/g, '_').replace(/^_|_$/g, '').slice(0, 120);
}
