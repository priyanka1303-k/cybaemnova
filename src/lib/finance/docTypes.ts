/**
 * Finance document type registry — single source of truth for the 17
 * document types supported by the Document & Template Management System.
 */

export type FinanceDocType =
  | 'quotation'
  | 'proforma_invoice'
  | 'sales_order'
  | 'tax_invoice'
  | 'gst_invoice'
  | 'subscription_invoice'
  | 'amc_invoice'
  | 'credit_note'
  | 'debit_note'
  | 'payment_receipt'
  | 'delivery_challan'
  | 'purchase_order'
  | 'vendor_bill'
  | 'customer_statement'
  | 'revenue_report'
  | 'expense_report'
  | 'tax_summary_report';

export interface DocTypeMeta {
  type: FinanceDocType;
  label: string;
  description: string;
  category: 'sales' | 'purchase' | 'recurring' | 'reports' | 'logistics';
  numberPrefix: string;
}

export const DOC_TYPES: DocTypeMeta[] = [
  { type: 'quotation', label: 'Quotation', description: 'Pre-sale price proposal', category: 'sales', numberPrefix: 'QT' },
  { type: 'proforma_invoice', label: 'Proforma Invoice', description: 'Provisional invoice before order', category: 'sales', numberPrefix: 'PI' },
  { type: 'sales_order', label: 'Sales Order', description: 'Confirmed order from customer', category: 'sales', numberPrefix: 'SO' },
  { type: 'tax_invoice', label: 'Tax Invoice', description: 'Standard tax invoice', category: 'sales', numberPrefix: 'INV' },
  { type: 'gst_invoice', label: 'GST Invoice', description: 'GST-compliant tax invoice', category: 'sales', numberPrefix: 'GST' },
  { type: 'subscription_invoice', label: 'Subscription Invoice', description: 'Recurring subscription billing', category: 'recurring', numberPrefix: 'SUB' },
  { type: 'amc_invoice', label: 'AMC Invoice', description: 'Annual maintenance contract billing', category: 'recurring', numberPrefix: 'AMC' },
  { type: 'credit_note', label: 'Credit Note', description: 'Refund / adjustment in customer favour', category: 'sales', numberPrefix: 'CN' },
  { type: 'debit_note', label: 'Debit Note', description: 'Additional charge raised on customer', category: 'sales', numberPrefix: 'DN' },
  { type: 'payment_receipt', label: 'Payment Receipt', description: 'Acknowledgement of payment received', category: 'sales', numberPrefix: 'RCP' },
  { type: 'delivery_challan', label: 'Delivery Challan', description: 'Goods dispatch document', category: 'logistics', numberPrefix: 'DC' },
  { type: 'purchase_order', label: 'Purchase Order', description: 'Order placed with vendor', category: 'purchase', numberPrefix: 'PO' },
  { type: 'vendor_bill', label: 'Vendor Bill', description: 'Bill received from vendor', category: 'purchase', numberPrefix: 'BILL' },
  { type: 'customer_statement', label: 'Customer Statement', description: 'Account statement and aging', category: 'reports', numberPrefix: 'STMT' },
  { type: 'revenue_report', label: 'Revenue Report', description: 'Period revenue summary', category: 'reports', numberPrefix: 'RPT' },
  { type: 'expense_report', label: 'Expense Report', description: 'Period expense summary', category: 'reports', numberPrefix: 'EXP' },
  { type: 'tax_summary_report', label: 'Tax Summary', description: 'GST / tax liability summary', category: 'reports', numberPrefix: 'TAX' },
];

export const DOC_TYPE_BY_KEY: Record<FinanceDocType, DocTypeMeta> = Object.fromEntries(
  DOC_TYPES.map((d) => [d.type, d])
) as Record<FinanceDocType, DocTypeMeta>;

export const DOC_THEMES = [
  { key: 'corporate', label: 'Corporate', accent: '#0F172A' },
  { key: 'minimal', label: 'Minimal', accent: '#111111' },
  { key: 'modern_saas', label: 'Modern SaaS', accent: '#4F46E5' },
  { key: 'elegant', label: 'Elegant', accent: '#7C3AED' },
  { key: 'dark_pdf', label: 'Dark PDF', accent: '#0B1020' },
  { key: 'premium_enterprise', label: 'Premium Enterprise', accent: '#1E3A8A' },
] as const;

export type DocTheme = (typeof DOC_THEMES)[number]['key'];
