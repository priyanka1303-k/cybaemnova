import { useState, useEffect, useCallback } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { ADDON_DEFINITIONS, CORE_PLAN } from '@/lib/addonDefinitions';
import { useGeoDetection } from './useGeoDetection';

export interface CountryPricing {
  id: string;
  country_code: string;
  country_name: string;
  currency: string;
  currency_symbol: string;
  base_price_per_user: number;
  addon_prices: Record<string, number>;
  yearly_discount_percent: number;
  payment_gateway: string;
  is_active: boolean;
  display_order: number;
}

const DEFAULT_PRICING: CountryPricing = {
  id: '',
  country_code: 'US',
  country_name: 'United States',
  currency: 'USD',
  currency_symbol: '$',
  base_price_per_user: 29,
  addon_prices: {},
  yearly_discount_percent: 5,
  payment_gateway: 'stripe',
  is_active: true,
  display_order: 0,
};

export const useCountryPricing = () => {
  const [countries, setCountries] = useState<CountryPricing[]>([]);
  const [selectedCountry, setSelectedCountry] = useState<CountryPricing>(DEFAULT_PRICING);
  const [loading, setLoading] = useState(true);
  const { geo } = useGeoDetection();

  useEffect(() => {
    const fetchPricing = async () => {
      const { data } = await (supabase as any)
        .from('country_pricing')
        .select('*')
        .eq('is_active', true)
        .order('display_order');

      if (data && data.length > 0) {
        const mapped: CountryPricing[] = data.map((d: any) => ({
          ...d,
          addon_prices: (d.addon_prices as Record<string, number>) || {},
        }));
        setCountries(mapped);

        // Priority: saved > geo-detected > first
        const saved = localStorage.getItem('selected_country_code');
        const geoCode = geo?.country_code;
        const match = mapped.find(c => c.country_code === saved)
          || mapped.find(c => c.country_code === geoCode)
          || mapped[0];
        setSelectedCountry(match);
      }
      setLoading(false);
    };
    fetchPricing();
  }, [geo]);

  const selectCountry = useCallback((code: string) => {
    const match = countries.find(c => c.country_code === code);
    if (match) {
      setSelectedCountry(match);
      localStorage.setItem('selected_country_code', code);
    }
  }, [countries]);

  const formatPrice = useCallback((amount: number) => {
    return `${selectedCountry.currency_symbol}${amount.toLocaleString()}`;
  }, [selectedCountry]);

  const getAddonPrice = useCallback((addonKey: string): number => {
    return selectedCountry.addon_prices[addonKey] || 0;
  }, [selectedCountry]);

  return {
    countries,
    selectedCountry,
    selectCountry,
    formatPrice,
    getAddonPrice,
    loading,
  };
};
