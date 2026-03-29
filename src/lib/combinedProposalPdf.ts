import { formatDate } from './formatters';

export interface CombinedPdfData {
  // Proposal data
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
  whyUs?: string | null;
  termsAndNextSteps?: string | null;
  
  // Quotation data
  quotationNumber: string;
  lineItems: Array<{
    name: string;
    description?: string;
    quantity: number;
    unit_price: number;
    discount?: number;
    total: number;
  }>;
  subtotal: number;
  discountAmount?: number;
  taxAmount?: number;
  totalAmount: number;
  currency: string;
  validTill?: string | null;
  
  // Common data
  status: string;
  createdAt: string;
  version: number;
  companyName?: string;
  companyLogo?: string;
  termsConditions?: string | null;
  
  // Acceptance section
  includeAcceptance?: boolean;
  acceptanceToken?: string;
}

const getCurrencySymbol = (currency: string): string => {
  const symbols: Record<string, string> = {
    INR: '₹',
    USD: '$',
    EUR: '€',
    GBP: '£',
    AED: 'AED ',
  };
  return symbols[currency] || currency + ' ';
};

const formatAmount = (amount: number, currency: string): string => {
  const symbol = getCurrencySymbol(currency);
  const formatted = new Intl.NumberFormat('en-IN', {
    maximumFractionDigits: 2,
    minimumFractionDigits: 2,
  }).format(amount);
  return `${symbol}${formatted}`;
};

export const generateCombinedPdfHtml = (data: CombinedPdfData): string => {
  const sections: string[] = [];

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
        ${data.contactPerson ? `<p class="contact">${data.contactPerson}</p>` : ''}
      </div>
      <div class="cover-meta">
        <p>Proposal: ${data.proposalNumber}</p>
        <p>Quotation: ${data.quotationNumber}</p>
        <p>Date: ${formatDate(data.createdAt)}</p>
        ${data.validTill ? `<p>Valid Until: ${formatDate(data.validTill)}</p>` : ''}
      </div>
    </div>
  `);

  // Table of Contents
  sections.push(`
    <div class="section toc">
      <h2 class="section-title">Contents</h2>
      <div class="toc-list">
        <div class="toc-item"><span>1.</span> Executive Summary</div>
        <div class="toc-item"><span>2.</span> About ${data.companyName || 'Us'}</div>
        <div class="toc-item"><span>3.</span> Scope of Services</div>
        ${data.timeline ? '<div class="toc-item"><span>4.</span> Timeline & Deliverables</div>' : ''}
        <div class="toc-item"><span>5.</span> Commercial Proposal</div>
        ${data.whyUs ? '<div class="toc-item"><span>6.</span> Why Choose Us</div>' : ''}
        <div class="toc-item"><span>7.</span> Terms & Conditions</div>
        ${data.includeAcceptance ? '<div class="toc-item"><span>8.</span> Acceptance</div>' : ''}
      </div>
    </div>
  `);

  // Executive Summary
  if (data.executiveSummary) {
    sections.push(`
      <div class="section">
        <h2 class="section-title">1. Executive Summary</h2>
        <div class="section-content">${data.executiveSummary.replace(/\n/g, '<br/>')}</div>
      </div>
    `);
  }

  // About Company
  if (data.aboutCompany) {
    sections.push(`
      <div class="section">
        <h2 class="section-title">2. About ${data.companyName || 'Us'}</h2>
        <div class="section-content">${data.aboutCompany.replace(/\n/g, '<br/>')}</div>
      </div>
    `);
  }

  // Scope of Services
  if (data.scopeOfServices) {
    sections.push(`
      <div class="section">
        <h2 class="section-title">3. Scope of Services</h2>
        <div class="section-content">${data.scopeOfServices.replace(/\n/g, '<br/>')}</div>
      </div>
    `);
  }

  // Timeline & Deliverables
  if (data.timeline || data.deliverables) {
    sections.push(`
      <div class="section">
        <h2 class="section-title">4. Timeline & Deliverables</h2>
        ${data.timeline ? `<div class="section-content">${data.timeline.replace(/\n/g, '<br/>')}</div>` : ''}
        ${data.deliverables ? `<div class="section-content mt-4">${data.deliverables.replace(/\n/g, '<br/>')}</div>` : ''}
      </div>
    `);
  }

  // Commercial Proposal (Quotation Section)
  const lineItemsHtml = data.lineItems.map((item, index) => `
    <tr>
      <td>${index + 1}</td>
      <td>
        <strong>${item.name}</strong>
        ${item.description ? `<br/><span class="item-desc">${item.description}</span>` : ''}
      </td>
      <td class="text-center">${item.quantity}</td>
      <td class="text-right">${formatAmount(item.unit_price, data.currency)}</td>
      <td class="text-center">${item.discount ? `${item.discount}%` : '-'}</td>
      <td class="text-right">${formatAmount(item.total, data.currency)}</td>
    </tr>
  `).join('');

  sections.push(`
    <div class="section commercials">
      <h2 class="section-title">5. Commercial Proposal</h2>
      <table class="items-table">
        <thead>
          <tr>
            <th width="5%">#</th>
            <th width="40%">Description</th>
            <th width="10%" class="text-center">Qty</th>
            <th width="18%" class="text-right">Unit Price</th>
            <th width="9%" class="text-center">Disc.</th>
            <th width="18%" class="text-right">Amount</th>
          </tr>
        </thead>
        <tbody>
          ${lineItemsHtml}
        </tbody>
      </table>
      
      <div class="totals-section">
        <div class="totals-row">
          <span>Subtotal</span>
          <span>${formatAmount(data.subtotal, data.currency)}</span>
        </div>
        ${data.discountAmount && data.discountAmount > 0 ? `
          <div class="totals-row discount">
            <span>Discount</span>
            <span>-${formatAmount(data.discountAmount, data.currency)}</span>
          </div>
        ` : ''}
        ${data.taxAmount && data.taxAmount > 0 ? `
          <div class="totals-row">
            <span>Tax</span>
            <span>${formatAmount(data.taxAmount, data.currency)}</span>
          </div>
        ` : ''}
        <div class="totals-row grand-total">
          <span>Grand Total</span>
          <span>${formatAmount(data.totalAmount, data.currency)}</span>
        </div>
      </div>
      
      <div class="validity-note">
        ${data.validTill ? `<p>This quotation is valid until <strong>${formatDate(data.validTill)}</strong></p>` : ''}
        <p>Currency: <strong>${data.currency}</strong></p>
      </div>
    </div>
  `);

  // Why Us
  if (data.whyUs) {
    sections.push(`
      <div class="section">
        <h2 class="section-title">6. Why Choose ${data.companyName || 'Us'}</h2>
        <div class="section-content">${data.whyUs}</div>
      </div>
    `);
  }

  // Terms & Conditions
  if (data.termsConditions || data.termsAndNextSteps) {
    sections.push(`
      <div class="section terms">
        <h2 class="section-title">7. Terms & Conditions</h2>
        <div class="section-content">${data.termsConditions || data.termsAndNextSteps || ''}</div>
      </div>
    `);
  }

  // Acceptance Page
  if (data.includeAcceptance) {
    sections.push(`
      <div class="section acceptance-page">
        <h2 class="section-title">8. Acceptance</h2>
        <div class="acceptance-box">
          <p>I/We hereby accept this proposal and quotation as presented.</p>
          <div class="signature-grid">
            <div class="signature-block">
              <div class="signature-line"></div>
              <p>Authorized Signature</p>
            </div>
            <div class="signature-block">
              <div class="signature-line"></div>
              <p>Name & Title</p>
            </div>
            <div class="signature-block">
              <div class="signature-line"></div>
              <p>Date</p>
            </div>
            <div class="signature-block">
              <div class="signature-line"></div>
              <p>Company Stamp</p>
            </div>
          </div>
          <p class="acceptance-note">
            Please sign and return this document to confirm acceptance, 
            or use the online acceptance link provided in your email.
          </p>
        </div>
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
    * { margin: 0; padding: 0; box-sizing: border-box; }
    body {
      font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif;
      line-height: 1.6;
      color: #1f2937;
      background: #fff;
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
    .cover-title { font-size: 38px; font-weight: 700; margin-bottom: 40px; max-width: 600px; }
    .cover-client { margin-bottom: 60px; }
    .cover-client p { font-size: 14px; text-transform: uppercase; letter-spacing: 2px; opacity: 0.8; margin-bottom: 10px; }
    .cover-client h2 { font-size: 28px; }
    .cover-client .industry, .cover-client .contact { font-size: 16px; opacity: 0.9; text-transform: none; letter-spacing: normal; }
    .cover-meta { margin-top: auto; font-size: 14px; opacity: 0.9; }
    .cover-meta p { margin: 5px 0; }
    
    .section { padding: 40px 60px; page-break-inside: avoid; }
    .section-title { font-size: 22px; color: #1e40af; margin-bottom: 20px; padding-bottom: 10px; border-bottom: 2px solid #e5e7eb; }
    .section-content { font-size: 14px; color: #374151; line-height: 1.7; }
    .section-content h1, .section-content h2, .section-content h3 { color: #1e3a5f; margin: 16px 0 8px; }
    .section-content h1 { font-size: 19px; } .section-content h2 { font-size: 16px; } .section-content h3 { font-size: 14px; }
    .section-content ul { list-style: disc; padding-left: 24px; margin: 8px 0; }
    .section-content ol { list-style: decimal; padding-left: 24px; margin: 8px 0; }
    .section-content li { margin-bottom: 4px; }
    .section-content blockquote { border-left: 3px solid #93c5fd; padding: 8px 16px; margin: 12px 0; background: #f0f7ff; color: #1e3a5f; }
    .section-content p { margin: 6px 0; }
    
    .toc { background: #f8fafc; }
    .toc-list { margin-top: 20px; }
    .toc-item { padding: 10px 0; border-bottom: 1px dashed #e5e7eb; font-size: 14px; }
    .toc-item span { font-weight: 600; margin-right: 10px; color: #1e40af; }
    
    .commercials { background: #f8fafc; }
    .items-table { width: 100%; border-collapse: collapse; margin-bottom: 30px; font-size: 13px; }
    .items-table th { background: #1e40af; color: white; padding: 12px 10px; text-align: left; font-weight: 500; }
    .items-table td { padding: 12px 10px; border-bottom: 1px solid #e5e7eb; vertical-align: top; }
    .items-table .text-center { text-align: center; }
    .items-table .text-right { text-align: right; }
    .item-desc { font-size: 12px; color: #6b7280; }
    
    .totals-section { width: 300px; margin-left: auto; }
    .totals-row { display: flex; justify-content: space-between; padding: 8px 0; border-bottom: 1px solid #e5e7eb; }
    .totals-row.discount span:last-child { color: #16a34a; }
    .totals-row.grand-total { background: linear-gradient(135deg, #1e40af 0%, #3b82f6 100%); color: white; padding: 15px; margin-top: 10px; font-size: 18px; font-weight: 700; border-radius: 8px; }
    
    .validity-note { margin-top: 30px; padding: 15px; background: #fff; border-radius: 8px; font-size: 13px; color: #6b7280; }
    
    .terms { font-size: 12px; color: #6b7280; }
    .terms .section-content h1, .terms .section-content h2, .terms .section-content h3 { color: #1e3a5f; margin: 12px 0 6px; }
    .terms .section-content h1 { font-size: 18px; } .terms .section-content h2 { font-size: 15px; } .terms .section-content h3 { font-size: 13px; }
    .terms .section-content ul { list-style: disc; padding-left: 24px; margin: 8px 0; }
    .terms .section-content ol { list-style: decimal; padding-left: 24px; margin: 8px 0; }
    .terms .section-content li { margin-bottom: 4px; }
    .terms .section-content blockquote { border-left: 3px solid #93c5fd; padding: 8px 16px; margin: 12px 0; background: #f0f7ff; }
    .terms .section-content p { margin: 6px 0; }
    .terms .section-content table { width: 100%; border-collapse: collapse; margin: 8px 0; }
    .terms .section-content table th, .terms .section-content table td { border: 1px solid #e5e7eb; padding: 8px 12px; text-align: left; }
    .terms .section-content table th { background: #f9fafb; font-weight: 600; }
    
    .acceptance-page { page-break-before: always; }
    .acceptance-box { border: 2px solid #1e40af; border-radius: 12px; padding: 40px; text-align: center; }
    .acceptance-box > p:first-child { font-size: 16px; margin-bottom: 30px; }
    .signature-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 40px; margin: 40px 0; }
    .signature-block { text-align: center; }
    .signature-line { border-bottom: 1px solid #374151; height: 60px; margin-bottom: 10px; }
    .signature-block p { font-size: 12px; color: #6b7280; }
    .acceptance-note { font-size: 12px; color: #6b7280; margin-top: 20px; }
    
    .footer { text-align: center; padding: 30px; font-size: 12px; color: #9ca3af; border-top: 1px solid #e5e7eb; }
    
    .mt-4 { margin-top: 20px; }
    
    @media print {
      .cover-page { height: 100vh; }
      .section { padding: 30px 40px; }
    }
  </style>
</head>
<body>
  ${sections.join('\n')}
  <div class="footer">
    <p>This document is confidential and intended solely for ${data.clientName}.</p>
    <p>© ${new Date().getFullYear()} ${data.companyName || 'Cybaem Nova'}. All rights reserved.</p>
  </div>
</body>
</html>
`;
};

export const downloadCombinedPdf = (data: CombinedPdfData): void => {
  const html = generateCombinedPdfHtml(data);
  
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

export const openCombinedPreview = (data: CombinedPdfData): void => {
  const html = generateCombinedPdfHtml(data);
  
  const previewWindow = window.open('', '_blank');
  if (!previewWindow) {
    alert('Please allow popups to preview');
    return;
  }
  
  previewWindow.document.write(html);
  previewWindow.document.close();
};
