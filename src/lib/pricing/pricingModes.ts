/**
 * Pricing modes apply a multiplier on the recommended price to suggest a
 * specific positioning (competitive/standard/premium/enterprise).
 */
export type PricingMode = 'competitive' | 'standard' | 'premium' | 'enterprise';

export const PRICING_MODE_MULTIPLIERS: Record<PricingMode, number> = {
  competitive: 0.88,
  standard: 1.0,
  premium: 1.18,
  enterprise: 1.35,
};

export const PRICING_MODE_LABELS: Record<PricingMode, string> = {
  competitive: 'Competitive',
  standard: 'Standard',
  premium: 'Premium',
  enterprise: 'Enterprise',
};

export const PRICING_MODE_DESCRIPTIONS: Record<PricingMode, string> = {
  competitive: 'Lower price to win deal vs competitors',
  standard: 'Recommended price based on cost + markup',
  premium: 'Higher price reflecting added value',
  enterprise: 'Top-tier price for large enterprise scope',
};

export const applyPricingMode = (basePrice: number, mode: PricingMode): number => {
  return Math.round(basePrice * PRICING_MODE_MULTIPLIERS[mode]);
};
