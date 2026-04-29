import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useTenant } from '@/contexts/TenantContext';
import { startOfMonth, endOfMonth, startOfQuarter, endOfQuarter, format, subMonths } from 'date-fns';

export interface ForecastData {
  period: string;
  periodStart: string;
  periodEnd: string;
  pipelineValue: number;
  expectedRevenue: number;
  targetAmount: number;
  achievementAmount: number;
  dealCount: number;
  wonCount: number;
  lostCount: number;
  avgProbability: number;
}

export const useSalesForecasts = (periodType: 'monthly' | 'quarterly' = 'monthly', months = 6) => {
  const { tenant } = useTenant();

  return useQuery({
    queryKey: ['sales-forecasts', tenant?.id, periodType, months],
    queryFn: async (): Promise<ForecastData[]> => {
      if (!tenant) return [];

      const periods: ForecastData[] = [];
      const now = new Date();

      for (let i = months - 1; i >= 0; i--) {
        const refDate = subMonths(now, i);
        const pStart = periodType === 'quarterly' ? startOfQuarter(refDate) : startOfMonth(refDate);
        const pEnd = periodType === 'quarterly' ? endOfQuarter(refDate) : endOfMonth(refDate);

        const startStr = format(pStart, 'yyyy-MM-dd');
        const endStr = format(pEnd, 'yyyy-MM-dd');

        // Get closures (deals) in this period — use correct column names
        const { data: closures } = await supabase
          .from('closures')
          .select('id, amount, deal_probability, payment_status, payment_type, total_value')
          .eq('is_archived', false)
          .is('deleted_at', null)
          .gte('created_at', pStart.toISOString())
          .lte('created_at', pEnd.toISOString());

        const deals = closures || [];
        const isRecurring = (d: any) => d.payment_type && ['monthly','quarterly','yearly','custom'].includes(d.payment_type) && Number(d.total_value || 0) > 0;
        // Effective value: recurring deals contribute their full contract value (total_value)
        const effective = (d: any): number => {
          if (isRecurring(d)) return Number(d.total_value);
          return Number(d.amount || 0);
        };
        // Recurring deals = committed contract value (counts as won). One-time: paid = won.
        const wonDeals = deals.filter(d => d.payment_status === 'paid' || isRecurring(d));
        const lostDeals: typeof deals = [];
        const openDeals = deals.filter(d => d.payment_status !== 'paid' && !isRecurring(d));

        const pipelineValue = openDeals.reduce((sum, d) => sum + effective(d), 0);
        const expectedRevenue = openDeals.reduce((sum, d) => {
          const prob = Number(d.deal_probability) || 50;
          return sum + (effective(d) * prob / 100);
        }, 0);
        const achievementAmount = wonDeals.reduce((sum, d) => sum + effective(d), 0);
        const avgProb = deals.length > 0
          ? deals.reduce((sum, d) => sum + (Number(d.deal_probability) || 0), 0) / deals.length
          : 0;

        // Get target for this period from sales_targets
        const { data: targets } = await supabase
          .from('sales_targets')
          .select('target_amount')
          .gte('month', startStr)
          .lte('month', endStr);

        const targetAmount = (targets || []).reduce((sum, t) => sum + (Number(t.target_amount) || 0), 0);

        periods.push({
          period: periodType === 'quarterly'
            ? `Q${Math.ceil((pStart.getMonth() + 1) / 3)} ${pStart.getFullYear()}`
            : format(pStart, 'MMM yyyy'),
          periodStart: startStr,
          periodEnd: endStr,
          pipelineValue,
          expectedRevenue: Math.round(expectedRevenue),
          targetAmount,
          achievementAmount,
          dealCount: deals.length,
          wonCount: wonDeals.length,
          lostCount: lostDeals.length,
          avgProbability: Math.round(avgProb),
        });
      }

      return periods;
    },
    enabled: !!tenant,
    staleTime: 60000,
  });
};
