import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';

export interface ExchangeRate {
  id: string;
  tenant_id: string | null;
  base_currency: string;
  target_currency: string;
  exchange_rate: number;
  source: string;
  fetched_at: string;
}

export const useCurrencyExchange = () => {
  const queryClient = useQueryClient();
  const { toast } = useToast();

  const { data: rates = [], isLoading } = useQuery({
    queryKey: ['exchange-rates'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('currency_exchange_rates')
        .select('*')
        .order('base_currency', { ascending: true });
      if (error) throw error;
      return data as ExchangeRate[];
    },
  });

  const updateRate = useMutation({
    mutationFn: async ({ 
      baseCurrency, 
      targetCurrency, 
      rate 
    }: { 
      baseCurrency: string; 
      targetCurrency: string; 
      rate: number;
    }) => {
      const { data, error } = await supabase
        .from('currency_exchange_rates')
        .upsert({
          base_currency: baseCurrency,
          target_currency: targetCurrency,
          exchange_rate: rate,
          source: 'manual',
          fetched_at: new Date().toISOString(),
        }, {
          onConflict: 'tenant_id,base_currency,target_currency',
        })
        .select()
        .single();
      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['exchange-rates'] });
      toast({ title: 'Exchange rate updated' });
    },
  });

  const convertAmount = (
    amount: number,
    fromCurrency: string,
    toCurrency: string
  ): { convertedAmount: number; rate: number | null } => {
    if (fromCurrency === toCurrency) {
      return { convertedAmount: amount, rate: 1 };
    }

    // Try direct conversion
    const directRate = rates.find(
      r => r.base_currency === fromCurrency && r.target_currency === toCurrency
    );
    if (directRate) {
      return {
        convertedAmount: amount * directRate.exchange_rate,
        rate: directRate.exchange_rate,
      };
    }

    // Try reverse conversion
    const reverseRate = rates.find(
      r => r.base_currency === toCurrency && r.target_currency === fromCurrency
    );
    if (reverseRate) {
      return {
        convertedAmount: amount / reverseRate.exchange_rate,
        rate: 1 / reverseRate.exchange_rate,
      };
    }

    // No rate found
    return { convertedAmount: amount, rate: null };
  };

  const getRate = (fromCurrency: string, toCurrency: string): number | null => {
    if (fromCurrency === toCurrency) return 1;

    const directRate = rates.find(
      r => r.base_currency === fromCurrency && r.target_currency === toCurrency
    );
    if (directRate) return directRate.exchange_rate;

    const reverseRate = rates.find(
      r => r.base_currency === toCurrency && r.target_currency === fromCurrency
    );
    if (reverseRate) return 1 / reverseRate.exchange_rate;

    return null;
  };

  return {
    rates,
    isLoading,
    updateRate,
    convertAmount,
    getRate,
  };
};
