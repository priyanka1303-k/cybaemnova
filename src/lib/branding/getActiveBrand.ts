/**
 * Resolves the active brand theme for the current tenant context.
 * Used by PDF/email generators to wrap output with brand identity.
 * Falls back gracefully when no brand is configured.
 */
import { supabase } from '@/integrations/supabase/client';
import type { BrandPdfTheme } from './brandedPdf';

let _cache: { brand: BrandPdfTheme | null; at: number } | null = null;
const TTL_MS = 60_000;

export async function getActiveBrand(opts?: { clientId?: string; force?: boolean }): Promise<BrandPdfTheme | null> {
  if (!opts?.force && _cache && Date.now() - _cache.at < TTL_MS && !opts?.clientId) {
    return _cache.brand;
  }
  try {
    const host = typeof window !== 'undefined' ? window.location.host : undefined;
    const { data } = await supabase.functions.invoke('resolve-brand', {
      body: { host, clientId: opts?.clientId },
    });
    const b = (data as any)?.brand;
    const theme: BrandPdfTheme | null = b
      ? {
          name: b.name,
          logo_url: b.logo_url,
          primary_color: b.primary_color,
          secondary_color: b.secondary_color,
          footer_text: b.footer_text,
          support_email: b.support_email,
        }
      : null;
    if (!opts?.clientId) _cache = { brand: theme, at: Date.now() };
    return theme;
  } catch {
    return null;
  }
}

export function clearBrandCache() {
  _cache = null;
}
