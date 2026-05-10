import { createContext, useContext, useEffect, useState, ReactNode } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useTenant } from '@/contexts/TenantContext';

export interface ResolvedBrand {
  id: string;
  name: string;
  slug: string;
  logo_url: string | null;
  favicon_url: string | null;
  login_bg_url: string | null;
  primary_color: string;
  secondary_color: string;
  accent_color: string;
  font_family: string;
  theme_mode: string;
  button_radius: string;
  sidebar_style: string;
  footer_text: string | null;
  support_email: string | null;
  support_phone: string | null;
  welcome_text: string | null;
  social_links: Record<string, string>;
}

interface BrandContextValue {
  brand: ResolvedBrand | null;
  loading: boolean;
  refetch: () => void;
}

const BrandContext = createContext<BrandContextValue>({ brand: null, loading: false, refetch: () => {} });

/** Convert hex color to HSL `H S% L%` string for CSS variables */
function hexToHslVar(hex: string): string {
  const m = hex.replace('#', '').match(/.{2}/g);
  if (!m) return '0 0% 0%';
  const [r, g, b] = m.map(x => parseInt(x, 16) / 255);
  const max = Math.max(r, g, b), min = Math.min(r, g, b);
  let h = 0, s = 0;
  const l = (max + min) / 2;
  if (max !== min) {
    const d = max - min;
    s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
    switch (max) {
      case r: h = ((g - b) / d + (g < b ? 6 : 0)); break;
      case g: h = ((b - r) / d + 2); break;
      case b: h = ((r - g) / d + 4); break;
    }
    h *= 60;
  }
  return `${Math.round(h)} ${Math.round(s * 100)}% ${Math.round(l * 100)}%`;
}

function applyBrand(brand: ResolvedBrand) {
  const root = document.documentElement;
  root.style.setProperty('--brand-primary', hexToHslVar(brand.primary_color));
  root.style.setProperty('--brand-secondary', hexToHslVar(brand.secondary_color));
  root.style.setProperty('--brand-accent', hexToHslVar(brand.accent_color));
  root.style.setProperty('--brand-radius', brand.button_radius);
  root.style.setProperty('--brand-font', `"${brand.font_family}", system-ui, sans-serif`);

  if (brand.theme_mode === 'dark') root.classList.add('dark');
  else if (brand.theme_mode === 'light') root.classList.remove('dark');

  if (brand.favicon_url) {
    let link = document.querySelector("link[rel='icon']") as HTMLLinkElement | null;
    if (!link) {
      link = document.createElement('link');
      link.rel = 'icon';
      document.head.appendChild(link);
    }
    link.href = brand.favicon_url;
  }

  if (brand.name) document.title = brand.name;
}

export function BrandProvider({ children }: { children: ReactNode }) {
  const { tenant } = useTenant();
  const [brand, setBrand] = useState<ResolvedBrand | null>(null);
  const [loading, setLoading] = useState(false);

  const fetchBrand = async () => {
    setLoading(true);
    try {
      const host = window.location.hostname;
      const params = new URLSearchParams({ host });
      if (tenant?.id) params.set('tenantId', tenant.id);
      const { data } = await supabase.functions.invoke('resolve-brand', {
        method: 'GET' as any,
        body: undefined,
      } as any).catch(async () => {
        // Fallback: direct fetch
        const r = await fetch(
          `https://pkwlgywowvyztnbsvjff.supabase.co/functions/v1/resolve-brand?${params.toString()}`,
          { headers: { apikey: import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY || '' } }
        );
        return { data: await r.json() };
      });
      const b = (data as any)?.brand as ResolvedBrand | null;
      if (b) {
        setBrand(b);
        applyBrand(b);
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchBrand(); /* eslint-disable-next-line */ }, [tenant?.id]);

  return <BrandContext.Provider value={{ brand, loading, refetch: fetchBrand }}>{children}</BrandContext.Provider>;
}

export function useResolvedBrand() {
  return useContext(BrandContext);
}
