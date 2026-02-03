import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';

export interface ClientPricingRecord {
  id: string;
  client_id: string;
  service_id: string | null;
  service_name: string;
  quoted_price: number;
  approved_discount_percent: number;
  final_deal_price: number | null;
  currency: string;
  quotation_id: string | null;
  deal_id: string | null;
  deal_won: boolean | null;
  quoted_at: string;
}

export const useClientPricingHistory = (clientId: string | null) => {
  const { user } = useAuth();

  const { data: pricingHistory = [], isLoading } = useQuery({
    queryKey: ['client-pricing-history', clientId],
    queryFn: async () => {
      if (!clientId) return [];

      const { data, error } = await supabase
        .from('client_pricing_history')
        .select('*')
        .eq('client_id', clientId)
        .order('quoted_at', { ascending: false })
        .limit(50);

      if (error) throw error;
      return data as ClientPricingRecord[];
    },
    enabled: !!user && !!clientId,
  });

  const getServiceHistory = (serviceName: string) => {
    return pricingHistory.filter(
      p => p.service_name?.toLowerCase() === serviceName?.toLowerCase()
    );
  };

  const getLastPriceForService = (serviceName: string) => {
    const history = getServiceHistory(serviceName);
    return history[0] || null;
  };

  const getPriceVariance = (serviceName: string, currentPrice: number) => {
    const lastPrice = getLastPriceForService(serviceName);
    if (!lastPrice) return null;

    const variance = ((currentPrice - lastPrice.quoted_price) / lastPrice.quoted_price) * 100;
    return {
      lastPrice: lastPrice.quoted_price,
      variance: variance,
      lastQuotedAt: lastPrice.quoted_at,
      dealWon: lastPrice.deal_won,
    };
  };

  const getAveragePrice = (serviceName: string) => {
    const history = getServiceHistory(serviceName);
    if (history.length === 0) return null;

    const total = history.reduce((sum, p) => sum + p.quoted_price, 0);
    return total / history.length;
  };

  const getWinRate = (serviceName: string) => {
    const history = getServiceHistory(serviceName);
    if (history.length === 0) return null;

    const won = history.filter(p => p.deal_won === true).length;
    return (won / history.length) * 100;
  };

  return {
    pricingHistory,
    isLoading,
    getServiceHistory,
    getLastPriceForService,
    getPriceVariance,
    getAveragePrice,
    getWinRate,
  };
};
