/**
 * AI Discovery Sync - DISABLED
 * The old localStorage-based discovery pipeline has been replaced by the
 * Intelligence Engine (intelligence_prospects table) which uses direct
 * database insertion via the ai-prospect-discovery edge function.
 * This hook is kept as a no-op to avoid breaking existing imports.
 */
export const useAIDiscoverySync = () => {
  return { syncNow: () => Promise.resolve() };
};
