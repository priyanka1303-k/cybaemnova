/**
 * Pricing Engine - Cost Sheet Calculation Logic
 * Single source of truth for cost → margin → recommended price.
 */

export type PricingCategory =
  | 'manpower' | 'hardware' | 'software' | 'cloud'
  | 'support' | 'amc' | 'licensing' | 'travel' | 'other';

export interface CostLineInput {
  quantity: number;
  unit_cost: number;
  markup_percent: number;
}

export interface CostLineComputed extends CostLineInput {
  line_cost: number;
  line_price: number;
}

export interface CostSheetTotals {
  total_cost: number;
  total_markup: number;
  subtotal: number;            // sum of line_price
  discount_amount: number;
  after_discount: number;
  tax_amount: number;
  recommended_price: number;   // = grand total
  final_price: number;         // user-overridable; defaults to recommended
  margin_percent: number;      // (final_price - total_cost) / final_price * 100
  approval_required: boolean;
}

const round2 = (n: number) => Math.round(n * 100) / 100;

export const computeLine = (line: CostLineInput): CostLineComputed => {
  const qty = Math.max(0, Number(line.quantity) || 0);
  const cost = Math.max(0, Number(line.unit_cost) || 0);
  const markup = Math.max(0, Number(line.markup_percent) || 0);
  const line_cost = round2(qty * cost);
  const line_price = round2(line_cost * (1 + markup / 100));
  return { ...line, quantity: qty, unit_cost: cost, markup_percent: markup, line_cost, line_price };
};

export interface ComputeOptions {
  discount_percent?: number;
  tax_percent?: number;
  final_price_override?: number | null;
  min_margin_threshold?: number; // when margin% below this, approval_required=true
}

export const computeCostSheet = (
  rawLines: CostLineInput[],
  opts: ComputeOptions = {},
): { lines: CostLineComputed[]; totals: CostSheetTotals } => {
  const discount = Math.max(0, Math.min(100, opts.discount_percent ?? 0));
  const tax = Math.max(0, Math.min(100, opts.tax_percent ?? 0));

  const lines = rawLines.map(computeLine);
  const total_cost = round2(lines.reduce((s, l) => s + l.line_cost, 0));
  const subtotal = round2(lines.reduce((s, l) => s + l.line_price, 0));
  const total_markup = round2(subtotal - total_cost);

  const discount_amount = round2(subtotal * (discount / 100));
  const after_discount = round2(subtotal - discount_amount);
  const tax_amount = round2(after_discount * (tax / 100));
  const recommended_price = round2(after_discount + tax_amount);

  const final_price = opts.final_price_override != null && opts.final_price_override > 0
    ? round2(opts.final_price_override)
    : recommended_price;

  const margin_percent = final_price > 0
    ? round2(((final_price - total_cost) / final_price) * 100)
    : 0;

  const threshold = opts.min_margin_threshold ?? 15;
  const approval_required = margin_percent < threshold;

  return {
    lines,
    totals: {
      total_cost,
      total_markup,
      subtotal,
      discount_amount,
      after_discount,
      tax_amount,
      recommended_price,
      final_price,
      margin_percent,
      approval_required,
    },
  };
};

export const CATEGORY_LABELS: Record<PricingCategory, string> = {
  manpower: 'Manpower',
  hardware: 'Hardware',
  software: 'Software',
  cloud: 'Cloud',
  support: 'Support',
  amc: 'AMC',
  licensing: 'Licensing',
  travel: 'Travel',
  other: 'Other',
};

export const CATEGORY_ORDER: PricingCategory[] = [
  'manpower','hardware','software','cloud','support','amc','licensing','travel','other',
];
