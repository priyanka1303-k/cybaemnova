import { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';

export interface PaymentMethod {
  id: string;
  country_code: string;
  method_key: string;
  method_name: string;
  gateway: string;
  icon: string;
  is_active: boolean;
  display_order: number;
}

export const usePaymentMethods = (countryCode?: string) => {
  const [methods, setMethods] = useState<PaymentMethod[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetch = async () => {
      let query = (supabase as any)
        .from('country_payment_methods')
        .select('*')
        .eq('is_active', true)
        .order('display_order');

      if (countryCode) {
        query = query.eq('country_code', countryCode);
      }

      const { data } = await query;
      if (data) setMethods(data);
      setLoading(false);
    };
    fetch();
  }, [countryCode]);

  return { methods, loading };
};
