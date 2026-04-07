import { formatCurrency, formatDate } from './formatters';

export interface ProposalPdfData {
  proposalNumber: string;
  coverTitle: string;
  clientName: string;
  clientIndustry?: string | null;
  contactPerson?: string | null;
  contactEmail?: string | null;
  executiveSummary?: string | null;
  aboutCompany?: string | null;
  scopeOfServices?: string | null;
  deliverables?: string | null;
  timeline?: string | null;
  commercialsSummary?: string | null;
  whyUs?: string | null;
  termsAndNextSteps?: string | null;
  totalAmount: number;
  currency: string;
  validTill?: string | null;
  status: string;
  createdAt: string;
  version: number;
  companyName?: string;
  companyLogo?: string;
}

const getCurrencySymbol = (currency: string): string => {
  const symbols: Record<string, string> = {
    INR: '₹',
    USD: '$',
    EUR: '€',
    GBP: '£',
    AED: 'AED',
  };
  return symbols[currency] || currency;
};

const formatAmount = (amount: number, currency: string): string => {
  const symbol = getCurrencySymbol(currency);
  const formatted = new Intl.NumberFormat('en-IN', {
    maximumFractionDigits: 2,
  }).format(amount);
  return `${symbol}${formatted}`;
};

export const generateProposalHtml = (data: ProposalPdfData): string => {
  const sections = [];

  // Cover Page
  sections.push(`
    <div class="cover-page">
      <div class="cover-top">
        <div class="cover-logo">
          ${data.companyLogo ? `<img src="${data.companyLogo}" alt="Logo" />` : `<span class="logo-text">${data.companyName || 'Cybaem Nova'}</span>`}
        </div>
      </div>
      <div class="cover-center">
        <div class="cover-label">PROPOSAL</div>
        <h1 class="cover-title">${data.coverTitle}</h1>
        <div class="cover-divider"></div>
        <div class="cover-client">
          <span class="prepared-for">Prepared for</span>
          <h2>${data.clientName}</h2>
          ${data.clientIndustry ? `<p class="industry">${data.clientIndustry}</p>` : ''}
        </div>
      </div>
      <div class="cover-bottom">
        <div class="cover-meta-row">
          <div class="meta-item"><span class="meta-label">Ref</span><span class="meta-value">${data.proposalNumber}</span></div>
          <div class="meta-item"><span class="meta-label">Date</span><span class="meta-value">${formatDate(data.createdAt)}</span></div>
          <div class="meta-item"><span class="meta-label">Version</span><span class="meta-value">${data.version}</span></div>
          ${data.validTill ? `<div class="meta-item"><span class="meta-label">Valid Until</span><span class="meta-value">${formatDate(data.validTill)}</span></div>` : ''}
        </div>
      </div>
    </div>
  `);

  // Executive Summary
  if (data.executiveSummary) {
    sections.push(`
      <div class="section">
        <h2 class="section-title"><span class="title-accent"></span>Executive Summary</h2>
        <div class="section-content">${data.executiveSummary.replace(/\n/g, '<br/>')}</div>
      </div>
    `);
  }

  // About Company
  if (data.aboutCompany) {
    sections.push(`
      <div class="section">
        <h2 class="section-title"><span class="title-accent"></span>About ${data.companyName || 'Cybaem Nova'}</h2>
        <div class="section-content">${data.aboutCompany.replace(/\n/g, '<br/>')}</div>
      </div>
    `);
  }

  // Scope of Services
  if (data.scopeOfServices) {
    sections.push(`
      <div class="section">
        <h2 class="section-title"><span class="title-accent"></span>Scope of Services</h2>
        <div class="section-content">${data.scopeOfServices.replace(/\n/g, '<br/>')}</div>
      </div>
    `);
  }

  // Deliverables
  if (data.deliverables) {
    sections.push(`
      <div class="section">
        <h2 class="section-title"><span class="title-accent"></span>Deliverables</h2>
        <div class="section-content">${data.deliverables.replace(/\n/g, '<br/>')}</div>
      </div>
    `);
  }

  // Timeline
  if (data.timeline) {
    sections.push(`
      <div class="section">
        <h2 class="section-title"><span class="title-accent"></span>Timeline</h2>
        <div class="section-content">${data.timeline.replace(/\n/g, '<br/>')}</div>
      </div>
    `);
  }

  // Commercials
  sections.push(`
    <div class="section">
      <h2 class="section-title"><span class="title-accent"></span>Investment</h2>
      <div class="total-box">
        <span class="total-label">Total Investment</span>
        <span class="total-amount">${formatAmount(data.totalAmount, data.currency)}</span>
      </div>
      ${data.commercialsSummary ? `<div class="section-content">${data.commercialsSummary.replace(/\n/g, '<br/>')}</div>` : ''}
    </div>
  `);

  // Why Us
  if (data.whyUs) {
    sections.push(`
      <div class="section">
        <h2 class="section-title"><span class="title-accent"></span>Why Choose Us</h2>
        <div class="section-content">${data.whyUs}</div>
      </div>
    `);
  }

  // Terms & Next Steps
  if (data.termsAndNextSteps) {
    sections.push(`
      <div class="section">
        <h2 class="section-title"><span class="title-accent"></span>Terms & Next Steps</h2>
        <div class="section-content">${data.termsAndNextSteps}</div>
      </div>
    `);
  }

  return `
<!DOCTYPE html>
<html>
<head>
  <meta charset="UTF-8">
  <title>${data.proposalNumber} - ${data.clientName}</title>
  <style>
    @import url('https://fonts.googleapis.com/css2?family=Inter:wght@300;400;500;600;700&display=swap');

    *, *::before, *::after {
      margin: 0;
      padding: 0;
      box-sizing: border-box;
    }

    @page {
      size: A4;
      margin: 20mm 22mm;
    }

    body {
      font-family: 'Inter', -apple-system, 'Segoe UI', Roboto, sans-serif;
      font-size: 13px;
      line-height: 1.6;
      color: #1a1a2e;
      background: #fff;
      -webkit-print-color-adjust: exact;
      print-color-adjust: exact;
    }

    /* ── Cover Page ── */
    .cover-page {
      height: 100vh;
      display: flex;
      flex-direction: column;
      background: #0f172a;
      color: #fff;
      padding: 0;
      page-break-after: always;
      position: relative;
      overflow: hidden;
    }
    .cover-page::before {
      content: '';
      position: absolute;
      top: -30%;
      right: -20%;
      width: 70%;
      height: 80%;
      background: radial-gradient(ellipse, rgba(59,130,246,0.15) 0%, transparent 70%);
      pointer-events: none;
    }
    .cover-top {
      padding: 48px 56px 0;
    }
    .cover-logo img {
      max-width: 160px;
      max-height: 56px;
      display: block;
    }
    .logo-text {
      font-size: 22px;
      font-weight: 700;
      letter-spacing: 1px;
      color: #fff;
    }
    .cover-center {
      flex: 1;
      display: flex;
      flex-direction: column;
      justify-content: center;
      padding: 0 56px;
    }
    .cover-label {
      font-size: 11px;
      font-weight: 600;
      letter-spacing: 4px;
      text-transform: uppercase;
      color: #60a5fa;
      margin-bottom: 16px;
    }
    .cover-title {
      font-size: 36px;
      font-weight: 700;
      line-height: 1.2;
      margin-bottom: 24px;
      max-width: 520px;
    }
    .cover-divider {
      width: 48px;
      height: 3px;
      background: #3b82f6;
      margin-bottom: 28px;
    }
    .cover-client {}
    .prepared-for {
      font-size: 11px;
      text-transform: uppercase;
      letter-spacing: 2px;
      color: rgba(255,255,255,0.5);
      display: block;
      margin-bottom: 6px;
    }
    .cover-client h2 {
      font-size: 22px;
      font-weight: 600;
      margin-bottom: 4px;
    }
    .cover-client .industry {
      font-size: 14px;
      color: rgba(255,255,255,0.6);
    }
    .cover-bottom {
      padding: 0 56px 48px;
    }
    .cover-meta-row {
      display: flex;
      gap: 32px;
      border-top: 1px solid rgba(255,255,255,0.1);
      padding-top: 20px;
    }
    .meta-item {
      display: flex;
      flex-direction: column;
      gap: 2px;
    }
    .meta-label {
      font-size: 10px;
      text-transform: uppercase;
      letter-spacing: 1.5px;
      color: rgba(255,255,255,0.4);
    }
    .meta-value {
      font-size: 13px;
      font-weight: 500;
      color: rgba(255,255,255,0.9);
    }

    /* ── Sections ── */
    .section {
      padding: 24px 0;
      page-break-inside: avoid;
    }
    .section + .section {
      border-top: 1px solid #f1f5f9;
    }
    .section-title {
      font-size: 18px;
      font-weight: 700;
      color: #0f172a;
      margin-bottom: 14px;
      display: flex;
      align-items: center;
      gap: 10px;
    }
    .title-accent {
      display: inline-block;
      width: 4px;
      height: 20px;
      background: #3b82f6;
      border-radius: 2px;
      flex-shrink: 0;
    }

    /* ── Content Typography ── */
    .section-content {
      font-size: 13px;
      color: #334155;
      line-height: 1.65;
    }
    .section-content h1 { font-size: 16px; font-weight: 700; color: #0f172a; margin: 14px 0 6px; }
    .section-content h2 { font-size: 14px; font-weight: 600; color: #0f172a; margin: 12px 0 6px; }
    .section-content h3 { font-size: 13px; font-weight: 600; color: #1e293b; margin: 10px 0 4px; }
    .section-content p { margin: 4px 0; }
    .section-content ul { list-style: disc; padding-left: 20px; margin: 6px 0; }
    .section-content ol { list-style: decimal; padding-left: 20px; margin: 6px 0; }
    .section-content li { margin-bottom: 2px; }
    .section-content blockquote {
      border-left: 3px solid #3b82f6;
      padding: 8px 14px;
      margin: 10px 0;
      background: #f8fafc;
      color: #1e293b;
      font-style: italic;
    }
    .section-content strong { font-weight: 600; color: #0f172a; }

    /* ── Tables ── */
    .section-content table {
      width: 100%;
      border-collapse: collapse;
      margin: 6px 0;
      font-size: 11px;
    }
    .section-content table th,
    .section-content table td {
      border: 1px solid #e2e8f0;
      padding: 3px 6px;
      text-align: left;
      line-height: 1.3;
      word-wrap: break-word;
      vertical-align: top;
    }
    .section-content table th {
      background: #f1f5f9;
      font-weight: 600;
      font-size: 10px;
      text-transform: uppercase;
      letter-spacing: 0.3px;
      color: #475569;
      padding: 4px 6px;
    }
    .section-content table tr:nth-child(even) td {
      background: #fafbfc;
    }

    /* ── Investment Box ── */
    .total-box {
      display: flex;
      justify-content: space-between;
      align-items: center;
      background: #0f172a;
      color: #fff;
      padding: 20px 28px;
      border-radius: 8px;
      margin-bottom: 14px;
    }
    .total-label { font-size: 14px; font-weight: 500; }
    .total-amount { font-size: 26px; font-weight: 700; letter-spacing: -0.5px; }

    /* ── Footer ── */
    .footer {
      text-align: center;
      padding: 20px 0 0;
      margin-top: 16px;
      font-size: 11px;
      color: #94a3b8;
      border-top: 1px solid #e2e8f0;
    }
    .footer p { margin: 2px 0; }

    /* ── Print Overrides ── */
    @media print {
      body { -webkit-print-color-adjust: exact !important; print-color-adjust: exact !important; }
      .cover-page { height: 100vh; }
      .section { page-break-inside: avoid; }
    }
  </style>
</head>
<body>
  ${sections.join('\n')}
  <div class="footer">
    <p>This proposal is confidential and intended solely for ${data.clientName}.</p>
    <p>&copy; ${new Date().getFullYear()} ${data.companyName || 'Cybaem Nova'}. All rights reserved.</p>
  </div>
</body>
</html>
`;
};

export const downloadProposalPdf = (data: ProposalPdfData): void => {
  const html = generateProposalHtml(data);
  
  const printWindow = window.open('', '_blank');
  if (!printWindow) {
    alert('Please allow popups to download the PDF');
    return;
  }
  
  printWindow.document.write(html);
  printWindow.document.close();
  
  printWindow.onload = () => {
    printWindow.print();
  };
};

export const openProposalPreview = (data: ProposalPdfData): void => {
  const html = generateProposalHtml(data);
  
  const previewWindow = window.open('', '_blank');
  if (!previewWindow) {
    alert('Please allow popups to preview the proposal');
    return;
  }
  
  previewWindow.document.write(html);
  previewWindow.document.close();
};
