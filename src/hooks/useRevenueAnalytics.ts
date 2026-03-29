import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';

export interface RevenueByCountry {
  country_code: string;
  currency: string;
  invoice_count: number;
  total_revenue: number;
  total_tax: number;
  current_month_revenue: number;
}

export interface MrrData {
  month: string;
  currency: string;
  country_code: string;
  active_tenants: number;
  mrr: number;
}

export const useRevenueAnalytics = () => {
  const revenueByCountry = useQuery({
    queryKey: ['revenue-by-country'],
    queryFn: async () => {
      const { data, error } = await (supabase as any)
        .from('v_revenue_by_country')
        .select('*');
      if (error) throw error;
      return (data || []) as RevenueByCountry[];
    },
  });

  const mrrTracking = useQuery({
    queryKey: ['mrr-tracking'],
    queryFn: async () => {
      const { data, error } = await (supabase as any)
        .from('v_mrr_tracking')
        .select('*')
        .order('month', { ascending: true });
      if (error) throw error;
      return (data || []) as MrrData[];
    },
  });

  const invoiceStats = useQuery({
    queryKey: ['invoice-stats'],
    queryFn: async () => {
      const { data, error } = await (supabase as any)
        .from('tenant_invoices')
        .select('status, total_amount, currency, country_code, created_at');
      if (error) throw error;
      
      const invoices = data || [];
      const totalRevenue = invoices
        .filter((i: any) => i.status === 'paid')
        .reduce((s: number, i: any) => s + Number(i.total_amount || 0), 0);
      const pendingRevenue = invoices
        .filter((i: any) => i.status === 'pending' || i.status === 'sent')
        .reduce((s: number, i: any) => s + Number(i.total_amount || 0), 0);
      const overdueCount = invoices.filter((i: any) => i.status === 'overdue').length;

      // Calculate MRR (latest month paid subscription invoices)
      const now = new Date();
      const thisMonth = invoices.filter((i: any) => {
        const d = new Date(i.created_at);
        return d.getMonth() === now.getMonth() && d.getFullYear() === now.getFullYear() && i.status === 'paid';
      });
      const mrr = thisMonth.reduce((s: number, i: any) => s + Number(i.total_amount || 0), 0);

      return {
        totalRevenue,
        pendingRevenue,
        overdueCount,
        totalInvoices: invoices.length,
        mrr,
        arr: mrr * 12,
      };
    },
  });

  return { revenueByCountry, mrrTracking, invoiceStats };
};
