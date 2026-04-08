import { format } from 'date-fns';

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

export const generateProposalPdfHtml = (config: ProposalPdfConfig): string => {
  const color = config.primaryColor || '#1e3a5f';
  const colorLight = color + '12';
  const dateStr = format(new Date(config.createdAt), 'dd MMMM yyyy');
  const amountStr = formatAmount(config.amount, config.currency);
  const year = new Date().getFullYear();

  const sectionEntries = Object.entries(config.sections).filter(([, v]) => v?.trim());

  // Separate "Terms" and "Pricing" sections for special rendering
  const pricingKey = sectionEntries.find(([k]) => k.toLowerCase().includes('pricing') || k.toLowerCase().includes('budget'))?.[0];
  const termsKey = sectionEntries.find(([k]) => k.toLowerCase().includes('terms') || k.toLowerCase().includes('condition'))?.[0];
  const regularSections = sectionEntries.filter(([k]) => k !== pricingKey && k !== termsKey);
  const pricingContent = pricingKey ? config.sections[pricingKey] : '';
  const termsContent = termsKey ? config.sections[termsKey] : '';

  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<title>${escapeHtml(config.proposalTitle)} - Proposal #${config.proposalNumber}</title>
<style>
  @import url('https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@300;400;500;600;700;800&display=swap');

  :root {
    --brand: ${color};
    --brand-light: ${colorLight};
    --text: #1f2937;
    --text-secondary: #6b7280;
    --border: #e5e7eb;
    --bg-subtle: #f9fafb;
  }

  * { margin: 0; padding: 0; box-sizing: border-box; }

  @page {
    size: A4;
    margin: 15mm;
  }

  body {
    font-family: 'Plus Jakarta Sans', -apple-system, 'Segoe UI', sans-serif;
    color: var(--text);
    line-height: 1.6;
    font-size: 11pt;
    background: #fff;
    -webkit-print-color-adjust: exact;
    print-color-adjust: exact;
  }

  /* ─── FIXED TABLE LAYOUT ─── */
  table.line-items {
    width: 100%;
    border-collapse: collapse;
    table-layout: fixed;
    margin: 16px 0;
    font-size: 9.5pt;
  }
  table.line-items th,
  table.line-items td {
    padding: 10px 12px;
    word-wrap: break-word;
    overflow-wrap: break-word;
    vertical-align: top;
  }
  table.line-items thead tr {
    background: var(--brand);
    color: white;
  }
  table.line-items th {
    font-weight: 600;
    text-align: left;
  }
  table.line-items th.col-sr { width: 6%; }
  table.line-items th.col-item { width: 30%; }
  table.line-items th.col-qty { width: 10%; text-align: center; }
  table.line-items th.col-rate { width: 18%; text-align: right; }
  table.line-items th.col-tax { width: 12%; text-align: right; }
  table.line-items th.col-total { width: 24%; text-align: right; }
  table.line-items td.col-qty { text-align: center; }
  table.line-items td.col-rate,
  table.line-items td.col-tax,
  table.line-items td.col-total { text-align: right; }
  table.line-items td.col-total { font-weight: 600; }
  table.line-items td.col-item { font-weight: 500; }
  table.line-items tr.item-row {
    border-bottom: none;
  }
  table.line-items tr.desc-row {
    border-bottom: 1px solid var(--border);
  }
  table.line-items tr.desc-row td {
    padding-top: 0;
    padding-bottom: 10px;
  }
  table.line-items td.item-desc {
    color: var(--text-secondary);
    font-size: 8.5pt;
    background: #f8f9fa;
    border-radius: 4px;
    padding: 6px 10px;
    white-space: pre-wrap;
    word-wrap: break-word;
    line-height: 1.4;
  }
  table.line-items tbody tr.item-row:nth-child(4n+1) { background: white; }
  table.line-items tbody tr.item-row:nth-child(4n+3) { background: var(--bg-subtle); }
  table.line-items tbody tr.desc-row { background: transparent; }

  /* ─── RICH CONTENT STYLING ─── */
  .rich-content h1,
  .rich-content h2,
  .rich-content h3 {
    margin-top: 12px;
    margin-bottom: 6px;
    color: var(--text);
  }
  .rich-content h1 { font-size: 14pt; font-weight: 700; }
  .rich-content h2 { font-size: 12pt; font-weight: 600; }
  .rich-content h3 { font-size: 11pt; font-weight: 600; }
  .rich-content p { margin-bottom: 8px; }
  .rich-content ul, .rich-content ol { padding-left: 20px; margin-bottom: 8px; }
  .rich-content li { margin-bottom: 4px; }
  .rich-content table {
    width: 100%;
    border-collapse: collapse;
    table-layout: fixed;
    margin: 8px 0;
  }
  .rich-content table th,
  .rich-content table td {
    border: 1px solid var(--border);
    padding: 6px 10px;
    text-align: left;
    word-wrap: break-word;
  }
  .rich-content table th { background: var(--bg-subtle); font-weight: 600; }
  .rich-content blockquote {
    border-left: 3px solid var(--brand);
    padding-left: 12px;
    margin: 8px 0;
    color: var(--text-secondary);
    font-style: italic;
  }
  .rich-content img { max-width: 100%; height: auto; }

  /* ─── COVER PAGE ─── */
  .cover {
    height: 100vh;
    display: flex;
    flex-direction: column;
    position: relative;
    overflow: hidden;
    page-break-after: always;
  }

  .cover-top-bar {
    height: 8px;
    background: var(--brand);
    width: 100%;
  }

  .cover-header {
    padding: 40px 60px 30px;
    display: flex;
    justify-content: space-between;
    align-items: flex-start;
  }

  .cover-logo img {
    max-height: 56px;
    max-width: 180px;
    object-fit: contain;
  }

  .cover-logo-text {
    font-size: 22px;
    font-weight: 700;
    color: var(--brand);
    letter-spacing: -0.5px;
  }

  .cover-company-info {
    text-align: right;
    font-size: 9pt;
    color: var(--text-secondary);
    line-height: 1.8;
  }

  .cover-body {
    flex: 1;
    display: flex;
    flex-direction: column;
    justify-content: center;
    padding: 0 60px;
  }

  .cover-label {
    font-size: 11pt;
    text-transform: uppercase;
    letter-spacing: 3px;
    color: var(--brand);
    font-weight: 600;
    margin-bottom: 16px;
  }

  .cover-title {
    font-size: 36pt;
    font-weight: 800;
    color: var(--text);
    line-height: 1.15;
    margin-bottom: 24px;
    max-width: 520px;
    letter-spacing: -1px;
  }

  .cover-divider {
    width: 80px;
    height: 4px;
    background: var(--brand);
    border-radius: 2px;
    margin-bottom: 32px;
  }

  .cover-meta {
    display: flex;
    gap: 48px;
  }

  .cover-meta-group { }

  .cover-meta-label {
    font-size: 8pt;
    text-transform: uppercase;
    letter-spacing: 2px;
    color: var(--text-secondary);
    margin-bottom: 4px;
    font-weight: 500;
  }

  .cover-meta-value {
    font-size: 13pt;
    font-weight: 600;
    color: var(--text);
  }

  .cover-footer {
    padding: 30px 60px;
    display: flex;
    justify-content: space-between;
    align-items: center;
    border-top: 1px solid var(--border);
  }

  .cover-footer-left {
    font-size: 9pt;
    color: var(--text-secondary);
  }

  .cover-footer-right {
    font-size: 9pt;
    color: var(--text-secondary);
    text-align: right;
  }

  .cover-accent {
    position: absolute;
    right: -80px;
    top: 35%;
    width: 260px;
    height: 260px;
    border-radius: 50%;
    background: var(--brand);
    opacity: 0.04;
  }

  .cover-accent-2 {
    position: absolute;
    right: -30px;
    top: 42%;
    width: 160px;
    height: 160px;
    border-radius: 50%;
    background: var(--brand);
    opacity: 0.06;
  }

  /* ─── CONTENT PAGES ─── */
  .page {
    padding: 50px 60px 80px;
    position: relative;
    min-height: 100vh;
  }

  .page-header {
    display: flex;
    justify-content: space-between;
    align-items: center;
    margin-bottom: 40px;
    padding-bottom: 16px;
    border-bottom: 2px solid var(--brand);
  }

  .page-header-logo img {
    max-height: 32px;
  }

  .page-header-text {
    font-size: 14pt;
    font-weight: 700;
    color: var(--brand);
    letter-spacing: -0.3px;
  }

  .page-header-ref {
    font-size: 8pt;
    color: var(--text-secondary);
    letter-spacing: 1px;
    text-transform: uppercase;
  }

  /* ─── CLIENT DETAILS ─── */
  .client-section {
    background: var(--bg-subtle);
    border: 1px solid var(--border);
    border-radius: 8px;
    padding: 28px 32px;
    margin-bottom: 36px;
  }

  .client-section-title {
    font-size: 8pt;
    text-transform: uppercase;
    letter-spacing: 2px;
    color: var(--brand);
    font-weight: 600;
    margin-bottom: 16px;
  }

  .client-grid {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 12px 40px;
  }

  .client-field-label {
    font-size: 8pt;
    text-transform: uppercase;
    letter-spacing: 1px;
    color: var(--text-secondary);
    margin-bottom: 2px;
  }

  .client-field-value {
    font-size: 10.5pt;
    font-weight: 500;
    color: var(--text);
  }

  /* ─── SECTIONS ─── */
  .section {
    margin-bottom: 32px;
    page-break-inside: avoid;
  }

  .section-number {
    font-size: 32pt;
    font-weight: 800;
    color: var(--brand);
    opacity: 0.12;
    position: absolute;
    margin-top: -12px;
    margin-left: -4px;
    line-height: 1;
  }

  .section-heading {
    font-size: 14pt;
    font-weight: 700;
    color: var(--brand);
    margin-bottom: 4px;
    padding-bottom: 8px;
    border-bottom: 2px solid var(--border);
    position: relative;
  }

  .section-heading::after {
    content: '';
    position: absolute;
    bottom: -2px;
    left: 0;
    width: 40px;
    height: 2px;
    background: var(--brand);
  }

  .section-body {
    font-size: 10.5pt;
    color: var(--text);
    line-height: 1.75;
    margin-top: 14px;
  }

  .section-body ul {
    list-style: none;
    padding-left: 0;
  }

  .section-body li {
    padding: 6px 0 6px 24px;
    position: relative;
    border-bottom: 1px solid #f3f4f6;
  }

  .section-body li:last-child { border-bottom: none; }

  .section-body li::before {
    content: '';
    position: absolute;
    left: 4px;
    top: 14px;
    width: 8px;
    height: 8px;
    border-radius: 50%;
    background: var(--brand);
    opacity: 0.3;
  }

  .section-body p {
    margin-bottom: 8px;
  }

  /* ─── RICH CONTENT (from TipTap editor) ─── */
  .section-body h1, .section-body h2, .section-body h3 {
    color: var(--brand);
    margin: 14px 0 6px;
  }
  .section-body h1 { font-size: 14pt; font-weight: 700; }
  .section-body h2 { font-size: 12pt; font-weight: 700; }
  .section-body h3 { font-size: 11pt; font-weight: 600; }

  .section-body ol {
    list-style: decimal;
    padding-left: 24px;
    margin: 8px 0;
  }
  .section-body ol li {
    padding: 4px 0 4px 4px;
    border-bottom: none;
  }
  .section-body ol li::before {
    display: none;
  }

  .section-body blockquote {
    border-left: 3px solid var(--brand);
    padding: 8px 16px;
    margin: 12px 0;
    background: var(--bg-subtle);
    color: var(--text-secondary);
    font-style: italic;
  }

  .section-body table {
    width: 100%;
    border-collapse: collapse;
    margin: 10px 0;
  }
  .section-body table th,
  .section-body table td {
    border: 1px solid var(--border);
    padding: 8px 12px;
    text-align: left;
    font-size: 10pt;
  }
  .section-body table th {
    background: var(--bg-subtle);
    font-weight: 600;
  }

  .rich-content u { text-decoration: underline; }
  .rich-content s { text-decoration: line-through; }

  /* ─── PRICING BOX ─── */
  .pricing-section {
    margin: 36px 0;
    page-break-inside: avoid;
  }

  .pricing-box {
    background: var(--brand);
    color: white;
    border-radius: 12px;
    padding: 32px 40px;
    display: flex;
    justify-content: space-between;
    align-items: center;
    margin-top: 16px;
  }

  .pricing-label {
    font-size: 12pt;
    font-weight: 500;
    opacity: 0.9;
  }

  .pricing-sublabel {
    font-size: 8pt;
    opacity: 0.65;
    margin-top: 2px;
    text-transform: uppercase;
    letter-spacing: 1px;
  }

  .pricing-amount {
    font-size: 28pt;
    font-weight: 800;
    letter-spacing: -1px;
  }

  .pricing-details {
    margin-top: 16px;
  }

  /* ─── TERMS ─── */
  .terms-section {
    background: var(--bg-subtle);
    border: 1px solid var(--border);
    border-radius: 8px;
    padding: 28px 32px;
    margin: 32px 0;
    page-break-inside: avoid;
  }

  .terms-title {
    font-size: 12pt;
    font-weight: 700;
    color: var(--brand);
    margin-bottom: 12px;
  }

  /* ─── SIGNATURE ─── */
  .signature-section {
    margin-top: 60px;
    display: flex;
    justify-content: space-between;
    gap: 60px;
    page-break-inside: avoid;
  }

  .signature-block {
    flex: 1;
    border-top: 2px solid var(--border);
    padding-top: 16px;
  }

  .signature-label {
    font-size: 8pt;
    text-transform: uppercase;
    letter-spacing: 2px;
    color: var(--text-secondary);
    margin-bottom: 8px;
    font-weight: 500;
  }

  .signature-line {
    height: 60px;
    border-bottom: 1px dashed var(--border);
    margin-bottom: 8px;
  }

  .signature-name {
    font-size: 10pt;
    font-weight: 600;
    color: var(--text);
  }

  .signature-role {
    font-size: 8pt;
    color: var(--text-secondary);
    margin-top: 2px;
  }

  .signature-date-label {
    font-size: 8pt;
    color: var(--text-secondary);
    margin-top: 12px;
  }

  .signature-date-line {
    border-bottom: 1px solid var(--border);
    width: 150px;
    height: 20px;
  }

  /* ─── FOOTER ─── */
  .page-footer {
    position: fixed;
    bottom: 0;
    left: 0;
    right: 0;
    padding: 12px 60px;
    display: flex;
    justify-content: space-between;
    align-items: center;
    font-size: 7.5pt;
    color: var(--text-secondary);
    border-top: 1px solid var(--border);
    background: white;
  }

  .page-footer-brand {
    font-weight: 600;
    color: var(--brand);
  }

  .confidential {
    text-align: center;
    font-size: 7.5pt;
    color: var(--text-secondary);
    margin-top: 40px;
    padding-top: 16px;
    border-top: 1px solid var(--border);
    font-style: italic;
  }

  @media print {
    .cover { height: 100vh; }
    .page-footer { position: fixed; }
    body { -webkit-print-color-adjust: exact !important; print-color-adjust: exact !important; }
    table.line-items { page-break-inside: auto; }
    table.line-items tr { page-break-inside: avoid; }
    .section { page-break-inside: avoid; }
  }
</style>
</head>
<body>

  <!-- ─── COVER PAGE ─── -->
  <div class="cover">
    <div class="cover-top-bar"></div>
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
      <div class="cover-label">Proposal</div>
      <div class="cover-title">${escapeHtml(config.proposalTitle)}</div>
      <div class="cover-divider"></div>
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
          <div class="cover-meta-label">Reference</div>
          <div class="cover-meta-value">#${config.proposalNumber}</div>
        </div>
      </div>
    </div>

    <div class="cover-footer">
      <div class="cover-footer-left">
        <strong style="color: var(--brand);">${escapeHtml(config.companyName)}</strong><br/>
        ${config.companyWebsite ? escapeHtml(config.companyWebsite) : ''}
      </div>
      <div class="cover-footer-right">
        Confidential &amp; Proprietary
      </div>
    </div>

    <div class="cover-accent"></div>
    <div class="cover-accent-2"></div>
  </div>

  <!-- ─── CONTENT PAGES ─── -->
  <div class="page">
    <div class="page-header">
      <div>
        ${config.companyLogo
          ? `<div class="page-header-logo"><img src="${config.companyLogo}" /></div>`
          : `<div class="page-header-text">${escapeHtml(config.companyName)}</div>`
        }
      </div>
      <div class="page-header-ref">Proposal #${config.proposalNumber} &nbsp;|&nbsp; ${dateStr}</div>
    </div>

    <!-- Client Details -->
    ${(config.clientName || config.clientCompany) ? `
    <div class="client-section">
      <div class="client-section-title">Client Details</div>
      <div class="client-grid">
        ${config.clientName ? `
          <div>
            <div class="client-field-label">Contact Person</div>
            <div class="client-field-value">${escapeHtml(config.clientName)}</div>
          </div>` : ''}
        ${config.clientCompany ? `
          <div>
            <div class="client-field-label">Company</div>
            <div class="client-field-value">${escapeHtml(config.clientCompany)}</div>
          </div>` : ''}
        ${config.clientEmail ? `
          <div>
            <div class="client-field-label">Email</div>
            <div class="client-field-value">${escapeHtml(config.clientEmail)}</div>
          </div>` : ''}
        ${config.clientPhone ? `
          <div>
            <div class="client-field-label">Phone</div>
            <div class="client-field-value">${escapeHtml(config.clientPhone)}</div>
          </div>` : ''}
        ${config.clientAddress ? `
          <div style="grid-column: span 2;">
            <div class="client-field-label">Address</div>
            <div class="client-field-value">${escapeHtml(config.clientAddress)}</div>
          </div>` : ''}
      </div>
    </div>` : ''}

    <!-- Line Items Table -->
    ${(config.lineItems && config.lineItems.length > 0) ? `
    <div class="section" style="page-break-inside:avoid;">
      <div class="section-heading">Pricing Details</div>
      <table class="line-items">
        <thead>
          <tr>
            <th class="col-sr" style="border-radius:6px 0 0 0;">Sr</th>
            <th class="col-item">Item Details</th>
            <th class="col-qty">Qty</th>
            <th class="col-rate">Rate</th>
            <th class="col-tax">Tax</th>
            <th class="col-total" style="border-radius:0 6px 0 0;">Total</th>
          </tr>
        </thead>
        <tbody>
          ${config.lineItems.map((item, i) => {
            const rate = item.rate ?? item.unit_price ?? 0;
            const taxPct = item.tax_percent ?? 0;
            const lineSubtotal = item.quantity * rate;
            const lineTax = lineSubtotal * (taxPct / 100);
            const lineTotal = item.total ?? item.total_price ?? (lineSubtotal + lineTax);
            const descText = (item.description || '').trim();
            return `
          <tr class="item-row" style="page-break-inside:avoid;">
            <td class="col-sr">${item.sr_no}</td>
            <td class="col-item">${escapeHtml(item.item_name)}</td>
            <td class="col-qty">${item.quantity}</td>
            <td class="col-rate">${formatAmount(rate, config.currency)}</td>
            <td class="col-tax">${taxPct}%<br/><span style="font-size:7.5pt;color:#666;">${formatAmount(lineTax, config.currency)}</span></td>
            <td class="col-total">${formatAmount(lineTotal, config.currency)}</td>
          </tr>${descText ? `
          <tr class="desc-row" style="page-break-inside:avoid;">
            <td></td>
            <td colspan="5" class="item-desc">${escapeHtml(descText)}</td>
          </tr>` : `
          <tr class="desc-row"><td colspan="6" style="padding:0;border-bottom:1px solid var(--border);"></td></tr>`}`;
          }).join('')}
        </tbody>
      </table>
    </div>` : ''}

    <!-- Optional Sections -->
    ${config.deliveryTimeline ? `<div class="section"><div class="section-heading">Delivery Timeline</div><div class="section-body rich-content">${config.deliveryTimeline.includes('<') ? config.deliveryTimeline : formatSectionContent(config.deliveryTimeline)}</div></div>` : ''}
    ${config.warrantyDetails ? `<div class="section"><div class="section-heading">Warranty Details</div><div class="section-body rich-content">${config.warrantyDetails.includes('<') ? config.warrantyDetails : formatSectionContent(config.warrantyDetails)}</div></div>` : ''}
    ${config.installationScope ? `<div class="section"><div class="section-heading">Installation Scope</div><div class="section-body rich-content">${config.installationScope.includes('<') ? config.installationScope : formatSectionContent(config.installationScope)}</div></div>` : ''}

    <!-- Regular Sections -->
    ${regularSections.map(([title, content], idx) => `
      <div class="section">
        <div class="section-heading">${escapeHtml(title)}</div>
        <div class="section-body rich-content">${content.includes('<') ? content : formatSectionContent(content)}</div>
      </div>
    `).join('')}

    <!-- Pricing (hidden for blank/freeform proposals with no pricing data) -->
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
    <div class="pricing-section">
      <div class="section-heading">${pricingKey ? escapeHtml(pricingKey) : 'Pricing Summary'}</div>
      ${hasPricingContent ? `<div class="pricing-details section-body rich-content">${pricingContent!.includes('<') ? pricingContent : formatSectionContent(pricingContent!)}</div>` : ''}
      ${hasTax || discountVal > 0 ? `
      <div style="margin-top:16px;border:1px solid var(--border);border-radius:8px;overflow:hidden;">
        <div style="display:flex;justify-content:space-between;padding:12px 24px;background:var(--bg-subtle);">
          <span style="font-size:10pt;color:var(--text-secondary);">Subtotal</span>
          <span style="font-size:10pt;font-weight:600;">${subtotalStr}</span>
        </div>
        ${discountVal > 0 ? `<div style="display:flex;justify-content:space-between;padding:12px 24px;border-top:1px solid var(--border);">
          <span style="font-size:10pt;color:green;">Discount</span>
          <span style="font-size:10pt;font-weight:600;color:green;">-${discountStr}</span>
        </div>` : ''}
        <div style="display:flex;justify-content:space-between;padding:12px 24px;border-top:1px solid var(--border);">
          <span style="font-size:10pt;color:var(--text-secondary);">${taxLabel}</span>
          <span style="font-size:10pt;font-weight:600;">${taxStr}</span>
        </div>
        <div style="display:flex;justify-content:space-between;padding:16px 24px;border-top:2px solid var(--brand);background:var(--brand);color:white;">
          <span style="font-size:12pt;font-weight:600;">${isInclusive ? 'Total (Inclusive of Tax)' : 'Grand Total'}</span>
          <span style="font-size:18pt;font-weight:800;">${totalStr}</span>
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

    <!-- Terms & Conditions -->
    ${termsContent ? `
    <div class="terms-section">
      <div class="terms-title">${escapeHtml(termsKey || 'Terms & Conditions')}</div>
      <div class="section-body rich-content">${termsContent.includes('<') ? termsContent : formatSectionContent(termsContent)}</div>
    </div>` : ''}

    <!-- Signature Section -->
    <div class="signature-section">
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

    <div class="confidential">
      This proposal is confidential and intended solely for ${escapeHtml(config.clientCompany || config.clientName || 'the recipient')}.
      &copy; ${year} ${escapeHtml(config.companyName)}. All rights reserved.
    </div>
  </div>

  <!-- Page Footer -->
  <div class="page-footer">
    <span class="page-footer-brand">${escapeHtml(config.companyName)}</span>
    <span>${config.companyWebsite ? escapeHtml(config.companyWebsite) : ''}</span>
    <span>Proposal #${config.proposalNumber}</span>
  </div>

</body>
</html>`;
};

export const openProposalPdf = (config: ProposalPdfConfig): void => {
  const html = generateProposalPdfHtml(config);
  const w = window.open('', '_blank');
  if (!w) { alert('Please allow popups to generate the PDF'); return; }
  w.document.write(html);
  w.document.close();
};

export const printProposalPdf = (config: ProposalPdfConfig): void => {
  const html = generateProposalPdfHtml(config);
  const w = window.open('', '_blank');
  if (!w) { alert('Please allow popups to generate the PDF'); return; }
  w.document.write(html);
  w.document.close();
  w.onload = () => w.print();
};
