// India GST calculation helpers (CGST/SGST same-state, IGST inter-state)
export interface LineInput {
  quantity: number;
  rate: number;
  discount_percent?: number;
  tax_rate?: number; // e.g. 18 for 18%
}

export interface LineCalc {
  taxable_amount: number;
  cgst_amount: number;
  sgst_amount: number;
  igst_amount: number;
  tax_amount: number;
  total: number;
}

const r2 = (n: number) => Math.round(n * 100) / 100;

export function calcLine(line: LineInput, isInterState: boolean): LineCalc {
  const qty = Number(line.quantity) || 0;
  const rate = Number(line.rate) || 0;
  const disc = Number(line.discount_percent) || 0;
  const taxRate = Number(line.tax_rate) || 0;
  const gross = qty * rate;
  const discountAmt = (gross * disc) / 100;
  const taxable = r2(gross - discountAmt);
  const taxAmt = r2((taxable * taxRate) / 100);
  const cgst = isInterState ? 0 : r2(taxAmt / 2);
  const sgst = isInterState ? 0 : r2(taxAmt - cgst);
  const igst = isInterState ? taxAmt : 0;
  return {
    taxable_amount: taxable,
    cgst_amount: cgst,
    sgst_amount: sgst,
    igst_amount: igst,
    tax_amount: taxAmt,
    total: r2(taxable + taxAmt),
  };
}

export interface DocTotals {
  subtotal: number;
  discount_amount: number;
  taxable_amount: number;
  cgst_amount: number;
  sgst_amount: number;
  igst_amount: number;
  total_amount: number;
}

export function calcDocTotals(lines: LineInput[], isInterState: boolean): DocTotals {
  let subtotal = 0;
  let discount_amount = 0;
  let taxable_amount = 0;
  let cgst_amount = 0;
  let sgst_amount = 0;
  let igst_amount = 0;
  for (const l of lines) {
    const qty = Number(l.quantity) || 0;
    const rate = Number(l.rate) || 0;
    const disc = Number(l.discount_percent) || 0;
    const gross = qty * rate;
    subtotal += gross;
    discount_amount += (gross * disc) / 100;
    const c = calcLine(l, isInterState);
    taxable_amount += c.taxable_amount;
    cgst_amount += c.cgst_amount;
    sgst_amount += c.sgst_amount;
    igst_amount += c.igst_amount;
  }
  const total_amount = r2(taxable_amount + cgst_amount + sgst_amount + igst_amount);
  return {
    subtotal: r2(subtotal),
    discount_amount: r2(discount_amount),
    taxable_amount: r2(taxable_amount),
    cgst_amount: r2(cgst_amount),
    sgst_amount: r2(sgst_amount),
    igst_amount: r2(igst_amount),
    total_amount,
  };
}

export const GST_RATES = [0, 5, 12, 18, 28];

export function isValidGSTIN(gstin: string): boolean {
  return /^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z][0-9A-Z]Z[0-9A-Z]$/.test(gstin || '');
}

export function generateDocNumber(prefix: string, seq: number, fy?: string): string {
  const year = fy || `${new Date().getFullYear()}-${String((new Date().getFullYear() + 1) % 100).padStart(2, '0')}`;
  return `${prefix}/${year}/${String(seq).padStart(4, '0')}`;
}
