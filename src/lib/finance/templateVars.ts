/**
 * Dynamic Variable Registry for Finance Document Templates.
 * Each entry describes a placeholder usable inside template layouts.
 *
 * Variables are referenced as {{variable_key}} in template content.
 * Loops use {{#line_items}}...{{/line_items}}.
 * Conditionals use {{#if has_discount}}...{{/if}}.
 */

import type { FinanceDocType } from './docTypes';

export type VarKind = 'scalar' | 'currency' | 'date' | 'asset' | 'list' | 'computed' | 'boolean';

export interface TemplateVar {
  key: string;
  label: string;
  kind: VarKind;
  sample: string | number;
  group: 'company' | 'customer' | 'document' | 'totals' | 'tax' | 'payment' | 'meta';
  appliesTo?: FinanceDocType[]; // omit = all doc types
}

export const TEMPLATE_VARS: TemplateVar[] = [
  // Company / Brand
  { key: 'company_name', label: 'Company name', kind: 'scalar', sample: 'Cybaem Nova Pvt Ltd', group: 'company' },
  { key: 'company_logo', label: 'Company logo', kind: 'asset', sample: '/logo.png', group: 'company' },
  { key: 'company_address', label: 'Company address', kind: 'scalar', sample: '12 MG Road, Bengaluru', group: 'company' },
  { key: 'gst_number', label: 'GST number', kind: 'scalar', sample: '29ABCDE1234F1Z5', group: 'company' },
  { key: 'pan_number', label: 'PAN number', kind: 'scalar', sample: 'ABCDE1234F', group: 'company' },
  { key: 'authorized_signature', label: 'Authorized signature', kind: 'asset', sample: '/sig.png', group: 'company' },

  // Customer
  { key: 'customer_name', label: 'Customer name', kind: 'scalar', sample: 'Acme Corp', group: 'customer' },
  { key: 'customer_email', label: 'Customer email', kind: 'scalar', sample: 'ar@acme.com', group: 'customer' },
  { key: 'customer_address', label: 'Customer address', kind: 'scalar', sample: '21 Park St, Mumbai', group: 'customer' },
  { key: 'customer_gst', label: 'Customer GST', kind: 'scalar', sample: '27ABCDE9999F1Z5', group: 'customer' },

  // Document
  { key: 'doc_number', label: 'Document number', kind: 'scalar', sample: 'INV-0001', group: 'document' },
  { key: 'invoice_number', label: 'Invoice number', kind: 'scalar', sample: 'INV-0001', group: 'document', appliesTo: ['tax_invoice', 'gst_invoice', 'subscription_invoice', 'amc_invoice', 'proforma_invoice'] },
  { key: 'quotation_number', label: 'Quotation number', kind: 'scalar', sample: 'QT-0001', group: 'document', appliesTo: ['quotation'] },
  { key: 'doc_date', label: 'Document date', kind: 'date', sample: '2026-05-08', group: 'document' },
  { key: 'due_date', label: 'Due date', kind: 'date', sample: '2026-05-22', group: 'document' },
  { key: 'expires_at', label: 'Expires on', kind: 'date', sample: '2026-06-08', group: 'document', appliesTo: ['quotation', 'proforma_invoice'] },
  { key: 'days_overdue', label: 'Days overdue', kind: 'computed', sample: 7, group: 'document' },
  { key: 'status_badge', label: 'Status badge', kind: 'scalar', sample: 'PAID', group: 'document' },

  // Lists
  { key: 'line_items', label: 'Line items (loop)', kind: 'list', sample: '[…]', group: 'document' },
  { key: 'tax_breakdown', label: 'Tax breakdown (loop)', kind: 'list', sample: '[…]', group: 'tax' },

  // Totals
  { key: 'subtotal', label: 'Subtotal', kind: 'currency', sample: 100000, group: 'totals' },
  { key: 'discount_total', label: 'Discount', kind: 'currency', sample: 5000, group: 'totals' },
  { key: 'tax_total', label: 'Tax total', kind: 'currency', sample: 17100, group: 'totals' },
  { key: 'cgst_total', label: 'CGST', kind: 'currency', sample: 8550, group: 'tax' },
  { key: 'sgst_total', label: 'SGST', kind: 'currency', sample: 8550, group: 'tax' },
  { key: 'igst_total', label: 'IGST', kind: 'currency', sample: 0, group: 'tax' },
  { key: 'grand_total', label: 'Grand total', kind: 'currency', sample: 112100, group: 'totals' },
  { key: 'amount_in_words', label: 'Amount in words', kind: 'computed', sample: 'One Lakh Twelve Thousand…', group: 'totals' },
  { key: 'outstanding_balance', label: 'Outstanding balance', kind: 'currency', sample: 12100, group: 'totals' },

  // Payment
  { key: 'payment_link', label: 'Payment link', kind: 'scalar', sample: 'https://pay.example.com/abc', group: 'payment' },
  { key: 'qr_code', label: 'Payment QR code', kind: 'asset', sample: 'data:image/png;…', group: 'payment' },
  { key: 'upi_id', label: 'UPI ID', kind: 'scalar', sample: 'cybaem@hdfcbank', group: 'payment' },
  { key: 'bank_name', label: 'Bank name', kind: 'scalar', sample: 'HDFC Bank', group: 'payment' },
  { key: 'bank_account', label: 'Bank account', kind: 'scalar', sample: 'XXXX1234', group: 'payment' },
  { key: 'bank_ifsc', label: 'IFSC code', kind: 'scalar', sample: 'HDFC0001234', group: 'payment' },

  // Meta
  { key: 'has_discount', label: 'Has discount?', kind: 'boolean', sample: 1, group: 'meta' },
  { key: 'is_paid', label: 'Is paid?', kind: 'boolean', sample: 1, group: 'meta' },
  { key: 'verification_qr', label: 'Verification QR', kind: 'asset', sample: 'data:image/png;…', group: 'meta' },
];

export function varsForDocType(docType: FinanceDocType): TemplateVar[] {
  return TEMPLATE_VARS.filter((v) => !v.appliesTo || v.appliesTo.includes(docType));
}

/**
 * Resolve {{var}}, {{#if x}}…{{/if}}, and {{#list}}…{{/list}} placeholders.
 * Lightweight handlebars-style; safe to run client-side for live preview.
 */
export function resolveTemplate(
  template: string,
  data: Record<string, unknown>
): string {
  let out = template;

  // Conditionals
  out = out.replace(/\{\{#if\s+(\w+)\}\}([\s\S]*?)\{\{\/if\}\}/g, (_m, key, body) =>
    data[key] ? body : ''
  );

  // Loops
  out = out.replace(/\{\{#(\w+)\}\}([\s\S]*?)\{\{\/\1\}\}/g, (_m, key, body) => {
    const arr = data[key];
    if (!Array.isArray(arr)) return '';
    return arr
      .map((row: Record<string, unknown>) =>
        body.replace(/\{\{(\w+)\}\}/g, (_mm: string, k: string) => String(row[k] ?? ''))
      )
      .join('');
  });

  // Scalars
  out = out.replace(/\{\{(\w+)\}\}/g, (_m, key) => String(data[key] ?? ''));

  return out;
}
