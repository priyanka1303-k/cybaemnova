import { format } from 'date-fns';
import jsPDF from 'jspdf';
import html2canvas from 'html2canvas';

export interface ProposalPdfConfig {
  companyName: string;
  companyLogo?: string | null;
  companyAddress?: string;
  companyPhone?: string;
  companyEmail?: string;
  companyWebsite?: string;
  companyGst?: string;
  proposalNumber: number;
  proposalTitle: string;
  createdAt: string;
  currency: string;
  amount: number;
  status: string;
  taxMode?: 'exclusive' | 'inclusive';
  taxRate?: number;
  taxAmount?: number;
  subtotal?: number;
  discountAmount?: number;
  clientName?: string;
  clientCompany?: string;
  clientEmail?: string;
  clientPhone?: string;
  clientAddress?: string;
  sections: Record<string, string>;
  primaryColor?: string;
  lineItems?: Array<{ sr_no: number; item_name: string; description: string; quantity: number; unit_price?: number; rate?: number; total_price?: number; total?: number; tax_percent?: number }>;
  deliveryTimeline?: string;
  warrantyDetails?: string;
  installationScope?: string;
}

const getCurrencySymbol = (currency: string): string => {
  const symbols: Record<string, string> = { INR: '₹', USD: '$', EUR: '€', GBP: '£', AED: 'AED' };
  return symbols[currency] || currency;
};

const formatAmount = (amount: number, currency: string): string => {
  const symbol = getCurrencySymbol(currency);
  const formatted = new Intl.NumberFormat('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(amount);
  return `${symbol}${formatted}`;
};

const escapeHtml = (str: string): string =>
  str.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

const formatSectionContent = (text: string): string => {
  const lines = text.split('\n');
  const formatted = lines.map(line => {
    const trimmed = line.trim();
    if (trimmed.startsWith('•') || trimmed.startsWith('-') || trimmed.startsWith('*')) {
      return `<li>${escapeHtml(trimmed.replace(/^[•\-*]\s*/, ''))}</li>`;
    }
    return escapeHtml(trimmed);
  });

  let result = '';
  let inList = false;
  for (const line of formatted) {
    if (line.startsWith('<li>')) {
      if (!inList) { result += '<ul>'; inList = true; }
      result += line;
    } else {
      if (inList) { result += '</ul>'; inList = false; }
      if (line) result += `<p>${line}</p>`;
    }
  }
  if (inList) result += '</ul>';
  return result;
};

/* ── SVG Icons ── */
const ICONS: Record<string, string> = {
  user: `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>`,
  pricing: `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><line x1="12" y1="1" x2="12" y2="23"/><path d="M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6"/></svg>`,
  deliverables: `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z"/><polyline points="3.27 6.96 12 12.01 20.73 6.96"/><line x1="12" y1="22.08" x2="12" y2="12"/></svg>`,
  timeline: `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>`,
  terms: `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="16" y1="13" x2="8" y2="13"/><line x1="16" y1="17" x2="8" y2="17"/><polyline points="10 9 9 9 8 9"/></svg>`,
  warranty: `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/></svg>`,
  installation: `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94l-3.76 3.76z"/></svg>`,
  signature: `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M17 3a2.828 2.828 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5L17 3z"/></svg>`,
  section: `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="18" height="18" rx="2" ry="2"/><line x1="3" y1="9" x2="21" y2="9"/><line x1="9" y1="21" x2="9" y2="9"/></svg>`,
  scope: `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="9 11 12 14 22 4"/><path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11"/></svg>`,
};

const getSectionIcon = (title: string): string => {
  const lower = title.toLowerCase();
  if (lower.includes('client') || lower.includes('contact')) return ICONS.user;
  if (lower.includes('pric') || lower.includes('budget') || lower.includes('cost') || lower.includes('invest')) return ICONS.pricing;
  if (lower.includes('deliver') || lower.includes('scope') || lower.includes('service')) return ICONS.scope;
  if (lower.includes('timeline') || lower.includes('schedule') || lower.includes('milestone')) return ICONS.timeline;
  if (lower.includes('term') || lower.includes('condition') || lower.includes('agreement')) return ICONS.terms;
  if (lower.includes('warrant') || lower.includes('guarantee') || lower.includes('support')) return ICONS.warranty;
  if (lower.includes('install') || lower.includes('implement') || lower.includes('setup')) return ICONS.installation;
  if (lower.includes('sign')) return ICONS.signature;
  return ICONS.section;
};

/* ─── A4 constants (mm) ─── */
const A4_W = 210;
const A4_H = 297;
const MARGIN_TOP = 22;    // ~60px at 96dpi
const MARGIN_BOTTOM = 22; // ~60px – enough room for footer text
const MARGIN_LR = 15;     // ~40px
const CONTENT_W = A4_W - MARGIN_LR * 2;
const HEADER_H = 14; // mm reserved for header
const FOOTER_H = 18; // mm reserved for footer to avoid clipping on content pages
const CONTENT_TOP = MARGIN_TOP + HEADER_H;
const CONTENT_BOTTOM = A4_H - MARGIN_BOTTOM - FOOTER_H;
const USABLE_H = CONTENT_BOTTOM - CONTENT_TOP;
const SECTION_GAP = 5; // ~25px spacing between sections
const PAGE_BREAK_THRESHOLD = 0.6; // If section > 60% of page, start on new page

/* ─── Build the cover page HTML ─── */
const buildCoverHtml = (config: ProposalPdfConfig): string => {
  const color = config.primaryColor || '#0A66C2';
  const dateStr = format(new Date(config.createdAt), 'dd MMM yyyy');
  const amountStr = formatAmount(config.amount, config.currency);
  return `<!DOCTYPE html><html><head><meta charset="UTF-8"><style>
@import url('https://fonts.googleapis.com/css2?family=Inter:wght@300;400;500;600;700;800;900&display=swap');
:root{--brand:${color};--brand-light:${color}12;--brand-medium:${color}1A;--brand-strong:${color}25;--text-primary:#1a1a2e;--text-secondary:#4a4a68;--text-muted:#8e8ea0;--border:#e2e8f0;--border-light:#f1f5f9;}
*{margin:0;padding:0;box-sizing:border-box;}
body{font-family:'Inter',-apple-system,'Segoe UI',Arial,sans-serif;width:794px;height:1123px;overflow:hidden;background:#fff;}
.cover{width:794px;height:1123px;display:flex;flex-direction:column;position:relative;overflow:hidden;background:#fff;}
.cover-accent-bar{height:5px;background:linear-gradient(90deg,var(--brand),var(--brand) 70%,${color}40);}
.cover-header{padding:36px 56px 28px;display:flex;justify-content:space-between;align-items:flex-start;border-bottom:2px solid var(--brand);}
.cover-logo img{max-height:50px;max-width:180px;object-fit:contain;}
.cover-logo-text{font-size:22px;font-weight:900;color:var(--brand);letter-spacing:-0.5px;}
.cover-company-block{text-align:right;font-size:8.5pt;color:var(--text-secondary);line-height:1.8;}
.cover-body{flex:1;display:flex;flex-direction:column;justify-content:center;padding:0 56px;}
.cover-badge{display:inline-flex;align-items:center;gap:6px;font-size:8pt;text-transform:uppercase;letter-spacing:3px;color:var(--brand);font-weight:700;margin-bottom:20px;padding:7px 16px;background:var(--brand-medium);border-radius:6px;width:fit-content;border:1px solid var(--brand-strong);}
.cover-title{font-size:36pt;font-weight:900;color:var(--text-primary);line-height:1.1;margin-bottom:22px;max-width:540px;letter-spacing:-1.5px;}
.cover-subtitle{font-size:13pt;color:var(--text-secondary);margin-bottom:32px;font-weight:400;}
.cover-divider{width:60px;height:4px;background:var(--brand);border-radius:2px;margin-bottom:32px;}
.cover-meta-grid{display:flex;gap:0;}
.cover-meta-item{padding:16px 28px;border-left:1px solid var(--border);}
.cover-meta-item:first-child{padding-left:0;border-left:none;}
.cover-meta-label{font-size:7pt;text-transform:uppercase;letter-spacing:2px;color:var(--text-muted);font-weight:600;margin-bottom:4px;}
.cover-meta-value{font-size:13pt;font-weight:700;color:var(--text-primary);}
.cover-meta-value.amount{color:var(--brand);font-size:15pt;}
.cover-footer{padding:24px 56px;display:flex;justify-content:space-between;align-items:center;border-top:1px solid var(--border-light);font-size:8pt;color:var(--text-muted);}
.cover-footer strong{color:var(--brand);}
.cover-bg-dot{position:absolute;right:40px;top:30%;width:200px;height:200px;border:2px solid var(--brand);border-radius:50%;opacity:0.04;}
.cover-bg-dot-2{position:absolute;right:80px;top:38%;width:120px;height:120px;border:2px solid var(--brand);border-radius:50%;opacity:0.06;}
</style></head><body>
<div class="cover">
  <div class="cover-accent-bar"></div>
  <div class="cover-header">
    <div class="cover-logo">
      ${config.companyLogo
        ? `<img src="${config.companyLogo}" alt="${escapeHtml(config.companyName)}" />`
        : `<div class="cover-logo-text">${escapeHtml(config.companyName)}</div>`}
    </div>
    <div class="cover-company-block">
      ${config.companyAddress ? `${escapeHtml(config.companyAddress)}<br/>` : ''}
      ${config.companyPhone ? `${escapeHtml(config.companyPhone)}<br/>` : ''}
      ${config.companyEmail ? `${escapeHtml(config.companyEmail)}<br/>` : ''}
      ${config.companyGst ? `GST: ${escapeHtml(config.companyGst)}` : ''}
    </div>
  </div>
  <div class="cover-body">
    <div class="cover-badge">
      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/></svg>
      Business Proposal
    </div>
    <div class="cover-title">${escapeHtml(config.proposalTitle)}</div>
    ${config.clientCompany || config.clientName ? `<div class="cover-subtitle">Prepared for ${escapeHtml(config.clientCompany || config.clientName || '')}</div>` : ''}
    <div class="cover-divider"></div>
    <div class="cover-meta-grid">
      <div class="cover-meta-item"><div class="cover-meta-label">Prepared For</div><div class="cover-meta-value">${escapeHtml(config.clientCompany || config.clientName || 'Client')}</div></div>
      <div class="cover-meta-item"><div class="cover-meta-label">Date</div><div class="cover-meta-value">${dateStr}</div></div>
      <div class="cover-meta-item"><div class="cover-meta-label">Reference</div><div class="cover-meta-value">#${config.proposalNumber}</div></div>
      ${config.amount > 0 ? `<div class="cover-meta-item"><div class="cover-meta-label">Investment</div><div class="cover-meta-value amount">${amountStr}</div></div>` : ''}
    </div>
  </div>
  <div class="cover-footer">
    <div><strong>${escapeHtml(config.companyName)}</strong>${config.companyWebsite ? ` · ${escapeHtml(config.companyWebsite)}` : ''}</div>
    <div style="font-size:7pt;letter-spacing:1.5px;text-transform:uppercase;">Confidential & Proprietary</div>
  </div>
  <div class="cover-bg-dot"></div>
  <div class="cover-bg-dot-2"></div>
</div>
</body></html>`;
};

/* ─── Content sections CSS (shared) ─── */
const contentStyles = (color: string) => `
@import url('https://fonts.googleapis.com/css2?family=Inter:wght@300;400;500;600;700;800;900&display=swap');
:root{--brand:${color};--brand-light:${color}12;--brand-medium:${color}1A;--brand-strong:${color}25;--text-primary:#1f2937;--text-secondary:#4b5563;--text-muted:#9ca3af;--border:#e5e7eb;--border-light:#f0f0f0;--bg-card:#f8fafc;--bg-white:#fff;--radius:8px;--shadow:0 1px 3px rgba(0,0,0,0.04),0 1px 6px rgba(0,0,0,0.03);}
*{margin:0;padding:0;box-sizing:border-box;}
body{font-family:'Inter',-apple-system,'Segoe UI',Arial,sans-serif;color:var(--text-primary);line-height:1.6;font-size:12px;background:#fff;width:680px;}

/* ═══ SECTION SPACING ═══ */
.section{margin-bottom:32px;padding-bottom:10px;border-bottom:1px solid var(--border-light);}
.section:last-child{border-bottom:none;}
.section-heading{display:flex;align-items:center;gap:10px;margin-bottom:14px;padding-bottom:10px;border-bottom:1px solid var(--border);}
.section-heading h3{font-size:18px;font-weight:600;color:var(--brand);border-left:4px solid var(--brand);padding-left:12px;margin:0;}
.section-icon-circle{display:flex;align-items:center;justify-content:center;width:34px;height:34px;border-radius:8px;background:var(--brand-medium);color:var(--brand);flex-shrink:0;}

/* ═══ CARD / VISUAL BLOCK ═══ */
.card{background:var(--bg-card);padding:15px 18px;border-radius:var(--radius);border:1px solid var(--border-light);box-shadow:var(--shadow);font-size:12px;color:var(--text-secondary);line-height:1.7;}
.card p{margin-bottom:10px;text-align:justify;}
.card ul{list-style:none;padding-left:0;margin:10px 0;}
.card li{padding:7px 0 7px 24px;position:relative;border-bottom:1px solid var(--border-light);font-size:12px;color:var(--text-primary);margin-bottom:6px;}
.card li:last-child{border-bottom:none;margin-bottom:0;}
.card li::before{content:'';position:absolute;left:6px;top:14px;width:8px;height:8px;border-radius:50%;background:var(--brand);opacity:0.25;}
.card ol{list-style:decimal;padding-left:24px;margin:10px 0;}
.card ol li{padding:4px 0;border-bottom:none;}
.card ol li::before{display:none;}
.card h1,.card h2,.card h3{color:var(--text-primary);margin:12px 0 8px;}
.card h1{font-size:18px;font-weight:700;}
.card h2{font-size:16px;font-weight:600;color:var(--brand);}
.card h3{font-size:14px;font-weight:600;}
.card blockquote{border-left:3px solid var(--brand);padding:10px 16px;margin:10px 0;background:var(--brand-light);color:var(--text-secondary);font-style:italic;font-size:11px;border-radius:0 6px 6px 0;}

/* ═══ TABLES (PREMIUM LOOK) ═══ */
.card table{width:100%;border-collapse:collapse;margin:12px 0;font-size:11.5px;}
.card table th{background:var(--brand);color:white;padding:10px 12px;text-align:left;font-weight:600;font-size:11px;}
.card table td{padding:10px 12px;border-bottom:1px solid var(--border);text-align:left;word-wrap:break-word;}
.card table tr:nth-child(even){background:#f9fafb;}

/* ═══ RICH CONTENT ═══ */
.rich-content u{text-decoration:underline;}
.rich-content s{text-decoration:line-through;}
.rich-content h1,.rich-content h2,.rich-content h3{margin-top:12px;margin-bottom:6px;color:var(--text-primary);}
.rich-content h1{font-size:18px;font-weight:700;}
.rich-content h2{font-size:16px;font-weight:600;color:var(--brand);}
.rich-content h3{font-size:14px;font-weight:600;}
.rich-content p{margin-bottom:10px;text-align:justify;}
.rich-content ul,.rich-content ol{padding-left:18px;margin:10px 0;}
.rich-content li{margin-bottom:6px;}
.rich-content table{width:100%;border-collapse:collapse;table-layout:fixed;margin:12px 0;font-size:11.5px;}
.rich-content table th{background:var(--brand);color:white;padding:10px 12px;text-align:left;word-wrap:break-word;font-weight:600;font-size:11px;}
.rich-content table td{padding:10px 12px;border-bottom:1px solid var(--border);text-align:left;word-wrap:break-word;}
.rich-content table tr:nth-child(even){background:#f9fafb;}
.rich-content blockquote{border-left:3px solid var(--brand);padding-left:14px;margin:10px 0;color:var(--text-secondary);font-style:italic;}
.rich-content img{max-width:100%;height:auto;}

/* ═══ CLIENT DETAILS ═══ */
.client-card{background:var(--brand-light);border:1px solid var(--brand-strong);border-left:4px solid var(--brand);border-radius:var(--radius);padding:20px 24px;margin-bottom:0;}
.client-card-header{display:flex;align-items:center;gap:10px;margin-bottom:14px;}
.client-card-icon{color:var(--brand);display:flex;align-items:center;}
.client-card-title{font-size:11px;text-transform:uppercase;letter-spacing:2px;color:var(--brand);font-weight:700;}
.client-grid{display:grid;grid-template-columns:1fr 1fr;gap:12px 36px;}
.client-field-label{font-size:9px;text-transform:uppercase;letter-spacing:1.5px;color:var(--text-muted);margin-bottom:2px;font-weight:600;}
.client-field-value{font-size:13px;font-weight:600;color:var(--text-primary);}

/* ═══ LINE ITEMS TABLE ═══ */
table.line-items{width:100%;border-collapse:separate;border-spacing:0;table-layout:fixed;margin:14px 0 6px;font-size:11.5px;border-radius:8px;overflow:hidden;border:1px solid var(--border);}
table.line-items th,table.line-items td{padding:10px 12px;word-wrap:break-word;overflow-wrap:break-word;vertical-align:top;}
table.line-items thead tr{background:var(--brand);color:white;}
table.line-items th{font-weight:600;text-align:left;font-size:10px;text-transform:uppercase;letter-spacing:0.5px;}
table.line-items th.col-sr{width:5%;}
table.line-items th.col-item{width:32%;}
table.line-items th.col-qty{width:8%;text-align:center;}
table.line-items th.col-rate{width:18%;text-align:right;}
table.line-items th.col-tax{width:12%;text-align:right;}
table.line-items th.col-total{width:25%;text-align:right;}
table.line-items td.col-qty{text-align:center;}
table.line-items td.col-rate,table.line-items td.col-tax,table.line-items td.col-total{text-align:right;}
table.line-items td.col-total{font-weight:700;color:var(--text-primary);}
table.line-items td.col-item{font-weight:600;color:var(--text-primary);}
table.line-items tr.item-row{border-bottom:none;}
table.line-items tr.desc-row{border-bottom:1px solid var(--border-light);}
table.line-items tr.desc-row td{padding-top:0;padding-bottom:10px;}
table.line-items td.item-desc{color:var(--text-secondary);font-size:10px;background:var(--bg-card);border-radius:4px;padding:5px 12px;white-space:pre-wrap;line-height:1.5;}
table.line-items tbody tr.item-row:nth-child(4n+1){background:white;}
table.line-items tbody tr.item-row:nth-child(4n+3){background:#f9fafb;}

/* ═══ PRICING SECTION ═══ */
.pricing-box{border:1px solid var(--border);border-radius:var(--radius);overflow:hidden;margin-top:12px;box-shadow:var(--shadow);}
.pricing-row{display:flex;justify-content:space-between;align-items:center;padding:12px 20px;border-bottom:1px solid var(--border-light);font-size:13px;}
.pricing-row:last-child{border-bottom:none;}
.pricing-row-label{color:var(--text-secondary);font-weight:500;}
.pricing-row-value{font-weight:600;color:var(--text-primary);font-variant-numeric:tabular-nums;}
.pricing-row-discount .pricing-row-label,.pricing-row-discount .pricing-row-value{color:#059669;}
.pricing-total{display:flex;justify-content:space-between;align-items:center;padding:18px 24px;background:var(--brand);color:#fff;}
.pricing-total-label{font-size:14px;font-weight:700;}
.pricing-total-amount{font-size:26px;font-weight:900;letter-spacing:-0.5px;}

/* ═══ DELIVERABLES GRID ═══ */
.deliverables-grid{display:flex;gap:10px;flex-wrap:wrap;margin-top:10px;}
.deliverable-item{flex:1 1 45%;background:var(--bg-card);padding:14px 16px;border-radius:8px;border:1px solid var(--border-light);font-size:12px;color:var(--text-primary);font-weight:500;display:flex;align-items:center;gap:10px;}
.deliverable-dot{width:8px;height:8px;border-radius:50%;background:var(--brand);flex-shrink:0;opacity:0.6;}

/* ═══ TERMS ═══ */
.terms-card{background:var(--bg-card);border:1px solid var(--border);border-radius:var(--radius);padding:20px 24px;margin-bottom:0;}
.terms-card-header{display:flex;align-items:center;gap:10px;margin-bottom:12px;padding-bottom:10px;border-bottom:1px solid var(--border-light);}
.terms-card-title{font-size:14px;font-weight:700;color:var(--brand);border-left:4px solid var(--brand);padding-left:12px;}
.terms-card-icon{color:var(--brand);display:flex;align-items:center;}

/* ═══ SIGNATURES ═══ */
.signature-block{margin-top:0;border-top:1px solid var(--border);padding-top:24px;}
.signature-title{display:flex;align-items:center;gap:10px;margin-bottom:24px;}
.signature-title h3{font-size:16px;font-weight:700;color:var(--brand);border-left:4px solid var(--brand);padding-left:12px;}
.signature-grid{display:flex;justify-content:space-between;gap:60px;}
.sig-col{flex:1;}
.sig-role-label{font-size:10px;text-transform:uppercase;letter-spacing:2px;color:var(--brand);font-weight:700;margin-bottom:18px;}
.sig-line{height:52px;border-bottom:2px solid var(--border);margin-bottom:10px;position:relative;}
.sig-line::after{content:'Sign here';position:absolute;bottom:10px;left:0;font-size:9px;color:var(--text-muted);opacity:0.4;font-style:italic;}
.sig-name{font-size:14px;font-weight:700;color:var(--text-primary);margin-bottom:3px;}
.sig-designation{font-size:11px;color:var(--text-secondary);margin-bottom:14px;}
.sig-date-row{display:flex;align-items:center;gap:10px;margin-top:12px;}
.sig-date-label{font-size:10px;color:var(--text-muted);text-transform:uppercase;letter-spacing:1px;font-weight:600;}
.sig-date-line{flex:1;border-bottom:1px solid var(--border);height:18px;max-width:150px;}

/* ═══ TOTAL HIGHLIGHT ═══ */
.total-highlight{margin-top:10px;font-weight:700;font-size:14px;color:#111827;}

/* ═══ CONFIDENTIAL ═══ */
.confidential-badge{text-align:center;font-size:9px;color:var(--text-muted);margin-top:18px;padding:10px 0;border-top:1px solid var(--border-light);letter-spacing:0.5px;}
`;

/* ─── Build a single content section as standalone HTML ─── */
const wrapSectionHtml = (innerHtml: string, color: string): string => {
  return `<!DOCTYPE html><html><head><meta charset="UTF-8"><style>${contentStyles(color)}</style></head><body>${innerHtml}</body></html>`;
};

/* ─── Build header/footer HTML ─── */
const buildHeaderHtml = (config: ProposalPdfConfig): string => {
  const color = config.primaryColor || '#0A66C2';
  const dateStr = format(new Date(config.createdAt), 'dd MMM yyyy');
  return `<!DOCTYPE html><html><head><meta charset="UTF-8"><style>
@import url('https://fonts.googleapis.com/css2?family=Inter:wght@400;600;700;800&display=swap');
*{margin:0;padding:0;box-sizing:border-box;}
body{font-family:'Inter',-apple-system,sans-serif;width:680px;background:#fff;}
.hdr{display:flex;justify-content:space-between;align-items:center;padding:0 0 10px;border-bottom:2px solid ${color};}
.hdr-left{display:flex;align-items:center;gap:12px;}
.hdr-logo img{max-height:28px;}
.hdr-text{font-size:13pt;font-weight:800;color:${color};letter-spacing:-0.3px;}
.hdr-sep{color:#ccc;font-size:11pt;font-weight:300;}
.hdr-title{font-size:9pt;color:#4a4a68;font-weight:500;}
.hdr-ref{font-size:7.5pt;color:#8e8ea0;letter-spacing:1px;text-transform:uppercase;font-weight:500;}
</style></head><body>
<div class="hdr">
  <div class="hdr-left">
    ${config.companyLogo ? `<div class="hdr-logo"><img src="${config.companyLogo}"/></div>` : `<div class="hdr-text">${escapeHtml(config.companyName)}</div>`}
    <span class="hdr-sep">|</span>
    <span class="hdr-title">${escapeHtml(config.proposalTitle)}</span>
  </div>
  <div class="hdr-ref">#${config.proposalNumber} · ${dateStr}</div>
</div>
</body></html>`;
};

const buildFooterHtml = (config: ProposalPdfConfig, pageNum: number, totalPages: number): string => {
  const color = config.primaryColor || '#0A66C2';
  return `<!DOCTYPE html><html><head><meta charset="UTF-8"><style>
@import url('https://fonts.googleapis.com/css2?family=Inter:wght@400;600;700&display=swap');
*{margin:0;padding:0;box-sizing:border-box;}
body{font-family:'Inter',-apple-system,sans-serif;width:680px;background:#fff;}
.ftr-wrap{width:680px;padding:0 0 10px;background:#fff;}
.ftr{display:flex;justify-content:space-between;align-items:flex-end;gap:16px;padding:10px 0 4px;border-top:1px solid #f1f5f9;font-size:7pt;line-height:1.35;color:#8e8ea0;min-height:30px;}
.ftr span{display:block;flex:1 1 0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;}
.ftr-brand{font-weight:700;color:${color};text-align:left;}
.ftr-conf{font-size:6.5pt;letter-spacing:1.5px;text-transform:uppercase;opacity:0.7;text-align:center;}
.ftr-page{text-align:right;}
</style></head><body>
<div class="ftr-wrap">
  <div class="ftr">
    <span class="ftr-brand">${escapeHtml(config.companyName)}</span>
    <span class="ftr-conf">Confidential</span>
    <span class="ftr-page">Page ${pageNum} of ${totalPages}</span>
  </div>
</div>
</body></html>`;
};

/* ─── Build content section HTML blocks ─── */
const buildContentSections = (config: ProposalPdfConfig): string[] => {
  const sections: string[] = [];
  const sectionEntries = Object.entries(config.sections).filter(([, v]) => v?.trim());
  const pricingKey = sectionEntries.find(([k]) => k.toLowerCase().includes('pricing') || k.toLowerCase().includes('budget'))?.[0];
  const termsKey = sectionEntries.find(([k]) => k.toLowerCase().includes('terms') || k.toLowerCase().includes('condition'))?.[0];
  const regularSections = sectionEntries.filter(([k]) => k !== pricingKey && k !== termsKey);
  const pricingContent = pricingKey ? config.sections[pricingKey] : '';
  const termsContent = termsKey ? config.sections[termsKey] : '';
  const year = new Date().getFullYear();

  // Client details
  if (config.clientName || config.clientCompany) {
    sections.push(`<div class="client-card">
      <div class="client-card-header"><div class="client-card-icon">${ICONS.user}</div><div class="client-card-title">Client Details</div></div>
      <div class="client-grid">
        ${config.clientName ? `<div><div class="client-field-label">Contact Person</div><div class="client-field-value">${escapeHtml(config.clientName)}</div></div>` : ''}
        ${config.clientCompany ? `<div><div class="client-field-label">Company</div><div class="client-field-value">${escapeHtml(config.clientCompany)}</div></div>` : ''}
        ${config.clientEmail ? `<div><div class="client-field-label">Email</div><div class="client-field-value">${escapeHtml(config.clientEmail)}</div></div>` : ''}
        ${config.clientPhone ? `<div><div class="client-field-label">Phone</div><div class="client-field-value">${escapeHtml(config.clientPhone)}</div></div>` : ''}
        ${config.clientAddress ? `<div style="grid-column:span 2;"><div class="client-field-label">Address</div><div class="client-field-value">${escapeHtml(config.clientAddress)}</div></div>` : ''}
      </div>
    </div>`);
  }

  // Line items table
  if (config.lineItems && config.lineItems.length > 0) {
    sections.push(`<div class="section">
      <div class="section-heading"><div class="section-icon-circle">${ICONS.pricing}</div><h3>Pricing Details</h3></div>
      <table class="line-items">
        <thead><tr>
          <th class="col-sr">#</th><th class="col-item">Item</th><th class="col-qty">Qty</th>
          <th class="col-rate">Rate</th><th class="col-tax">Tax</th><th class="col-total">Total</th>
        </tr></thead>
        <tbody>
          ${config.lineItems.map((item) => {
            const rate = item.rate ?? item.unit_price ?? 0;
            const taxPct = item.tax_percent ?? 0;
            const lineSubtotal = item.quantity * rate;
            const lineTax = lineSubtotal * (taxPct / 100);
            const lineTotal = item.total ?? item.total_price ?? (lineSubtotal + lineTax);
            const descText = (item.description || '').trim();
            return `<tr class="item-row">
              <td class="col-sr">${item.sr_no}</td><td class="col-item">${escapeHtml(item.item_name)}</td>
              <td class="col-qty">${item.quantity}</td><td class="col-rate">${formatAmount(rate, config.currency)}</td>
              <td class="col-tax">${taxPct}%</td><td class="col-total">${formatAmount(lineTotal, config.currency)}</td>
            </tr>${descText ? `<tr class="desc-row"><td></td><td colspan="5" class="item-desc">${escapeHtml(descText)}</td></tr>` : `<tr class="desc-row"><td colspan="6" style="padding:0;border-bottom:1px solid var(--border-light);"></td></tr>`}`;
          }).join('')}
        </tbody>
      </table>
    </div>`);
  }

  // Delivery timeline
  if (config.deliveryTimeline) {
    sections.push(`<div class="section">
      <div class="section-heading"><div class="section-icon-circle">${ICONS.timeline}</div><h3>Delivery Timeline</h3></div>
      <div class="card rich-content">${config.deliveryTimeline.includes('<') ? config.deliveryTimeline : formatSectionContent(config.deliveryTimeline)}</div>
    </div>`);
  }

  // Warranty
  if (config.warrantyDetails) {
    sections.push(`<div class="section">
      <div class="section-heading"><div class="section-icon-circle">${ICONS.warranty}</div><h3>Warranty Details</h3></div>
      <div class="card rich-content">${config.warrantyDetails.includes('<') ? config.warrantyDetails : formatSectionContent(config.warrantyDetails)}</div>
    </div>`);
  }

  // Installation
  if (config.installationScope) {
    sections.push(`<div class="section">
      <div class="section-heading"><div class="section-icon-circle">${ICONS.installation}</div><h3>Installation Scope</h3></div>
      <div class="card rich-content">${config.installationScope.includes('<') ? config.installationScope : formatSectionContent(config.installationScope)}</div>
    </div>`);
  }

  // Regular custom sections
  for (const [title, content] of regularSections) {
    sections.push(`<div class="section">
      <div class="section-heading"><div class="section-icon-circle">${getSectionIcon(title)}</div><h3>${escapeHtml(title)}</h3></div>
      <div class="card rich-content">${content.includes('<') ? content : formatSectionContent(content)}</div>
    </div>`);
  }

  // Pricing summary
  const hasTax = (config.taxRate || 0) > 0;
  const isInclusive = config.taxMode === 'inclusive';
  const subtotalVal = config.subtotal ?? config.amount;
  const discountVal = config.discountAmount ?? 0;
  const taxAmountVal = config.taxAmount ?? 0;
  const totalVal = config.amount;
  const hasLineItems = config.lineItems && config.lineItems.length > 0;
  const hasAmount = totalVal > 0;
  const hasPricingContent = !!pricingContent?.trim();

  if (hasLineItems || hasAmount || hasPricingContent) {
    const subtotalStr = formatAmount(subtotalVal, config.currency);
    const discountStr = discountVal > 0 ? formatAmount(discountVal, config.currency) : '';
    const taxStr = formatAmount(taxAmountVal, config.currency);
    const totalStr = formatAmount(totalVal, config.currency);
    const amountStr = formatAmount(config.amount, config.currency);
    const taxLabel = isInclusive ? `Tax Included (${config.taxRate || 0}%)` : `GST (${config.taxRate || 0}%)`;

    sections.push(`<div class="section">
      <div class="section-heading"><div class="section-icon-circle">${ICONS.pricing}</div><h3>${pricingKey ? escapeHtml(pricingKey) : 'Pricing Summary'}</h3></div>
      ${hasPricingContent ? `<div class="card rich-content" style="margin-bottom:14px;">${pricingContent!.includes('<') ? pricingContent : formatSectionContent(pricingContent!)}</div>` : ''}
      <div class="pricing-box">
        ${hasTax || discountVal > 0 ? `
        <div class="pricing-row"><span class="pricing-row-label">Subtotal</span><span class="pricing-row-value">${subtotalStr}</span></div>
        ${discountVal > 0 ? `<div class="pricing-row pricing-row-discount"><span class="pricing-row-label">Discount</span><span class="pricing-row-value">-${discountStr}</span></div>` : ''}
        <div class="pricing-row"><span class="pricing-row-label">${taxLabel}</span><span class="pricing-row-value">${taxStr}</span></div>
        <div class="pricing-total"><span class="pricing-total-label">${isInclusive ? 'Total (Incl. Tax)' : 'Grand Total'}</span><span class="pricing-total-amount">${totalStr}</span></div>` : `
        <div class="pricing-total">
          <div><div class="pricing-total-label">Total Investment</div><div style="font-size:8pt;opacity:0.6;text-transform:uppercase;letter-spacing:1.5px;margin-top:3px;">${config.currency}</div></div>
          <div class="pricing-total-amount">${amountStr}</div>
        </div>`}
      </div>
    </div>`);
  }

  // Terms
  if (termsContent) {
    sections.push(`<div class="terms-card">
      <div class="terms-card-header"><div class="terms-card-icon">${ICONS.terms}</div><div class="terms-card-title">${escapeHtml(termsKey || 'Terms & Conditions')}</div></div>
      <div class="card rich-content" style="background:transparent;border:none;box-shadow:none;padding:0;font-size:8.5pt;line-height:1.6;">${termsContent.includes('<') ? termsContent : formatSectionContent(termsContent)}</div>
    </div>`);
  }

  // Signatures
  sections.push(`<div class="signature-block">
    <div class="signature-title"><div class="section-icon-circle">${ICONS.signature}</div><h3>Acceptance & Authorization</h3></div>
    <div class="signature-grid">
      <div class="sig-col">
        <div class="sig-role-label">Authorized Signatory</div>
        <div class="sig-line"></div>
        <div class="sig-name">${escapeHtml(config.companyName)}</div>
        <div class="sig-designation">Authorized Representative</div>
        <div class="sig-date-row"><span class="sig-date-label">Date:</span><div class="sig-date-line"></div></div>
      </div>
      <div class="sig-col">
        <div class="sig-role-label">Client Acceptance</div>
        <div class="sig-line"></div>
        <div class="sig-name">${escapeHtml(config.clientName || config.clientCompany || 'Client')}</div>
        <div class="sig-designation">Authorized Representative</div>
        <div class="sig-date-row"><span class="sig-date-label">Date:</span><div class="sig-date-line"></div></div>
      </div>
    </div>
  </div>`);

  // Confidential
  sections.push(`<div class="confidential-badge">
    Confidential – Prepared exclusively for ${escapeHtml(config.clientCompany || config.clientName || 'the recipient')} · © ${year} ${escapeHtml(config.companyName)}. All rights reserved.
  </div>`);

  return sections;
};

/* ── Keep legacy export for preview/fallback ── */
export const generateProposalPdfHtml = (config: ProposalPdfConfig): string => {
  const color = config.primaryColor || '#0A66C2';
  const sectionHtmls = buildContentSections(config);
  const dateStr = format(new Date(config.createdAt), 'dd MMM yyyy');
  const year = new Date().getFullYear();

  // Build a single combined HTML for fallback/preview
  const coverHtml = buildCoverHtml(config);
  // Extract cover body content
  const coverBodyMatch = coverHtml.match(/<body>([\s\S]*)<\/body>/);
  const coverBody = coverBodyMatch ? coverBodyMatch[1] : '';

  return `<!DOCTYPE html><html lang="en"><head><meta charset="UTF-8">
<title>${escapeHtml(config.proposalTitle)} – #${config.proposalNumber}</title>
<style>${contentStyles(color)}
.cover{width:794px;height:1123px;display:flex;flex-direction:column;position:relative;overflow:hidden;background:#fff;}
.cover-accent-bar{height:5px;background:linear-gradient(90deg,${color},${color} 70%,${color}40);}
.cover-header{padding:36px 56px 28px;display:flex;justify-content:space-between;align-items:flex-start;border-bottom:2px solid ${color};}
.cover-logo img{max-height:50px;max-width:180px;object-fit:contain;}
.cover-logo-text{font-size:22px;font-weight:900;color:${color};letter-spacing:-0.5px;}
.cover-company-block{text-align:right;font-size:8.5pt;color:#4a4a68;line-height:1.8;}
.cover-body{flex:1;display:flex;flex-direction:column;justify-content:center;padding:0 56px;}
.cover-badge{display:inline-flex;align-items:center;gap:6px;font-size:8pt;text-transform:uppercase;letter-spacing:3px;color:${color};font-weight:700;margin-bottom:20px;padding:7px 16px;background:${color}1A;border-radius:6px;width:fit-content;border:1px solid ${color}25;}
.cover-title{font-size:36pt;font-weight:900;color:#1a1a2e;line-height:1.1;margin-bottom:22px;max-width:540px;letter-spacing:-1.5px;}
.cover-subtitle{font-size:13pt;color:#4a4a68;margin-bottom:32px;font-weight:400;}
.cover-divider{width:60px;height:4px;background:${color};border-radius:2px;margin-bottom:32px;}
.cover-meta-grid{display:flex;gap:0;}
.cover-meta-item{padding:16px 28px;border-left:1px solid #e2e8f0;}
.cover-meta-item:first-child{padding-left:0;border-left:none;}
.cover-meta-label{font-size:7pt;text-transform:uppercase;letter-spacing:2px;color:#8e8ea0;font-weight:600;margin-bottom:4px;}
.cover-meta-value{font-size:13pt;font-weight:700;color:#1a1a2e;}
.cover-meta-value.amount{color:${color};font-size:15pt;}
.cover-footer{padding:24px 56px;display:flex;justify-content:space-between;align-items:center;border-top:1px solid #f1f5f9;font-size:8pt;color:#8e8ea0;}
.cover-footer strong{color:${color};}
.cover-bg-dot{position:absolute;right:40px;top:30%;width:200px;height:200px;border:2px solid ${color};border-radius:50%;opacity:0.04;}
.cover-bg-dot-2{position:absolute;right:80px;top:38%;width:120px;height:120px;border:2px solid ${color};border-radius:50%;opacity:0.06;}
.content-wrapper{padding:24px 48px;width:794px;}
.page-header{display:flex;justify-content:space-between;align-items:center;padding:24px 0 14px;border-bottom:2px solid ${color};margin-bottom:24px;}
.page-header-logo img{max-height:30px;}
.page-header-text{font-size:14pt;font-weight:800;color:${color};letter-spacing:-0.3px;}
.page-header-ref{font-size:8pt;color:#8e8ea0;letter-spacing:1px;text-transform:uppercase;font-weight:500;}
.pdf-footer{padding:14px 0;margin-top:24px;display:flex;justify-content:space-between;align-items:center;font-size:7.5pt;color:#8e8ea0;border-top:1px solid #f1f5f9;}
.pdf-footer-brand{font-weight:700;color:${color};}
@media print{
  body{-webkit-print-color-adjust:exact;print-color-adjust:exact;}
  .section,.pricing-box,.terms-card,.signature-block,.client-card{page-break-inside:avoid;break-inside:avoid;}
  .section-heading,h1,h2,h3,h4{page-break-after:avoid;break-after:avoid;}
  table.line-items thead{display:table-header-group;}
  p{orphans:3;widows:3;}
}
</style></head><body>
${coverBody}
<div class="content-wrapper">
  <div class="page-header">
    <div>${config.companyLogo ? `<div class="page-header-logo"><img src="${config.companyLogo}"/></div>` : `<div class="page-header-text">${escapeHtml(config.companyName)}</div>`}</div>
    <div class="page-header-ref">#${config.proposalNumber} · ${dateStr}</div>
  </div>
  ${sectionHtmls.map(s => `<div style="margin-bottom:22px;">${s}</div>`).join('')}
  <div class="pdf-footer">
    <span class="pdf-footer-brand">${escapeHtml(config.companyName)}</span>
    <span>${config.companyWebsite ? escapeHtml(config.companyWebsite) : ''}</span>
    <span>#${config.proposalNumber}</span>
  </div>
</div>
</body></html>`;
};

/* ── Hex to RGB helper ── */
function hexToRgb(hex: string): { r: number; g: number; b: number } | null {
  const result = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex);
  return result ? {
    r: parseInt(result[1], 16),
    g: parseInt(result[2], 16),
    b: parseInt(result[3], 16),
  } : null;
}

/* ─── Render HTML string in a hidden iframe and return it ─── */
const renderInFrame = (html: string, width = 680): Promise<HTMLIFrameElement> => {
  return new Promise((resolve) => {
    const iframe = document.createElement('iframe');
    iframe.style.position = 'fixed';
    iframe.style.left = '-9999px';
    iframe.style.top = '0';
    iframe.style.width = `${width}px`;
    iframe.style.height = '10000px';
    iframe.style.border = 'none';
    document.body.appendChild(iframe);

    const doc = iframe.contentDocument!;
    doc.open();
    doc.write(html);
    doc.close();

    iframe.onload = () => setTimeout(() => resolve(iframe), 300);
    setTimeout(() => resolve(iframe), 2000);
  });
};

/* ─── Capture an element as a canvas ─── */
const captureElement = async (el: HTMLElement, width: number, scale = 2): Promise<HTMLCanvasElement> => {
  return html2canvas(el, {
    scale,
    useCORS: true,
    backgroundColor: '#ffffff',
    width,
    windowWidth: width,
  });
};

/* ─── Multi-page PDF engine with repeating header/footer ─── */
const generatePdfFromSections = async (config: ProposalPdfConfig, download: boolean): Promise<void> => {
  const color = config.primaryColor || '#0A66C2';
  const scale = 2;
  const sectionWidth = 680; // px width for content sections
  const coverWidth = 794;

  const pdf = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });

  // ── 1. Render cover page ──
  const coverHtml = buildCoverHtml(config);
  const coverFrame = await renderInFrame(coverHtml, coverWidth);
  const coverEl = coverFrame.contentDocument!.body.firstElementChild as HTMLElement;
  if (coverEl) {
    const coverCanvas = await html2canvas(coverEl, { scale, useCORS: true, backgroundColor: '#ffffff', width: coverWidth, height: 1123 });
    pdf.addImage(coverCanvas.toDataURL('image/jpeg', 0.92), 'JPEG', 0, 0, A4_W, A4_H);
  }
  document.body.removeChild(coverFrame);

  // ── 2. Pre-render header ──
  const headerHtml = buildHeaderHtml(config);
  const headerFrame = await renderInFrame(headerHtml, sectionWidth);
  const headerEl = headerFrame.contentDocument!.body.firstElementChild as HTMLElement;
  const headerCanvas = headerEl ? await captureElement(headerEl, sectionWidth, scale) : null;
  document.body.removeChild(headerFrame);

  // ── 3. Render each content section and measure heights ──
  const sectionHtmls = buildContentSections(config);
  const sectionCanvases: HTMLCanvasElement[] = [];

  for (const sHtml of sectionHtmls) {
    const wrappedHtml = wrapSectionHtml(sHtml, color);
    const frame = await renderInFrame(wrappedHtml, sectionWidth);
    const bodyEl = frame.contentDocument!.body;
    // Capture the first child element (the section itself)
    const targetEl = (bodyEl.firstElementChild as HTMLElement) || bodyEl;
    const canvas = await captureElement(targetEl, sectionWidth, scale);
    sectionCanvases.push(canvas);
    document.body.removeChild(frame);
  }

  // ── 4. Paginate: place sections on pages with header/footer ──
  const pxToMm = (px: number) => (px / scale) * (CONTENT_W / sectionWidth);

  interface PageItem { canvas: HTMLCanvasElement; yMM: number; hMM: number; cropTop?: number; cropBottom?: number }
  const pages: PageItem[][] = [];
  let currentPage: PageItem[] = [];
  let cursorY = CONTENT_TOP;

  for (let i = 0; i < sectionCanvases.length; i++) {
    const canvas = sectionCanvases[i];
    const hMM = pxToMm(canvas.height);
    const remaining = CONTENT_BOTTOM - cursorY;

    // 60% rule: if section uses >60% of page and we've already used some space, push to new page
    if (currentPage.length > 0 && hMM > USABLE_H * PAGE_BREAK_THRESHOLD && cursorY > CONTENT_TOP + SECTION_GAP * 2) {
      pages.push(currentPage);
      currentPage = [];
      cursorY = CONTENT_TOP;
    }

    const remainingAfterRule = CONTENT_BOTTOM - cursorY;

    // Section fits on current page
    if (hMM <= remainingAfterRule) {
      currentPage.push({ canvas, yMM: cursorY, hMM });
      cursorY += hMM + SECTION_GAP;
    }
    // Section is taller than usable area → split across multiple pages
    else if (hMM > USABLE_H) {
      // If current page has content, flush it first
      if (currentPage.length > 0) {
        pages.push(currentPage);
        currentPage = [];
        cursorY = CONTENT_TOP;
      }

      let remainingH = hMM;
      let cropTopMM = 0;

      while (remainingH > 0) {
        const sliceH = Math.min(remainingH, USABLE_H);
        currentPage.push({
          canvas,
          yMM: CONTENT_TOP,
          hMM: sliceH,
          cropTop: cropTopMM,
          cropBottom: cropTopMM + sliceH,
        });
        cropTopMM += sliceH;
        remainingH -= sliceH;

        if (remainingH > 0) {
          pages.push(currentPage);
          currentPage = [];
        }
      }
      cursorY = CONTENT_TOP + (currentPage.length > 0 ? currentPage[currentPage.length - 1].hMM + SECTION_GAP : 0);
    }
    // Section doesn't fit but is smaller than full page → new page
    else {
      if (currentPage.length > 0) {
        pages.push(currentPage);
      }
      currentPage = [{ canvas, yMM: CONTENT_TOP, hMM }];
      cursorY = CONTENT_TOP + hMM + SECTION_GAP;
    }
  }
  if (currentPage.length > 0) pages.push(currentPage);

  const totalPages = pages.length + 1; // +1 for cover

  // ── 5. Pre-render all footers (for accurate page numbers) ──
  const footerCanvases: HTMLCanvasElement[] = [];
  for (let p = 0; p < pages.length; p++) {
    const footerHtml = buildFooterHtml(config, p + 2, totalPages);
    const footerFrame = await renderInFrame(footerHtml, sectionWidth);
    const footerEl = footerFrame.contentDocument!.body.firstElementChild as HTMLElement;
    const fCanvas = footerEl ? await captureElement(footerEl, sectionWidth, scale) : null;
    footerCanvases.push(fCanvas!);
    document.body.removeChild(footerFrame);
  }

  // ── 6. Render each content page ──
  for (let p = 0; p < pages.length; p++) {
    pdf.addPage();

    // Draw header
    if (headerCanvas) {
      const hdrHMM = pxToMm(headerCanvas.height);
      pdf.addImage(headerCanvas.toDataURL('image/png'), 'PNG', MARGIN_LR, MARGIN_TOP, CONTENT_W, hdrHMM);
    }

    // Draw sections (with optional cropping for oversized sections)
    for (const item of pages[p]) {
      if (item.cropTop !== undefined && item.cropBottom !== undefined) {
        // Crop: extract a vertical slice of the canvas
        const srcCanvas = item.canvas;
        const srcH = srcCanvas.height;
        const totalHMM = pxToMm(srcH);
        const cropTopRatio = item.cropTop / totalHMM;
        const cropBottomRatio = item.cropBottom / totalHMM;
        const srcYPx = Math.round(cropTopRatio * srcH);
        const srcHPx = Math.round((cropBottomRatio - cropTopRatio) * srcH);

        const sliceCanvas = document.createElement('canvas');
        sliceCanvas.width = srcCanvas.width;
        sliceCanvas.height = srcHPx;
        const ctx = sliceCanvas.getContext('2d')!;
        ctx.drawImage(srcCanvas, 0, srcYPx, srcCanvas.width, srcHPx, 0, 0, srcCanvas.width, srcHPx);

        const imgData = sliceCanvas.toDataURL('image/jpeg', 0.92);
        pdf.addImage(imgData, 'JPEG', MARGIN_LR, item.yMM, CONTENT_W, item.hMM);
      } else {
        const imgData = item.canvas.toDataURL('image/jpeg', 0.92);
        pdf.addImage(imgData, 'JPEG', MARGIN_LR, item.yMM, CONTENT_W, item.hMM);
      }
    }

    // Draw footer – use actual measured height to avoid stretching/distortion
    const ftrCanvas = footerCanvases[p];
    if (ftrCanvas) {
      const ftrHMM = pxToMm(ftrCanvas.height);
      const footerY = A4_H - MARGIN_BOTTOM - ftrHMM;
      pdf.addImage(ftrCanvas.toDataURL('image/png'), 'PNG', MARGIN_LR, footerY, CONTENT_W, ftrHMM);
    }
  }

  // ── 7. Output ──
  if (download) {
    pdf.save(`Proposal_${config.proposalNumber}_${config.proposalTitle.replace(/[^a-zA-Z0-9]/g, '_').substring(0, 30)}.pdf`);
  } else {
    const blob = pdf.output('blob');
    const url = URL.createObjectURL(blob);
    window.open(url, '_blank');
  }
};

export const openProposalPdf = async (config: ProposalPdfConfig): Promise<void> => {
  try {
    await generatePdfFromSections(config, false);
  } catch (err) {
    console.error('PDF generation failed:', err);
    const html = generateProposalPdfHtml(config);
    const w = window.open('', '_blank');
    if (!w) { alert('Please allow popups to generate the PDF'); return; }
    w.document.write(html);
    w.document.close();
  }
};

export const printProposalPdf = async (config: ProposalPdfConfig): Promise<void> => {
  try {
    await generatePdfFromSections(config, true);
  } catch (err) {
    console.error('PDF generation failed:', err);
    const html = generateProposalPdfHtml(config);
    const w = window.open('', '_blank');
    if (!w) { alert('Please allow popups to generate the PDF'); return; }
    w.document.write(html);
    w.document.close();
    w.onload = () => w.print();
  }
};
