import { formatDate } from './formatters';

export interface QuotationPdfData {
  quotationNumber: string;
  title?: string;
  subject?: string;
  createdAt: string;
  validTill?: string;
  status: string;
  
  // Company info
  companyName: string;
  companyLogo?: string;
  companyAddress?: string;
  companyGst?: string;
  
  // Client info
  businessName: string;
  contactPerson?: string;
  contactEmail?: string;
  contactPhone?: string;
  clientAddress?: string;
  clientCountry?: string;
  clientGst?: string;
  
  // Pricing
  services: string[];
  lineItems: Array<{
    description: string;
    quantity: number;
    unit_price: number;
    total: number;
  }>;
  subtotal: number;
  discountPercent?: number;
  discountAmount: number;
  taxPercent?: number;
  taxType?: string;
  taxAmount: number;
  totalAmount: number;
  currency: string;
  
  // Notes
  clientNotes?: string;
  termsConditions?: string;
}

export const getCurrencySymbol = (currency: string): string => {
  const symbols: Record<string, string> = {
    INR: '₹',
    USD: '$',
    EUR: '€',
    GBP: '£',
    AED: 'AED',
  };
  return symbols[currency] || currency;
};

export const formatCurrencyWithSymbol = (amount: number, currency: string): string => {
  const symbol = getCurrencySymbol(currency);
  const formatted = new Intl.NumberFormat('en-IN', {
    maximumFractionDigits: 2,
  }).format(amount);
  return `${symbol}${formatted}`;
};

export const generateQuotationHtml = (data: QuotationPdfData): string => {
  const lineItemsHtml = data.lineItems.map((item, index) => `
    <tr>
      <td style="padding: 14px 12px; border-bottom: 1px solid #e5e7eb; color: #374151;">${index + 1}</td>
      <td style="padding: 14px 12px; border-bottom: 1px solid #e5e7eb; color: #1f2937;">${item.description}</td>
      <td style="padding: 14px 12px; border-bottom: 1px solid #e5e7eb; text-align: center; color: #374151;">${item.quantity}</td>
      <td style="padding: 14px 12px; border-bottom: 1px solid #e5e7eb; text-align: right; color: #374151;">${formatCurrencyWithSymbol(item.unit_price, data.currency)}</td>
      <td style="padding: 14px 12px; border-bottom: 1px solid #e5e7eb; text-align: right; font-weight: 600; color: #1f2937;">${formatCurrencyWithSymbol(item.total, data.currency)}</td>
    </tr>
  `).join('');

  return `
<!DOCTYPE html>
<html>
<head>
  <meta charset="UTF-8">
  <title>Quotation ${data.quotationNumber}</title>
  <style>
    body {
      font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif;
      line-height: 1.6;
      color: #1f2937;
      max-width: 800px;
      margin: 0 auto;
      padding: 40px;
      background: #ffffff;
    }
    .header {
      display: flex;
      justify-content: space-between;
      align-items: flex-start;
      margin-bottom: 40px;
      padding-bottom: 20px;
      border-bottom: 2px solid #e5e7eb;
    }
    .company-info {
      flex: 1;
    }
    .company-logo {
      max-width: 150px;
      max-height: 60px;
    }
    .quotation-title {
      text-align: right;
    }
    .quotation-number {
      font-size: 24px;
      font-weight: bold;
      color: #1e40af;
    }
    .status-badge {
      display: inline-block;
      padding: 4px 12px;
      border-radius: 20px;
      font-size: 12px;
      font-weight: 600;
      text-transform: uppercase;
      background: #dbeafe;
      color: #1e40af;
    }
    .client-section {
      background: #f9fafb;
      padding: 20px;
      border-radius: 8px;
      margin-bottom: 30px;
    }
    .section-title {
      font-size: 14px;
      font-weight: 600;
      color: #6b7280;
      text-transform: uppercase;
      margin-bottom: 10px;
    }
    table {
      width: 100%;
      border-collapse: collapse;
      margin-bottom: 30px;
    }
    th {
      background: #f3f4f6;
      padding: 12px;
      text-align: left;
      font-weight: 600;
      font-size: 14px;
    }
    .totals {
      margin-top: 30px;
      text-align: right;
    }
    .total-row {
      display: flex;
      justify-content: flex-end;
      padding: 8px 0;
    }
    .total-label {
      width: 150px;
      text-align: right;
      margin-right: 20px;
    }
    .total-value {
      width: 120px;
      text-align: right;
      font-weight: 500;
    }
    .grand-total {
      font-size: 18px;
      font-weight: bold;
      color: #1e40af;
      border-top: 2px solid #e5e7eb;
      padding-top: 12px;
      margin-top: 8px;
    }
    .notes-section {
      margin-top: 40px;
      padding-top: 20px;
      border-top: 1px solid #e5e7eb;
    }
    .terms-section {
      margin-top: 30px;
      padding: 20px;
      background: #f9fafb;
      border-radius: 8px;
      font-size: 13px;
      color: #6b7280;
    }
    .footer {
      margin-top: 50px;
      text-align: center;
      font-size: 12px;
      color: #9ca3af;
    }
    @media print {
      body { padding: 20px; }
    }
  </style>
</head>
<body>
  <div class="header">
    <div class="company-info">
      ${data.companyLogo ? `<img src="${data.companyLogo}" alt="Logo" class="company-logo" />` : ''}
      <h2 style="margin: 10px 0 5px;">${data.companyName}</h2>
      ${data.companyAddress ? `<p style="margin: 0; font-size: 14px; color: #6b7280;">${data.companyAddress}</p>` : ''}
      ${data.companyGst ? `<p style="margin: 5px 0; font-size: 14px;"><strong>GST:</strong> ${data.companyGst}</p>` : ''}
    </div>
    <div class="quotation-title">
      <div class="quotation-number">${data.quotationNumber}</div>
      ${data.title ? `<p style="margin: 5px 0; font-size: 16px;">${data.title}</p>` : ''}
      <p style="margin: 5px 0; font-size: 14px; color: #6b7280;">Date: ${formatDate(data.createdAt)}</p>
      ${data.validTill ? `<p style="margin: 5px 0; font-size: 14px; color: #6b7280;">Valid Till: ${formatDate(data.validTill)}</p>` : ''}
      <span class="status-badge">${data.status}</span>
    </div>
  </div>

  <div class="client-section">
    <div class="section-title">Bill To</div>
    <h3 style="margin: 0 0 5px;">${data.businessName}</h3>
    ${data.contactPerson ? `<p style="margin: 0;">${data.contactPerson}</p>` : ''}
    ${data.contactEmail ? `<p style="margin: 0; color: #6b7280;">${data.contactEmail}</p>` : ''}
    ${data.contactPhone ? `<p style="margin: 0; color: #6b7280;">${data.contactPhone}</p>` : ''}
    ${data.clientGst ? `<p style="margin: 5px 0;"><strong>GST:</strong> ${data.clientGst}</p>` : ''}
  </div>

  ${data.lineItems.length > 0 ? `
  <table>
    <thead>
      <tr>
        <th style="width: 40px;">#</th>
        <th>Description</th>
        <th style="text-align: center; width: 80px;">Qty</th>
        <th style="text-align: right; width: 120px;">Unit Price</th>
        <th style="text-align: right; width: 120px;">Total</th>
      </tr>
    </thead>
    <tbody>
      ${lineItemsHtml}
    </tbody>
  </table>
  ` : ''}

  <div class="totals">
    <div class="total-row">
      <span class="total-label">Subtotal:</span>
      <span class="total-value">${formatCurrencyWithSymbol(data.subtotal, data.currency)}</span>
    </div>
    ${data.discountAmount > 0 ? `
    <div class="total-row" style="color: #16a34a;">
      <span class="total-label">Discount:</span>
      <span class="total-value">-${formatCurrencyWithSymbol(data.discountAmount, data.currency)}</span>
    </div>
    ` : ''}
    ${data.taxAmount > 0 ? `
    <div class="total-row">
      <span class="total-label">Tax (GST):</span>
      <span class="total-value">${formatCurrencyWithSymbol(data.taxAmount, data.currency)}</span>
    </div>
    ` : ''}
    <div class="total-row grand-total">
      <span class="total-label">Total:</span>
      <span class="total-value">${formatCurrencyWithSymbol(data.totalAmount, data.currency)}</span>
    </div>
  </div>

  ${data.clientNotes ? `
  <div class="notes-section">
    <div class="section-title">Notes</div>
    <p style="margin: 0;">${data.clientNotes}</p>
  </div>
  ` : ''}

  ${data.termsConditions ? `
  <div class="terms-section">
    <div class="section-title" style="margin-bottom: 10px;">Terms & Conditions</div>
    <p style="margin: 0; white-space: pre-line;">${data.termsConditions}</p>
  </div>
  ` : ''}

  <div class="footer">
    <p>Thank you for your business!</p>
    <p>This is a computer-generated document and does not require a signature.</p>
  </div>
</body>
</html>
`;
};

export const downloadQuotationPdf = (data: QuotationPdfData): void => {
  const html = generateQuotationHtml(data);
  
  // Create a new window with the HTML content
  const printWindow = window.open('', '_blank');
  if (!printWindow) {
    alert('Please allow popups to download the PDF');
    return;
  }
  
  printWindow.document.write(html);
  printWindow.document.close();
  
  // Wait for content to load then trigger print
  printWindow.onload = () => {
    printWindow.print();
  };
};

export const openQuotationPreview = (data: QuotationPdfData): void => {
  const html = generateQuotationHtml(data);
  
  const previewWindow = window.open('', '_blank');
  if (!previewWindow) {
    alert('Please allow popups to preview the quotation');
    return;
  }
  
  previewWindow.document.write(html);
  previewWindow.document.close();
};
