export interface POPdfItem {
  name: string;
  description?: string;
  quantity: number;
  unit_price: number;
  total: number;
}

export interface POPdfData {
  poNumber: string;
  poDate: string;
  deliveryDate?: string;
  paymentTerms?: string;
  notes?: string;
  status?: string;

  // Company
  companyName: string;
  companyLogo?: string;
  companyAddress?: string;
  companyEmail?: string;
  companyPhone?: string;
  companyWebsite?: string;
  companyGst?: string;
  brandColor?: string;

  // Vendor
  vendorName: string;
  vendorAddress?: string;
  vendorCity?: string;
  vendorCountry?: string;
  vendorEmail?: string;
  vendorPhone?: string;
  vendorGst?: string;
  vendorContactPerson?: string;

  // Items
  items: POPdfItem[];
  subtotal: number;
  taxAmount: number;
  discountAmount: number;
  grandTotal: number;
  currency?: string;

  // Signatory
  signatoryName?: string;
  signatoryDesignation?: string;
  approvedBy?: string;
  approvedAt?: string;
}

const esc = (str: string) =>
  str.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

const fmtCurrency = (amt: number, currency = 'INR') => {
  return new Intl.NumberFormat('en-IN', { style: 'currency', currency, minimumFractionDigits: 2 }).format(amt);
};

export const generatePurchaseOrderHtml = (data: POPdfData): string => {
  const accent = data.brandColor || '#1e40af';
  const cur = data.currency || 'INR';

  const itemRows = data.items.map((item, i) => `
    <tr>
      <td style="padding:10px 14px;border-bottom:1px solid #e5e7eb;text-align:center;font-size:12px;color:#666;">${i + 1}</td>
      <td style="padding:10px 14px;border-bottom:1px solid #e5e7eb;">
        <div style="font-size:13px;font-weight:600;color:#1f2937;">${esc(item.name)}</div>
        ${item.description ? `<div style="font-size:11px;color:#6b7280;margin-top:2px;">${esc(item.description)}</div>` : ''}
      </td>
      <td style="padding:10px 14px;border-bottom:1px solid #e5e7eb;text-align:center;font-size:13px;">${item.quantity}</td>
      <td style="padding:10px 14px;border-bottom:1px solid #e5e7eb;text-align:right;font-size:13px;">${fmtCurrency(item.unit_price, cur)}</td>
      <td style="padding:10px 14px;border-bottom:1px solid #e5e7eb;text-align:right;font-size:13px;font-weight:600;">${fmtCurrency(item.total, cur)}</td>
    </tr>
  `).join('');

  return `<!DOCTYPE html>
<html>
<head>
<meta charset="UTF-8">
<title>Purchase Order — ${esc(data.poNumber)}</title>
<style>
  @page { size: A4; margin: 0; }
  * { box-sizing: border-box; margin: 0; padding: 0; }
  body {
    font-family: 'Segoe UI', Arial, Helvetica, sans-serif;
    margin: 0; padding: 0; color: #333; background: #fff;
    width: 210mm; min-height: 297mm; margin: 0 auto; position: relative;
  }
  .page-wrap { padding: 36px 44px 80px; min-height: 297mm; position: relative; }
  @media print { body { width: 100%; margin: 0; } }
</style>
</head>
<body>
<div class="page-wrap">

  <!-- HEADER -->
  <div style="display:flex;justify-content:space-between;align-items:flex-start;padding-bottom:16px;border-bottom:3px solid ${accent};">
    <div style="display:flex;align-items:center;gap:12px;">
      ${data.companyLogo ? `<img src="${data.companyLogo}" style="max-width:120px;max-height:50px;object-fit:contain;" alt="Logo"/>` : ''}
    </div>
    <div style="text-align:right;font-size:11px;color:#666;line-height:1.7;">
      <strong style="font-size:16px;color:${accent};">${esc(data.companyName)}</strong><br/>
      ${data.companyAddress ? `${esc(data.companyAddress)}<br/>` : ''}
      ${[data.companyEmail, data.companyPhone].filter(Boolean).join(' | ')}
      ${data.companyWebsite ? `<br/>${esc(data.companyWebsite)}` : ''}
      ${data.companyGst ? `<br/>GST: ${esc(data.companyGst)}` : ''}
    </div>
  </div>

  <!-- TITLE BAR -->
  <div style="background:${accent};color:#fff;text-align:center;padding:12px 44px;font-size:20px;font-weight:700;letter-spacing:4px;text-transform:uppercase;margin:0 -44px;width:calc(100% + 88px);">
    Purchase Order
  </div>

  <!-- PO DETAILS & VENDOR -->
  <div style="display:flex;justify-content:space-between;margin-top:20px;gap:24px;">
    <!-- PO Info -->
    <div style="flex:1;">
      <div style="font-size:12px;font-weight:700;color:${accent};text-transform:uppercase;letter-spacing:1px;margin-bottom:8px;">Order Details</div>
      <table style="font-size:12px;line-height:1.8;">
        <tr><td style="color:#666;padding-right:12px;">PO Number:</td><td style="font-weight:600;">${esc(data.poNumber)}</td></tr>
        <tr><td style="color:#666;padding-right:12px;">PO Date:</td><td>${esc(data.poDate)}</td></tr>
        ${data.deliveryDate ? `<tr><td style="color:#666;padding-right:12px;">Delivery Date:</td><td>${esc(data.deliveryDate)}</td></tr>` : ''}
        ${data.paymentTerms ? `<tr><td style="color:#666;padding-right:12px;">Payment Terms:</td><td>${esc(data.paymentTerms)}</td></tr>` : ''}
      </table>
    </div>
    <!-- Vendor Info -->
    <div style="flex:1;">
      <div style="font-size:12px;font-weight:700;color:${accent};text-transform:uppercase;letter-spacing:1px;margin-bottom:8px;">Vendor Details</div>
      <div style="font-size:12px;line-height:1.8;">
        <strong>${esc(data.vendorName)}</strong><br/>
        ${data.vendorContactPerson ? `Attn: ${esc(data.vendorContactPerson)}<br/>` : ''}
        ${data.vendorAddress ? `${esc(data.vendorAddress)}<br/>` : ''}
        ${[data.vendorCity, data.vendorCountry].filter(Boolean).join(', ')}
        ${data.vendorEmail ? `<br/>Email: ${esc(data.vendorEmail)}` : ''}
        ${data.vendorPhone ? `<br/>Phone: ${esc(data.vendorPhone)}` : ''}
        ${data.vendorGst ? `<br/>GST: ${esc(data.vendorGst)}` : ''}
      </div>
    </div>
  </div>

  <!-- ITEMS TABLE -->
  <div style="margin-top:24px;">
    <table style="width:100%;border-collapse:collapse;">
      <thead>
        <tr style="background:${accent};color:#fff;">
          <th style="padding:10px 14px;text-align:center;font-size:11px;font-weight:600;text-transform:uppercase;width:40px;">#</th>
          <th style="padding:10px 14px;text-align:left;font-size:11px;font-weight:600;text-transform:uppercase;">Item</th>
          <th style="padding:10px 14px;text-align:center;font-size:11px;font-weight:600;text-transform:uppercase;width:70px;">Qty</th>
          <th style="padding:10px 14px;text-align:right;font-size:11px;font-weight:600;text-transform:uppercase;width:120px;">Unit Price</th>
          <th style="padding:10px 14px;text-align:right;font-size:11px;font-weight:600;text-transform:uppercase;width:120px;">Total</th>
        </tr>
      </thead>
      <tbody>
        ${itemRows || `<tr><td colspan="5" style="padding:20px;text-align:center;color:#999;font-size:13px;">No items added</td></tr>`}
      </tbody>
    </table>
  </div>

  <!-- TOTALS -->
  <div style="display:flex;justify-content:flex-end;margin-top:16px;">
    <table style="width:280px;font-size:13px;">
      <tr><td style="padding:6px 0;color:#666;">Subtotal</td><td style="padding:6px 0;text-align:right;">${fmtCurrency(data.subtotal, cur)}</td></tr>
      <tr><td style="padding:6px 0;color:#666;">Tax</td><td style="padding:6px 0;text-align:right;">${fmtCurrency(data.taxAmount, cur)}</td></tr>
      ${data.discountAmount > 0 ? `<tr><td style="padding:6px 0;color:#666;">Discount</td><td style="padding:6px 0;text-align:right;color:#dc2626;">-${fmtCurrency(data.discountAmount, cur)}</td></tr>` : ''}
      <tr style="border-top:2px solid ${accent};">
        <td style="padding:10px 0;font-weight:700;font-size:15px;color:${accent};">Grand Total</td>
        <td style="padding:10px 0;text-align:right;font-weight:700;font-size:15px;color:${accent};">${fmtCurrency(data.grandTotal, cur)}</td>
      </tr>
    </table>
  </div>

  <!-- NOTES -->
  ${data.notes ? `
  <div style="margin-top:24px;padding:14px;background:#f9fafb;border-radius:6px;border:1px solid #e5e7eb;">
    <div style="font-size:11px;font-weight:700;color:${accent};text-transform:uppercase;letter-spacing:1px;margin-bottom:6px;">Notes / Special Instructions</div>
    <div style="font-size:12px;color:#4b5563;line-height:1.6;">${esc(data.notes)}</div>
  </div>
  ` : ''}

  <!-- TERMS -->
  <div style="margin-top:24px;">
    <div style="font-size:11px;font-weight:700;color:${accent};text-transform:uppercase;letter-spacing:1px;margin-bottom:8px;">Terms & Conditions</div>
    <ol style="font-size:11px;color:#6b7280;line-height:1.8;padding-left:16px;">
      <li>Please confirm receipt of this purchase order within 3 business days.</li>
      <li>All items must be delivered as per the specifications mentioned above.</li>
      <li>Invoice must reference this PO number for payment processing.</li>
      <li>Payment will be processed as per the agreed payment terms.</li>
      <li>Any discrepancies in delivery must be reported within 48 hours.</li>
    </ol>
  </div>

  <!-- SIGNATURE -->
  <div style="margin-top:40px;display:flex;justify-content:space-between;">
    <div>
      <div style="width:200px;border-top:1px solid #9ca3af;margin-bottom:6px;"></div>
      <div style="font-weight:700;font-size:13px;">${esc(data.signatoryName || 'Authorized Signatory')}</div>
      <div style="font-size:11px;color:#666;">${esc(data.signatoryDesignation || 'Procurement Department')}</div>
    </div>
    ${data.approvedBy ? `
    <div>
      <div style="width:200px;border-top:1px solid #9ca3af;margin-bottom:6px;"></div>
      <div style="font-weight:700;font-size:13px;">Approved By</div>
      <div style="font-size:11px;color:#666;">${esc(data.approvedBy)}</div>
      ${data.approvedAt ? `<div style="font-size:10px;color:#999;">${esc(data.approvedAt)}</div>` : ''}
    </div>
    ` : ''}
  </div>

</div>

<!-- FOOTER -->
<div style="position:fixed;bottom:0;left:0;right:0;background:${accent};color:rgba(255,255,255,0.9);text-align:center;padding:10px 44px;font-size:10px;letter-spacing:0.3px;">
  ${esc(data.companyName)}${data.companyWebsite ? ` &nbsp;|&nbsp; ${esc(data.companyWebsite)}` : ''}${data.companyEmail ? ` &nbsp;|&nbsp; ${esc(data.companyEmail)}` : ''}
  <br/>This is a system-generated purchase order document.
</div>

</body>
</html>`;
};

export const previewPurchaseOrder = (data: POPdfData): void => {
  const html = generatePurchaseOrderHtml(data);
  const win = window.open('', '_blank');
  if (!win) {
    alert('Please allow popups to preview the purchase order');
    return;
  }
  win.document.write(html);
  win.document.close();
};

export const downloadPurchaseOrderPdf = (data: POPdfData): void => {
  const html = generatePurchaseOrderHtml(data);
  const win = window.open('', '_blank');
  if (!win) {
    alert('Please allow popups to download the PDF');
    return;
  }
  win.document.write(html);
  win.document.close();
  win.onload = () => {
    win.print();
  };
};
