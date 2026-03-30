/**
 * Translate dynamic status values using i18n keys.
 * Falls back to a formatted version of the raw status string.
 */
import i18n from '@/i18n';

/**
 * Translate a status key like 'pending_approval' → localized string.
 * Usage: translateStatus('paid') → "Paid" (en) / "भुगतान किया" (hi)
 */
export const translateStatus = (status: string): string => {
  const key = `status.${status}`;
  const translated = i18n.t(key);
  // If no translation found, i18next returns the key itself
  if (translated === key) {
    // Fallback: format the raw status string
    return status
      .replace(/_/g, ' ')
      .replace(/\b\w/g, (c) => c.toUpperCase());
  }
  return translated;
};

/**
 * React hook version for components that need reactivity on language change.
 */
export { translateStatus as getTranslatedStatus };
