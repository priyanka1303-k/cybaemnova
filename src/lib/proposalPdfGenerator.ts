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

/* ─── A4 constants ─── */
const A4_W = 210;
const A4_H = 297;
const MARGIN = 18;
const CONTENT_W = A4_W - MARGIN * 2;
const CONTENT_H = A4_H - MARGIN * 2;
const SECTION_GAP = 3;

export const generateProposalPdfHtml = (config: ProposalPdfConfig): string => {
  const color = config.primaryColor || '#1e3a5f';
  const colorLight = color + '0a';
  const colorMedium = color + '18';
  const dateStr = format(new Date(config.createdAt), 'dd MMM yyyy');
  const amountStr = formatAmount(config.amount, config.currency);
  const year = new Date().getFullYear();

  const sectionEntries = Object.entries(config.sections).filter(([, v]) => v?.trim());
  const pricingKey = sectionEntries.find(([k]) => k.toLowerCase().includes('pricing') || k.toLowerCase().includes('budget'))?.[0];
  const termsKey = sectionEntries.find(([k]) => k.toLowerCase().includes('terms') || k.toLowerCase().includes('condition'))?.[0];
  const regularSections = sectionEntries.filter(([k]) => k !== pricingKey && k !== termsKey);
  const pricingContent = pricingKey ? config.sections[pricingKey] : '';
  const termsContent = termsKey ? config.sections[termsKey] : '';

  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<title>${escapeHtml(config.proposalTitle)} – #${config.proposalNumber}</title>
<style>
  @import url('https://fonts.googleapis.com/css2?family=Inter:wght@300;400;500;600;700;800;900&display=swap');

  :root {
    --brand: ${color};
    --brand-light: ${colorLight};
    --brand-medium: ${colorMedium};
    --text: #111827;
    --text-secondary: #6b7280;
    --text-muted: #9ca3af;
    --border: #e5e7eb;
    --border-light: #f3f4f6;
    --bg-subtle: #f8fafc;
  }

  * { margin: 0; padding: 0; box-sizing: border-box; }

  body {
    font-family: 'Inter', -apple-system, 'Segoe UI', sans-serif;
    color: var(--text);
    line-height: 1.45;
    font-size: 9.5pt;
    background: #fff;
    width: 794px;
  }

  /* ─── COVER ─── */
  .cover {
    width: 794px;
    height: 1123px;
    display: flex;
    flex-direction: column;
    position: relative;
    overflow: hidden;
    background: #fff;
  }

  .cover-stripe { height: 5px; background: linear-gradient(90deg, var(--brand), var(--brand), transparent); }

  .cover-header {
    padding: 28px 48px 20px;
    display: flex;
    justify-content: space-between;
    align-items: flex-start;
  }

  .cover-logo img { max-height: 44px; max-width: 160px; object-fit: contain; }
  .cover-logo-text { font-size: 18px; font-weight: 800; color: var(--brand); letter-spacing: -0.5px; }

  .cover-company-info { text-align: right; font-size: 8pt; color: var(--text-secondary); line-height: 1.6; }

  .cover-body { flex: 1; display: flex; flex-direction: column; justify-content: center; padding: 0 48px; }

  .cover-tag {
    display: inline-block; font-size: 7.5pt; text-transform: uppercase; letter-spacing: 3px;
    color: var(--brand); font-weight: 700; margin-bottom: 12px; padding: 4px 12px;
    background: var(--brand-light); border-radius: 3px; width: fit-content;
  }

  .cover-title { font-size: 30pt; font-weight: 900; color: var(--text); line-height: 1.1; margin-bottom: 18px; max-width: 480px; letter-spacing: -1.2px; }
  .cover-bar { width: 48px; height: 3px; background: var(--brand); border-radius: 2px; margin-bottom: 24px; }
  .cover-meta { display: flex; gap: 36px; }
  .cover-meta-label { font-size: 7pt; text-transform: uppercase; letter-spacing: 1.5px; color: var(--text-muted); font-weight: 600; margin-bottom: 2px; }
  .cover-meta-value { font-size: 11pt; font-weight: 700; color: var(--text); }

  .cover-footer {
    padding: 20px 48px; display: flex; justify-content: space-between; align-items: center;
    border-top: 1px solid var(--border-light); font-size: 8pt; color: var(--text-muted);
  }

  .cover-accent { position: absolute; right: -60px; top: 30%; width: 200px; height: 200px; border-radius: 50%; background: var(--brand); opacity: 0.03; }
  .cover-accent-2 { position: absolute; right: -20px; top: 40%; width: 120px; height: 120px; border-radius: 50%; background: var(--brand); opacity: 0.05; }
  .cover-side-bar { position: absolute; left: 0; top: 30%; bottom: 30%; width: 4px; background: linear-gradient(180deg, transparent, var(--brand), transparent); opacity: 0.15; }

  /* ─── CONTENT ─── */
  .content-wrapper { padding: 0 48px; width: 794px; }

  .page-header-section {
    display: flex; justify-content: space-between; align-items: center;
    padding: 20px 0 10px; border-bottom: 1.5px solid var(--brand); margin-bottom: 16px;
  }
  .page-header-logo img { max-height: 26px; }
  .page-header-text { font-size: 12pt; font-weight: 800; color: var(--brand); letter-spacing: -0.3px; }
  .page-header-ref { font-size: 7pt; color: var(--text-muted); letter-spacing: 1px; text-transform: uppercase; }

  /* ─── CLIENT ─── */
  .client-section {
    background: var(--bg-subtle); border: 1px solid var(--border-light); border-left: 3px solid var(--brand);
    border-radius: 4px; padding: 16px 20px; margin-bottom: 16px;
  }
  .client-section-title { font-size: 7pt; text-transform: uppercase; letter-spacing: 2px; color: var(--brand); font-weight: 700; margin-bottom: 10px; }
  .client-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 8px 28px; }
  .client-field-label { font-size: 7pt; text-transform: uppercase; letter-spacing: 1px; color: var(--text-muted); margin-bottom: 1px; }
  .client-field-value { font-size: 9.5pt; font-weight: 500; color: var(--text); }

  /* ─── SECTIONS ─── */
  .section { margin-bottom: 16px; }
  .section-heading {
    font-size: 11pt; font-weight: 700; color: var(--brand);
    margin-bottom: 2px; padding-bottom: 6px; border-bottom: 1.5px solid var(--border); position: relative;
  }
  .section-heading::after { content: ''; position: absolute; bottom: -1.5px; left: 0; width: 32px; height: 1.5px; background: var(--brand); }
  .section-body { font-size: 9.5pt; color: var(--text); line-height: 1.55; margin-top: 8px; }
  .section-body ul { list-style: none; padding-left: 0; }
  .section-body li { padding: 3px 0 3px 18px; position: relative; border-bottom: 1px solid var(--border-light); font-size: 9pt; }
  .section-body li:last-child { border-bottom: none; }
  .section-body li::before { content: ''; position: absolute; left: 2px; top: 10px; width: 6px; height: 6px; border-radius: 50%; background: var(--brand); opacity: 0.25; }
  .section-body p { margin-bottom: 5px; }
  .section-body h1, .section-body h2, .section-body h3 { color: var(--brand); margin: 8px 0 4px; }
  .section-body h1 { font-size: 12pt; font-weight: 700; }
  .section-body h2 { font-size: 10.5pt; font-weight: 700; }
  .section-body h3 { font-size: 9.5pt; font-weight: 600; }
  .section-body ol { list-style: decimal; padding-left: 20px; margin: 4px 0; }
  .section-body ol li { padding: 2px 0 2px 2px; border-bottom: none; font-size: 9pt; }
  .section-body ol li::before { display: none; }
  .section-body blockquote { border-left: 2px solid var(--brand); padding: 6px 12px; margin: 6px 0; background: var(--bg-subtle); color: var(--text-secondary); font-style: italic; font-size: 9pt; }
  .section-body table { width: 100%; border-collapse: collapse; margin: 6px 0; }
  .section-body table th, .section-body table td { border: 1px solid var(--border); padding: 5px 8px; text-align: left; font-size: 8.5pt; }
  .section-body table th { background: var(--bg-subtle); font-weight: 600; }

  .rich-content u { text-decoration: underline; }
  .rich-content s { text-decoration: line-through; }
  .rich-content h1, .rich-content h2, .rich-content h3 { margin-top: 8px; margin-bottom: 4px; color: var(--text); }
  .rich-content h1 { font-size: 12pt; font-weight: 700; }
  .rich-content h2 { font-size: 10.5pt; font-weight: 600; }
  .rich-content h3 { font-size: 9.5pt; font-weight: 600; }
  .rich-content p { margin-bottom: 5px; }
  .rich-content ul, .rich-content ol { padding-left: 16px; margin-bottom: 5px; }
  .rich-content li { margin-bottom: 2px; }
  .rich-content table { width: 100%; border-collapse: collapse; table-layout: fixed; margin: 6px 0; }
  .rich-content table th, .rich-content table td { border: 1px solid var(--border); padding: 5px 8px; text-align: left; word-wrap: break-word; font-size: 8.5pt; }
  .rich-content table th { background: var(--bg-subtle); font-weight: 600; }
  .rich-content blockquote { border-left: 2px solid var(--brand); padding-left: 10px; margin: 6px 0; color: var(--text-secondary); font-style: italic; }
  .rich-content img { max-width: 100%; height: auto; }

  /* ─── LINE ITEMS ─── */
  table.line-items { width: 100%; border-collapse: collapse; table-layout: fixed; margin: 10px 0; font-size: 8.5pt; }
  table.line-items th, table.line-items td { padding: 7px 8px; word-wrap: break-word; overflow-wrap: break-word; vertical-align: top; }
  table.line-items thead tr { background: var(--brand); color: white; }
  table.line-items th { font-weight: 600; text-align: left; font-size: 7.5pt; text-transform: uppercase; letter-spacing: 0.5px; }
  table.line-items th.col-sr { width: 5%; }
  table.line-items th.col-item { width: 32%; }
  table.line-items th.col-qty { width: 8%; text-align: center; }
  table.line-items th.col-rate { width: 18%; text-align: right; }
  table.line-items th.col-tax { width: 12%; text-align: right; }
  table.line-items th.col-total { width: 25%; text-align: right; }
  table.line-items td.col-qty { text-align: center; }
  table.line-items td.col-rate, table.line-items td.col-tax, table.line-items td.col-total { text-align: right; }
  table.line-items td.col-total { font-weight: 600; }
  table.line-items td.col-item { font-weight: 500; }
  table.line-items tr.item-row { border-bottom: none; }
  table.line-items tr.desc-row { border-bottom: 1px solid var(--border-light); }
  table.line-items tr.desc-row td { padding-top: 0; padding-bottom: 7px; }
  table.line-items td.item-desc { color: var(--text-secondary); font-size: 7.5pt; background: #f8f9fa; border-radius: 3px; padding: 4px 8px; white-space: pre-wrap; line-height: 1.35; }
  table.line-items tbody tr.item-row:nth-child(4n+1) { background: white; }
  table.line-items tbody tr.item-row:nth-child(4n+3) { background: var(--bg-subtle); }

  /* ─── PRICING ─── */
  .pricing-section { margin: 16px 0; }
  .pricing-box { background: var(--brand); color: white; border-radius: 6px; padding: 18px 24px; display: flex; justify-content: space-between; align-items: center; margin-top: 10px; }
  .pricing-label { font-size: 10pt; font-weight: 500; opacity: 0.9; }
  .pricing-sublabel { font-size: 7pt; opacity: 0.6; text-transform: uppercase; letter-spacing: 1px; margin-top: 1px; }
  .pricing-amount { font-size: 22pt; font-weight: 800; letter-spacing: -0.5px; }
  .pricing-details { margin-top: 10px; }

  /* ─── TERMS ─── */
  .terms-section { background: var(--bg-subtle); border: 1px solid var(--border-light); border-radius: 4px; padding: 16px 20px; margin: 16px 0; }
  .terms-title { font-size: 10pt; font-weight: 700; color: var(--brand); margin-bottom: 8px; }

  /* ─── SIGNATURE ─── */
  .signature-section { margin-top: 24px; display: flex; justify-content: space-between; gap: 40px; }
  .signature-block { flex: 1; border-top: 1.5px solid var(--border); padding-top: 12px; }
  .signature-label { font-size: 7pt; text-transform: uppercase; letter-spacing: 1.5px; color: var(--text-muted); margin-bottom: 6px; font-weight: 600; }
  .signature-line { height: 40px; border-bottom: 1px dashed var(--border); margin-bottom: 6px; }
  .signature-name { font-size: 9pt; font-weight: 600; color: var(--text); }
  .signature-role { font-size: 7.5pt; color: var(--text-secondary); margin-top: 1px; }
  .signature-date-label { font-size: 7pt; color: var(--text-muted); margin-top: 8px; }
  .signature-date-line { border-bottom: 1px solid var(--border); width: 120px; height: 16px; }

  /* ─── FOOTER ─── */
  .pdf-footer {
    padding: 10px 0; margin-top: 16px;
    display: flex; justify-content: space-between; align-items: center;
    font-size: 7pt; color: var(--text-muted); border-top: 1px solid var(--border-light);
  }
  .pdf-footer-brand { font-weight: 700; color: var(--brand); }

  .confidential {
    text-align: center; font-size: 7pt; color: var(--text-muted);
    margin-top: 20px; padding-top: 10px; border-top: 1px solid var(--border-light); letter-spacing: 0.3px;
  }
</style>
</head>
<body>

  <!-- COVER (full page, rendered as one section) -->
  <div data-pdf-section="cover" class="cover">
    <div class="cover-stripe"></div>
    <div class="cover-header">
      <div class="cover-logo">
        ${config.companyLogo
          ? `<img src="${config.companyLogo}" alt="${escapeHtml(config.companyName)}" />`
          : `<div class="cover-logo-text">${escapeHtml(config.companyName)}</div>`
        }
      </div>
      <div class="cover-company-info">
        ${config.companyAddress ? `${escapeHtml(config.companyAddress)}<br/>` : ''}
        ${config.companyPhone ? `${escapeHtml(config.companyPhone)}<br/>` : ''}
        ${config.companyEmail ? `${escapeHtml(config.companyEmail)}<br/>` : ''}
        ${config.companyGst ? `GST: ${escapeHtml(config.companyGst)}` : ''}
      </div>
    </div>
    <div class="cover-body">
      <div class="cover-tag">Proposal</div>
      <div class="cover-title">${escapeHtml(config.proposalTitle)}</div>
      <div class="cover-bar"></div>
      <div class="cover-meta">
        <div class="cover-meta-group">
          <div class="cover-meta-label">Prepared For</div>
          <div class="cover-meta-value">${escapeHtml(config.clientCompany || config.clientName || 'Client')}</div>
        </div>
        <div class="cover-meta-group">
          <div class="cover-meta-label">Date</div>
          <div class="cover-meta-value">${dateStr}</div>
        </div>
        <div class="cover-meta-group">
          <div class="cover-meta-label">Ref</div>
          <div class="cover-meta-value">#${config.proposalNumber}</div>
        </div>
      </div>
    </div>
    <div class="cover-footer">
      <div><strong style="color:var(--brand);">${escapeHtml(config.companyName)}</strong>${config.companyWebsite ? ` · ${escapeHtml(config.companyWebsite)}` : ''}</div>
      <div>Confidential & Proprietary</div>
    </div>
    <div class="cover-accent"></div>
    <div class="cover-accent-2"></div>
    <div class="cover-side-bar"></div>
  </div>

  <!-- CONTENT SECTIONS (each is a data-pdf-section) -->
  <div class="content-wrapper">

    <div data-pdf-section="header" class="page-header-section">
      <div>
        ${config.companyLogo
          ? `<div class="page-header-logo"><img src="${config.companyLogo}" /></div>`
          : `<div class="page-header-text">${escapeHtml(config.companyName)}</div>`
        }
      </div>
      <div class="page-header-ref">#${config.proposalNumber} · ${dateStr}</div>
    </div>

    ${(config.clientName || config.clientCompany) ? `
    <div data-pdf-section="client" class="client-section">
      <div class="client-section-title">Client Details</div>
      <div class="client-grid">
        ${config.clientName ? `<div><div class="client-field-label">Contact</div><div class="client-field-value">${escapeHtml(config.clientName)}</div></div>` : ''}
        ${config.clientCompany ? `<div><div class="client-field-label">Company</div><div class="client-field-value">${escapeHtml(config.clientCompany)}</div></div>` : ''}
        ${config.clientEmail ? `<div><div class="client-field-label">Email</div><div class="client-field-value">${escapeHtml(config.clientEmail)}</div></div>` : ''}
        ${config.clientPhone ? `<div><div class="client-field-label">Phone</div><div class="client-field-value">${escapeHtml(config.clientPhone)}</div></div>` : ''}
        ${config.clientAddress ? `<div style="grid-column:span 2;"><div class="client-field-label">Address</div><div class="client-field-value">${escapeHtml(config.clientAddress)}</div></div>` : ''}
      </div>
    </div>` : ''}

    ${(config.lineItems && config.lineItems.length > 0) ? `
    <div data-pdf-section="line-items" class="section">
      <div class="section-heading">Pricing Details</div>
      <table class="line-items">
        <thead>
          <tr>
            <th class="col-sr" style="border-radius:4px 0 0 0;">#</th>
            <th class="col-item">Item</th>
            <th class="col-qty">Qty</th>
            <th class="col-rate">Rate</th>
            <th class="col-tax">Tax</th>
            <th class="col-total" style="border-radius:0 4px 0 0;">Total</th>
          </tr>
        </thead>
        <tbody>
          ${config.lineItems.map((item) => {
            const rate = item.rate ?? item.unit_price ?? 0;
            const taxPct = item.tax_percent ?? 0;
            const lineSubtotal = item.quantity * rate;
            const lineTax = lineSubtotal * (taxPct / 100);
            const lineTotal = item.total ?? item.total_price ?? (lineSubtotal + lineTax);
            const descText = (item.description || '').trim();
            return `
          <tr class="item-row">
            <td class="col-sr">${item.sr_no}</td>
            <td class="col-item">${escapeHtml(item.item_name)}</td>
            <td class="col-qty">${item.quantity}</td>
            <td class="col-rate">${formatAmount(rate, config.currency)}</td>
            <td class="col-tax">${taxPct}%</td>
            <td class="col-total">${formatAmount(lineTotal, config.currency)}</td>
          </tr>${descText ? `
          <tr class="desc-row">
            <td></td>
            <td colspan="5" class="item-desc">${escapeHtml(descText)}</td>
          </tr>` : `
          <tr class="desc-row"><td colspan="6" style="padding:0;border-bottom:1px solid var(--border-light);"></td></tr>`}`;
          }).join('')}
        </tbody>
      </table>
    </div>` : ''}

    ${config.deliveryTimeline ? `<div data-pdf-section="delivery" class="section"><div class="section-heading">Delivery Timeline</div><div class="section-body rich-content">${config.deliveryTimeline.includes('<') ? config.deliveryTimeline : formatSectionContent(config.deliveryTimeline)}</div></div>` : ''}
    ${config.warrantyDetails ? `<div data-pdf-section="warranty" class="section"><div class="section-heading">Warranty Details</div><div class="section-body rich-content">${config.warrantyDetails.includes('<') ? config.warrantyDetails : formatSectionContent(config.warrantyDetails)}</div></div>` : ''}
    ${config.installationScope ? `<div data-pdf-section="installation" class="section"><div class="section-heading">Installation Scope</div><div class="section-body rich-content">${config.installationScope.includes('<') ? config.installationScope : formatSectionContent(config.installationScope)}</div></div>` : ''}

    ${regularSections.map(([title, content], idx) => `
      <div data-pdf-section="section-${idx}" class="section">
        <div class="section-heading">${escapeHtml(title)}</div>
        <div class="section-body rich-content">${content.includes('<') ? content : formatSectionContent(content)}</div>
      </div>
    `).join('')}

    ${(() => {
      const hasTax = (config.taxRate || 0) > 0;
      const isInclusive = config.taxMode === 'inclusive';
      const subtotalVal = config.subtotal ?? config.amount;
      const discountVal = config.discountAmount ?? 0;
      const taxAmountVal = config.taxAmount ?? 0;
      const totalVal = config.amount;
      const hasLineItems = config.lineItems && config.lineItems.length > 0;
      const hasAmount = totalVal > 0;
      const hasPricingContent = !!pricingContent?.trim();

      if (!hasLineItems && !hasAmount && !hasPricingContent) return '';

      const subtotalStr = formatAmount(subtotalVal, config.currency);
      const discountStr = discountVal > 0 ? formatAmount(discountVal, config.currency) : '';
      const taxStr = formatAmount(taxAmountVal, config.currency);
      const totalStr = formatAmount(totalVal, config.currency);
      const taxLabel = isInclusive ? `Tax Included (${config.taxRate || 0}%)` : `GST (${config.taxRate || 0}%)`;

      return `
    <div data-pdf-section="pricing" class="pricing-section">
      <div class="section-heading">${pricingKey ? escapeHtml(pricingKey) : 'Pricing Summary'}</div>
      ${hasPricingContent ? `<div class="pricing-details section-body rich-content">${pricingContent!.includes('<') ? pricingContent : formatSectionContent(pricingContent!)}</div>` : ''}
      ${hasTax || discountVal > 0 ? `
      <div style="margin-top:10px;border:1px solid var(--border);border-radius:6px;overflow:hidden;font-size:9pt;">
        <div style="display:flex;justify-content:space-between;padding:8px 18px;background:var(--bg-subtle);">
          <span style="color:var(--text-secondary);">Subtotal</span>
          <span style="font-weight:600;">${subtotalStr}</span>
        </div>
        ${discountVal > 0 ? `<div style="display:flex;justify-content:space-between;padding:8px 18px;border-top:1px solid var(--border-light);">
          <span style="color:#16a34a;">Discount</span>
          <span style="font-weight:600;color:#16a34a;">-${discountStr}</span>
        </div>` : ''}
        <div style="display:flex;justify-content:space-between;padding:8px 18px;border-top:1px solid var(--border-light);">
          <span style="color:var(--text-secondary);">${taxLabel}</span>
          <span style="font-weight:600;">${taxStr}</span>
        </div>
        <div style="display:flex;justify-content:space-between;padding:12px 18px;border-top:2px solid var(--brand);background:var(--brand);color:white;">
          <span style="font-size:10pt;font-weight:600;">${isInclusive ? 'Total (Incl. Tax)' : 'Grand Total'}</span>
          <span style="font-size:16pt;font-weight:800;">${totalStr}</span>
        </div>
      </div>` : `
      <div class="pricing-box">
        <div>
          <div class="pricing-label">Total Amount</div>
          <div class="pricing-sublabel">${config.currency}</div>
        </div>
        <div class="pricing-amount">${amountStr}</div>
      </div>`}
    </div>`;
    })()}

    ${termsContent ? `
    <div data-pdf-section="terms" class="terms-section">
      <div class="terms-title">${escapeHtml(termsKey || 'Terms & Conditions')}</div>
      <div class="section-body rich-content" style="font-size:8.5pt;line-height:1.45;">${termsContent.includes('<') ? termsContent : formatSectionContent(termsContent)}</div>
    </div>` : ''}

    <div data-pdf-section="signatures" class="signature-section">
      <div class="signature-block">
        <div class="signature-label">Authorized Signatory</div>
        <div class="signature-line"></div>
        <div class="signature-name">${escapeHtml(config.companyName)}</div>
        <div class="signature-role">Authorized Representative</div>
        <div class="signature-date-label">Date</div>
        <div class="signature-date-line"></div>
      </div>
      <div class="signature-block">
        <div class="signature-label">Client Acceptance</div>
        <div class="signature-line"></div>
        <div class="signature-name">${escapeHtml(config.clientName || config.clientCompany || 'Client')}</div>
        <div class="signature-role">Authorized Representative</div>
        <div class="signature-date-label">Date</div>
        <div class="signature-date-line"></div>
      </div>
    </div>

    <div data-pdf-section="confidential" class="confidential">
      Confidential – Prepared for ${escapeHtml(config.clientCompany || config.clientName || 'the recipient')} · © ${year} ${escapeHtml(config.companyName)}
    </div>

    <div data-pdf-section="footer" class="pdf-footer">
      <span class="pdf-footer-brand">${escapeHtml(config.companyName)}</span>
      <span>${config.companyWebsite ? escapeHtml(config.companyWebsite) : ''}</span>
      <span>#${config.proposalNumber}</span>
    </div>

  </div>
</body>
</html>`;
};

/* ─── Section-based PDF generation using jsPDF + html2canvas ─── */

const renderHtmlInHiddenFrame = (html: string): Promise<HTMLIFrameElement> => {
  return new Promise((resolve) => {
    const iframe = document.createElement('iframe');
    iframe.style.position = 'fixed';
    iframe.style.left = '-9999px';
    iframe.style.top = '0';
    iframe.style.width = '794px';
    iframe.style.height = '1123px';
    iframe.style.border = 'none';
    document.body.appendChild(iframe);

    const doc = iframe.contentDocument!;
    doc.open();
    doc.write(html);
    doc.close();

    // Wait for fonts + images to load
    iframe.onload = () => {
      setTimeout(() => resolve(iframe), 300);
    };

    // Fallback
    setTimeout(() => resolve(iframe), 2000);
  });
};

const generatePdfFromSections = async (config: ProposalPdfConfig, download: boolean): Promise<void> => {
  const html = generateProposalPdfHtml(config);
  const iframe = await renderHtmlInHiddenFrame(html);
  const doc = iframe.contentDocument!;

  const pdf = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  const scale = 2;

  // 1. Render cover page (always full page)
  const coverEl = doc.querySelector('[data-pdf-section="cover"]') as HTMLElement;
  if (coverEl) {
    const coverCanvas = await html2canvas(coverEl, {
      scale,
      useCORS: true,
      backgroundColor: '#ffffff',
      width: 794,
      height: 1123,
    });
    const coverImg = coverCanvas.toDataURL('image/png');
    pdf.addImage(coverImg, 'PNG', 0, 0, A4_W, A4_H);
  }

  // 2. Render content sections one by one
  const contentSections = Array.from(
    doc.querySelectorAll('.content-wrapper [data-pdf-section]')
  ) as HTMLElement[];

  let currentY = MARGIN;
  let needsNewPage = true; // first content page

  for (const section of contentSections) {
    const canvas = await html2canvas(section, {
      scale,
      useCORS: true,
      backgroundColor: '#ffffff',
      width: 794 - 96, // 48px padding each side
    });

    const widthPx = canvas.width / scale;
    const heightPx = canvas.height / scale;
    const scaleFactor = CONTENT_W / widthPx;
    const heightMM = heightPx * scaleFactor;

    const remaining = A4_H - MARGIN - currentY;

    if (needsNewPage || heightMM > remaining) {
      pdf.addPage();
      currentY = MARGIN;
      needsNewPage = false;
    }

    const imgData = canvas.toDataURL('image/png');
    pdf.addImage(imgData, 'PNG', MARGIN, currentY, CONTENT_W, heightMM);
    currentY += heightMM + SECTION_GAP;
  }

  // Clean up
  document.body.removeChild(iframe);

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
    // Fallback to print method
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
    // Fallback
    const html = generateProposalPdfHtml(config);
    const w = window.open('', '_blank');
    if (!w) { alert('Please allow popups to generate the PDF'); return; }
    w.document.write(html);
    w.document.close();
    w.onload = () => w.print();
  }
};
