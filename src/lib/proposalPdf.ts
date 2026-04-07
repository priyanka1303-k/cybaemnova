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
      <div class="cover-logo">
        ${data.companyLogo ? `<img src="${data.companyLogo}" alt="Logo" />` : `<h1>${data.companyName || 'Cybaem Nova'}</h1>`}
      </div>
      <h1 class="cover-title">${data.coverTitle}</h1>
      <div class="cover-client">
        <p>Prepared for</p>
        <h2>${data.clientName}</h2>
        ${data.clientIndustry ? `<p class="industry">${data.clientIndustry}</p>` : ''}
      </div>
      <div class="cover-meta">
        <p>Proposal: ${data.proposalNumber}</p>
        <p>Date: ${formatDate(data.createdAt)}</p>
        <p>Version: ${data.version}</p>
        ${data.validTill ? `<p>Valid Until: ${formatDate(data.validTill)}</p>` : ''}
      </div>
    </div>
  `);

  // Executive Summary
  if (data.executiveSummary) {
    sections.push(`
      <div class="section">
        <h2 class="section-title">Executive Summary</h2>
        <div class="section-content">${data.executiveSummary.replace(/\n/g, '<br/>')}</div>
      </div>
    `);
  }

  // About Company
  if (data.aboutCompany) {
    sections.push(`
      <div class="section">
        <h2 class="section-title">About ${data.companyName || 'Cybaem Nova'}</h2>
        <div class="section-content">${data.aboutCompany.replace(/\n/g, '<br/>')}</div>
      </div>
    `);
  }

  // Scope of Services
  if (data.scopeOfServices) {
    sections.push(`
      <div class="section">
        <h2 class="section-title">Scope of Services</h2>
        <div class="section-content">${data.scopeOfServices.replace(/\n/g, '<br/>')}</div>
      </div>
    `);
  }

  // Deliverables
  if (data.deliverables) {
    sections.push(`
      <div class="section">
        <h2 class="section-title">Deliverables</h2>
        <div class="section-content">${data.deliverables.replace(/\n/g, '<br/>')}</div>
      </div>
    `);
  }

  // Timeline
  if (data.timeline) {
    sections.push(`
      <div class="section">
        <h2 class="section-title">Timeline</h2>
        <div class="section-content">${data.timeline.replace(/\n/g, '<br/>')}</div>
      </div>
    `);
  }

  // Commercials
  sections.push(`
    <div class="section commercials">
      <h2 class="section-title">Investment</h2>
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
        <h2 class="section-title">Why Choose Us</h2>
        <div class="section-content">${data.whyUs}</div>
      </div>
    `);
  }

  // Terms & Next Steps
  if (data.termsAndNextSteps) {
    sections.push(`
      <div class="section">
        <h2 class="section-title">Terms & Next Steps</h2>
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
    @import url('https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@300;400;500;600;700;800&display=swap');
    * {
      margin: 0;
      padding: 0;
      box-sizing: border-box;
    }
    @page {
      size: A4;
      margin: 15mm;
    }
    body {
      font-family: 'Plus Jakarta Sans', -apple-system, 'Segoe UI', sans-serif;
      line-height: 1.7;
      color: #1f2937;
      background: #fff;
      -webkit-print-color-adjust: exact;
      print-color-adjust: exact;
    }
    .cover-page {
      height: 100vh;
      display: flex;
      flex-direction: column;
      justify-content: center;
      align-items: center;
      text-align: center;
      background: linear-gradient(135deg, #1e40af 0%, #3b82f6 100%);
      color: white;
      padding: 60px;
      page-break-after: always;
    }
    .cover-logo { margin-bottom: 60px; }
    .cover-logo img { max-width: 200px; max-height: 80px; }
    .cover-logo h1 { font-size: 28px; letter-spacing: 2px; }
    .cover-title { font-size: 42px; font-weight: 700; margin-bottom: 40px; max-width: 600px; }
    .cover-client { margin-bottom: 60px; }
    .cover-client p { font-size: 14px; text-transform: uppercase; letter-spacing: 2px; opacity: 0.8; margin-bottom: 10px; }
    .cover-client h2 { font-size: 28px; }
    .cover-client .industry { font-size: 16px; opacity: 0.9; text-transform: none; letter-spacing: normal; }
    .cover-meta { margin-top: auto; font-size: 14px; opacity: 0.9; }
    .cover-meta p { margin: 5px 0; }
    .section { padding: 40px 60px; page-break-inside: avoid; }
    .section-title { font-size: 24px; color: #1e40af; margin-bottom: 20px; padding-bottom: 10px; border-bottom: 2px solid #e5e7eb; }
    .section-content { font-size: 15px; color: #374151; line-height: 1.7; }
    .section-content h1, .section-content h2, .section-content h3 { color: #1e3a5f; margin: 16px 0 8px; }
    .section-content h1 { font-size: 20px; } .section-content h2 { font-size: 17px; } .section-content h3 { font-size: 15px; }
    .section-content ul { list-style: disc; padding-left: 24px; margin: 8px 0; }
    .section-content ol { list-style: decimal; padding-left: 24px; margin: 8px 0; }
    .section-content li { margin-bottom: 4px; }
    .section-content blockquote { border-left: 3px solid #93c5fd; padding: 8px 16px; margin: 12px 0; background: #f0f7ff; color: #1e3a5f; }
    .section-content p { margin: 6px 0; }
    .section-content table { width: 100%; border-collapse: collapse; table-layout: fixed; margin: 8px 0; font-size: 12px; }
    .section-content table th, .section-content table td { border: 1px solid #e5e7eb; padding: 4px 8px; text-align: left; word-wrap: break-word; line-height: 1.4; }
    .section-content table th { background: #f9fafb; font-weight: 600; font-size: 11px; text-transform: uppercase; letter-spacing: 0.3px; }
    .commercials { background: #f8fafc; }
    .total-box {
      display: flex;
      justify-content: space-between;
      align-items: center;
      background: linear-gradient(135deg, #1e40af 0%, #3b82f6 100%);
      color: white;
      padding: 30px 40px;
      border-radius: 12px;
      margin-bottom: 20px;
    }
    .total-label { font-size: 18px; font-weight: 500; }
    .total-amount { font-size: 32px; font-weight: 700; }
    .footer { text-align: center; padding: 30px; font-size: 12px; color: #9ca3af; border-top: 1px solid #e5e7eb; }
    @media print {
      .cover-page { height: 100vh; }
      .section { padding: 30px 40px; page-break-inside: avoid; }
      body { -webkit-print-color-adjust: exact !important; print-color-adjust: exact !important; }
    }
  </style>
</head>
<body>
  ${sections.join('\n')}
  <div class="footer">
    <p>This proposal is confidential and intended solely for ${data.clientName}.</p>
    <p>© ${new Date().getFullYear()} ${data.companyName || 'Cybaem Nova'}. All rights reserved.</p>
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
