/**
 * Quotation Calculation Engine - Single Source of Truth
 * 
 * This module provides the ONLY calculation logic for quotations.
 * Used by: UI forms, backend save, and PDF generation.
 * 
 * NEVER duplicate these calculations elsewhere.
 */

export interface CalculationLineItem {
  description: string;
  quantity: number;
  unit_price: number;
  total: number;
}

export interface QuotationCalculationResult {
  /** Sum of all line item totals (qty × unit_price) */
  subtotal: number;
  /** Discount amount computed from subtotal × discountPercent / 100 */
  discountAmount: number;
  /** Subtotal minus discount */
  afterDiscount: number;
  /** Tax amount computed from afterDiscount × taxPercent / 100 */
  taxAmount: number;
  /** Final grand total: afterDiscount + taxAmount */
  grandTotal: number;
}

/**
 * Compute line item total = quantity × unit_price
 * Enforces: quantity >= 1, unit_price >= 0
 */
export const computeLineItemTotal = (quantity: number, unitPrice: number): number => {
  const safeQty = Math.max(1, Math.round(quantity));
  const safePrice = Math.max(0, unitPrice);
  return Math.round(safeQty * safePrice * 100) / 100;
};

/**
 * Central calculation function.
 * @param lineItems - array of line items with pre-computed totals
 * @param discountPercent - overall discount percentage (0-100)
 * @param taxPercent - tax percentage (0-100)
 * @returns QuotationCalculationResult with all monetary values rounded to 2 decimals
 */
export const calculateQuotationTotals = (
  lineItems: CalculationLineItem[],
  discountPercent: number = 0,
  taxPercent: number = 0,
): QuotationCalculationResult => {
  // Clamp inputs
  const safeDiscount = Math.max(0, Math.min(100, discountPercent));
  const safeTax = Math.max(0, Math.min(100, taxPercent));

  // Step 1: Subtotal = sum of all line totals
  const subtotal = lineItems.reduce((sum, item) => {
    const lineTotal = computeLineItemTotal(item.quantity, item.unit_price);
    return sum + lineTotal;
  }, 0);

  // Step 2: Discount
  const discountAmount = Math.round(subtotal * (safeDiscount / 100) * 100) / 100;

  // Step 3: After discount
  const afterDiscount = Math.round((subtotal - discountAmount) * 100) / 100;

  // Step 4: Tax
  const taxAmount = Math.round(afterDiscount * (safeTax / 100) * 100) / 100;

  // Step 5: Grand total
  const grandTotal = Math.round((afterDiscount + taxAmount) * 100) / 100;

  return {
    subtotal,
    discountAmount,
    afterDiscount,
    taxAmount,
    grandTotal,
  };
};

/**
 * Update a line item's total based on its quantity and unit_price.
 * Returns a new line item with the corrected total.
 */
export const updateLineItemWithTotal = (
  item: CalculationLineItem,
  field: keyof CalculationLineItem,
  value: string | number,
): CalculationLineItem => {
  const updated = { ...item, [field]: value };
  updated.total = computeLineItemTotal(updated.quantity, updated.unit_price);
  return updated;
};

/**
 * Validate quotation data before save or PDF generation.
 * Returns array of error messages. Empty = valid.
 */
export const validateQuotationData = (
  lineItems: CalculationLineItem[],
  discountPercent: number,
  taxPercent: number,
): string[] => {
  const errors: string[] = [];

  if (lineItems.length === 0) {
    errors.push('At least one line item is required.');
  }

  lineItems.forEach((item, idx) => {
    if (item.quantity < 1) {
      errors.push(`Item ${idx + 1}: Quantity must be at least 1.`);
    }
    if (item.unit_price < 0) {
      errors.push(`Item ${idx + 1}: Unit price cannot be negative.`);
    }
    if (!item.description?.trim()) {
      errors.push(`Item ${idx + 1}: Description is required.`);
    }
  });

  if (discountPercent < 0 || discountPercent > 100) {
    errors.push('Discount must be between 0% and 100%.');
  }

  if (taxPercent < 0 || taxPercent > 100) {
    errors.push('Tax must be between 0% and 100%.');
  }

  const calc = calculateQuotationTotals(lineItems, discountPercent, taxPercent);
  if (calc.grandTotal < 0) {
    errors.push('Grand total cannot be negative.');
  }

  return errors;
};

/**
 * Verify stored values match calculated values.
 * Used as a safety check before PDF generation.
 */
export const verifyCalculationIntegrity = (
  storedSubtotal: number,
  storedDiscountAmount: number,
  storedTaxAmount: number,
  storedTotalAmount: number,
  lineItems: CalculationLineItem[],
  discountPercent: number,
  taxPercent: number,
): { valid: boolean; expected: QuotationCalculationResult } => {
  const expected = calculateQuotationTotals(lineItems, discountPercent, taxPercent);
  
  const tolerance = 0.01; // 1 cent tolerance for floating point
  const valid = 
    Math.abs(storedSubtotal - expected.subtotal) <= tolerance &&
    Math.abs(storedDiscountAmount - expected.discountAmount) <= tolerance &&
    Math.abs(storedTaxAmount - expected.taxAmount) <= tolerance &&
    Math.abs(storedTotalAmount - expected.grandTotal) <= tolerance;

  return { valid, expected };
};
