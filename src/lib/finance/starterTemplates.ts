/**
 * Starter template blueprints for finance document types.
 * Each blueprint produces an array of layout blocks consumable by TemplateBuilder.
 */
import type { FinanceDocType } from './docTypes';

export type StarterBlockType =
  | 'header'
  | 'customer'
  | 'items'
  | 'tax'
  | 'totals'
  | 'payment'
  | 'notes'
  | 'terms'
  | 'signature'
  | 'footer';

export interface StarterBlock {
  id: string;
  type: StarterBlockType;
  content?: string;
  visible?: boolean;
}

const uid = () =>
  typeof crypto !== 'undefined' && 'randomUUID' in crypto
    ? crypto.randomUUID()
    : Math.random().toString(36).slice(2);

const block = (type: StarterBlockType, content: string): StarterBlock => ({
  id: uid(),
  type,
  content,
  visible: true,
});

const HEADER_PREMIUM =
  '<div style="display:flex;justify-content:space-between;align-items:flex-start;gap:24px"><div><h1 style="margin:0;font-size:24px;letter-spacing:-0.02em">{{company_name}}</h1><p style="margin:4px 0;color:#64748b;font-size:11px">{{company_address}}</p><p style="margin:0;color:#64748b;font-size:11px">GSTIN: {{gst_number}} · PAN: {{pan_number}}</p></div><img src="{{company_logo}}" style="height:48px;object-fit:contain"/></div>';

const CUSTOMER_BILL =
  '<div style="display:grid;grid-template-columns:1fr 1fr;gap:24px;margin-top:24px"><div><div style="font-size:10px;color:#64748b;text-transform:uppercase;letter-spacing:0.08em;font-weight:700">Bill To</div><div style="font-size:13px;font-weight:600;margin-top:4px">{{customer_name}}</div><div style="font-size:11px;color:#475569;margin-top:2px">{{customer_address}}</div><div style="font-size:11px;color:#475569;margin-top:2px">GSTIN: {{customer_gst}}</div></div><div style="text-align:right"><div style="font-size:10px;color:#64748b;text-transform:uppercase;letter-spacing:0.08em;font-weight:700">Document</div><div style="font-size:13px;font-weight:600;margin-top:4px">{{doc_number}}</div><div style="font-size:11px;color:#475569;margin-top:2px">Date: {{doc_date}}</div><div style="font-size:11px;color:#475569;margin-top:2px">Due: {{due_date}}</div></div></div>';

const PAYMENT_BLOCK =
  '<div style="margin-top:8px;padding:12px;border:1px solid #e2e8f0;border-radius:8px;background:#f8fafc"><div style="font-size:10px;color:#64748b;text-transform:uppercase;font-weight:700;letter-spacing:0.08em">Payment Details</div><div style="display:grid;grid-template-columns:1fr auto;gap:12px;margin-top:6px"><div style="font-size:11px;color:#1e293b;line-height:1.6">Bank: {{bank_name}}<br/>A/C: {{bank_account}}<br/>IFSC: {{bank_ifsc}}<br/>UPI: {{upi_id}}</div><img src="{{qr_code}}" style="height:72px;width:72px;object-fit:contain"/></div></div>';

const TERMS_DEFAULT =
  '<div style="font-size:10px;color:#475569;line-height:1.6"><strong style="color:#0f172a">Terms &amp; Conditions:</strong> Payment due within 14 days of invoice date. Interest @ 18% p.a. will be charged on overdue amounts. All disputes subject to local jurisdiction.</div>';

const SIGNATURE_BLOCK =
  '<div style="margin-top:24px;display:flex;justify-content:flex-end"><div style="text-align:center"><img src="{{authorized_signature}}" style="height:42px;object-fit:contain"/><div style="border-top:1px solid #cbd5e1;padding-top:4px;margin-top:4px;font-size:10px;color:#475569;min-width:160px">Authorized Signatory<br/><strong style="color:#0f172a">{{company_name}}</strong></div></div></div>';

const FOOTER_DEFAULT =
  '<div style="margin-top:16px;padding-top:8px;border-top:1px solid #e2e8f0;text-align:center;font-size:10px;color:#94a3b8">Thank you for your business — {{company_name}} · This is a computer-generated document.</div>';

export const STARTER_TEMPLATES: Record<FinanceDocType, StarterBlock[]> = {
  quotation: [
    block('header', HEADER_PREMIUM),
    block('customer', CUSTOMER_BILL.replace('Bill To', 'Quotation For')),
    block('items', '__items_table__'),
    block('totals', '__totals_block__'),
    block('terms', '<div style="font-size:10px;color:#475569"><strong>Validity:</strong> Valid till {{expires_at}}. Prices in INR. Taxes extra as applicable.</div>'),
    block('signature', SIGNATURE_BLOCK),
    block('footer', FOOTER_DEFAULT),
  ],
  proforma_invoice: [
    block('header', HEADER_PREMIUM),
    block('customer', CUSTOMER_BILL),
    block('items', '__items_table__'),
    block('totals', '__totals_block__'),
    block('payment', PAYMENT_BLOCK),
    block('terms', '<div style="font-size:10px;color:#475569"><strong>Note:</strong> This is a proforma invoice — not a tax invoice. Tax invoice will be issued upon receipt of payment.</div>'),
    block('footer', FOOTER_DEFAULT),
  ],
  sales_order: [
    block('header', HEADER_PREMIUM),
    block('customer', CUSTOMER_BILL),
    block('items', '__items_table__'),
    block('totals', '__totals_block__'),
    block('terms', TERMS_DEFAULT),
    block('signature', SIGNATURE_BLOCK),
    block('footer', FOOTER_DEFAULT),
  ],
  tax_invoice: [
    block('header', HEADER_PREMIUM),
    block('customer', CUSTOMER_BILL),
    block('items', '__items_table__'),
    block('tax', '__tax_table__'),
    block('totals', '__totals_block__'),
    block('payment', PAYMENT_BLOCK),
    block('terms', TERMS_DEFAULT),
    block('signature', SIGNATURE_BLOCK),
    block('footer', FOOTER_DEFAULT),
  ],
  gst_invoice: [
    block('header', HEADER_PREMIUM),
    block('customer', CUSTOMER_BILL),
    block('items', '__items_table__'),
    block('tax', '__tax_table__'),
    block('totals', '__totals_block__'),
    block('payment', PAYMENT_BLOCK),
    block('terms', TERMS_DEFAULT),
    block('signature', SIGNATURE_BLOCK),
    block('footer', FOOTER_DEFAULT),
  ],
  subscription_invoice: [
    block('header', HEADER_PREMIUM),
    block('customer', CUSTOMER_BILL),
    block('items', '__items_table__'),
    block('totals', '__totals_block__'),
    block('payment', PAYMENT_BLOCK),
    block('notes', '<div style="font-size:11px;color:#475569"><strong>Subscription Period:</strong> {{doc_date}} → {{due_date}}. Auto-renewal applies as per agreement.</div>'),
    block('footer', FOOTER_DEFAULT),
  ],
  amc_invoice: [
    block('header', HEADER_PREMIUM),
    block('customer', CUSTOMER_BILL),
    block('items', '__items_table__'),
    block('totals', '__totals_block__'),
    block('payment', PAYMENT_BLOCK),
    block('terms', '<div style="font-size:10px;color:#475569"><strong>AMC Terms:</strong> Coverage as per signed agreement. Includes preventive maintenance, breakdown support and parts (excluding consumables).</div>'),
    block('signature', SIGNATURE_BLOCK),
    block('footer', FOOTER_DEFAULT),
  ],
  credit_note: [
    block('header', HEADER_PREMIUM),
    block('customer', CUSTOMER_BILL),
    block('notes', '<div style="font-size:11px;color:#475569"><strong>Reference:</strong> Issued against Invoice {{invoice_number}} dated {{doc_date}}.</div>'),
    block('items', '__items_table__'),
    block('totals', '__totals_block__'),
    block('signature', SIGNATURE_BLOCK),
    block('footer', FOOTER_DEFAULT),
  ],
  debit_note: [
    block('header', HEADER_PREMIUM),
    block('customer', CUSTOMER_BILL),
    block('notes', '<div style="font-size:11px;color:#475569"><strong>Reference:</strong> Issued against Invoice {{invoice_number}} dated {{doc_date}}.</div>'),
    block('items', '__items_table__'),
    block('totals', '__totals_block__'),
    block('signature', SIGNATURE_BLOCK),
    block('footer', FOOTER_DEFAULT),
  ],
  payment_receipt: [
    block('header', HEADER_PREMIUM),
    block('customer', CUSTOMER_BILL.replace('Bill To', 'Received From')),
    block('notes', '<div style="text-align:center;padding:24px;background:#ecfdf5;border:1px solid #a7f3d0;border-radius:12px;margin-top:16px"><div style="font-size:10px;color:#047857;text-transform:uppercase;letter-spacing:0.08em;font-weight:700">Amount Received</div><div style="font-size:32px;font-weight:800;color:#065f46;margin-top:6px">{{grand_total}}</div><div style="font-size:11px;color:#047857;margin-top:4px">{{amount_in_words}}</div></div>'),
    block('notes', '<div style="font-size:11px;color:#475569;margin-top:12px">Towards: Invoice {{invoice_number}} · Date: {{doc_date}}</div>'),
    block('signature', SIGNATURE_BLOCK),
    block('footer', FOOTER_DEFAULT),
  ],
  delivery_challan: [
    block('header', HEADER_PREMIUM),
    block('customer', CUSTOMER_BILL.replace('Bill To', 'Ship To')),
    block('items', '__items_table__'),
    block('notes', '<div style="font-size:11px;color:#475569;margin-top:12px"><strong>Transport:</strong> __ · <strong>Vehicle No:</strong> __ · <strong>E-Way Bill:</strong> __</div>'),
    block('signature', SIGNATURE_BLOCK),
    block('footer', FOOTER_DEFAULT),
  ],
  purchase_order: [
    block('header', HEADER_PREMIUM),
    block('customer', CUSTOMER_BILL.replace('Bill To', 'Vendor')),
    block('items', '__items_table__'),
    block('totals', '__totals_block__'),
    block('terms', TERMS_DEFAULT),
    block('signature', SIGNATURE_BLOCK),
    block('footer', FOOTER_DEFAULT),
  ],
  vendor_bill: [
    block('header', HEADER_PREMIUM),
    block('customer', CUSTOMER_BILL.replace('Bill To', 'From Vendor')),
    block('items', '__items_table__'),
    block('tax', '__tax_table__'),
    block('totals', '__totals_block__'),
    block('footer', FOOTER_DEFAULT),
  ],
  customer_statement: [
    block('header', HEADER_PREMIUM),
    block('customer', CUSTOMER_BILL.replace('Bill To', 'Statement For')),
    block('items', '__items_table__'),
    block('totals', '__totals_block__'),
    block('footer', FOOTER_DEFAULT),
  ],
  revenue_report: [
    block('header', HEADER_PREMIUM),
    block('items', '__items_table__'),
    block('totals', '__totals_block__'),
    block('footer', FOOTER_DEFAULT),
  ],
  expense_report: [
    block('header', HEADER_PREMIUM),
    block('items', '__items_table__'),
    block('totals', '__totals_block__'),
    block('footer', FOOTER_DEFAULT),
  ],
  tax_summary_report: [
    block('header', HEADER_PREMIUM),
    block('tax', '__tax_table__'),
    block('totals', '__totals_block__'),
    block('footer', FOOTER_DEFAULT),
  ],
};

export function getStarterBlocks(docType: FinanceDocType): StarterBlock[] {
  // Return fresh copies (new IDs) so re-using doesn't collide.
  return STARTER_TEMPLATES[docType].map((b) => ({ ...b, id: uid() }));
}
