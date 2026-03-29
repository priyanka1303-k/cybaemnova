import { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';

export interface TaxRule {
  id: string;
  country_code: string;
  tax_name: string;
  tax_type: string;
  tax_rate: number;
  is_inclusive: boolean;
  registration_required: boolean;
  registration_label: string;
}

export const useTaxRules = () => {
  const [rules, setRules] = useState<TaxRule[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetch = async () => {
      const { data } = await supabase
        .from('country_tax_rules')
        .select('*')
        .eq('is_active', true);
      if (data) setRules(data as any);
      setLoading(false);
    };
    fetch();
  }, []);

  const getTaxForCountry = (countryCode: string): TaxRule | null => {
    return rules.find(r => r.country_code === countryCode) || null;
  };

  const calculateTax = (amount: number, countryCode: string) => {
    const rule = getTaxForCountry(countryCode);
    if (!rule || rule.tax_rate === 0) {
      return { subtotal: amount, taxAmount: 0, total: amount, taxName: '', taxRate: 0 };
    }

    if (rule.is_inclusive) {
      // Tax is already included in the price
      const taxAmount = Math.round(amount - (amount / (1 + rule.tax_rate / 100)));
      return {
        subtotal: amount - taxAmount,
        taxAmount,
        total: amount,
        taxName: rule.tax_name,
        taxRate: rule.tax_rate,
      };
    } else {
      // Tax is added on top
      const taxAmount = Math.round(amount * rule.tax_rate / 100);
      return {
        subtotal: amount,
        taxAmount,
        total: amount + taxAmount,
        taxName: rule.tax_name,
        taxRate: rule.tax_rate,
      };
    }
  };

  return { rules, loading, getTaxForCountry, calculateTax };
};
