import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useTenant } from '@/contexts/TenantContext';
import { useToast } from '@/hooks/use-toast';

export interface ClientSubscription {
  id: string;
  tenant_id: string;
  client_id: string;
  closure_id: string | null;
  subscription_name: string;
  subscription_type: string;
  billing_interval: string;
  amount: number;
  currency: string;
  start_date: string;
  next_billing_date: string | null;
  end_date: string | null;
  auto_invoice: boolean;
  status: string;
  renewal_reminder_days: number;
  notes: string | null;
  created_by: string | null;
  created_at: string;
  clients?: { company_name: string; contact_person: string } | null;
}

export const useClientSubscriptions = () => {
  const { tenant } = useTenant();
  const queryClient = useQueryClient();
  const { toast } = useToast();

  const { data: subscriptions = [], isLoading } = useQuery({
    queryKey: ['client-subscriptions', tenant?.id],
    queryFn: async () => {
      const { data, error } = await (supabase as any)
        .from('client_subscriptions')
        .select('*, clients(company_name, contact_person)')
        .order('created_at', { ascending: false });
      if (error) throw error;
      return data as unknown as ClientSubscription[];
    },
    enabled: !!tenant,
  });

  const createSubscription = useMutation({
    mutationFn: async (sub: {
      client_id: string;
      subscription_name: string;
      subscription_type: string;
      billing_interval: string;
      amount: number;
      currency?: string;
      start_date: string;
      end_date?: string;
      auto_invoice?: boolean;
      renewal_reminder_days?: number;
      notes?: string;
    }) => {
      const { data: userData } = await supabase.auth.getUser();
      if (!userData.user || !tenant) throw new Error('Not authenticated');

      // Calculate next billing date
      const start = new Date(sub.start_date);
      const intervalMonths = { monthly: 1, quarterly: 3, half_yearly: 6, yearly: 12 }[sub.billing_interval] || 1;
      const nextBilling = new Date(start);
      nextBilling.setMonth(nextBilling.getMonth() + intervalMonths);

      const { data, error } = await (supabase as any)
        .from('client_subscriptions')
        .insert({
          ...sub,
          tenant_id: tenant.id,
          created_by: userData.user.id,
          next_billing_date: nextBilling.toISOString().split('T')[0],
        })
        .select()
        .single();
      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['client-subscriptions'] });
      toast({ title: 'Subscription created' });
    },
    onError: (e: Error) => toast({ title: 'Failed', description: e.message, variant: 'destructive' }),
  });

  const updateStatus = useMutation({
    mutationFn: async ({ id, status }: { id: string; status: string }) => {
      const { error } = await (supabase as any)
        .from('client_subscriptions')
        .update({ status, updated_at: new Date().toISOString() })
        .eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['client-subscriptions'] });
      toast({ title: 'Subscription updated' });
    },
  });

  // Stats
  const activeCount = subscriptions.filter(s => s.status === 'active').length;
  const totalMRR = subscriptions
    .filter(s => s.status === 'active')
    .reduce((sum, s) => {
      const monthly = { monthly: 1, quarterly: 3, half_yearly: 6, yearly: 12 }[s.billing_interval] || 1;
      return sum + (s.amount / monthly);
    }, 0);

  const upcomingRenewals = subscriptions.filter(s => {
    if (s.status !== 'active' || !s.next_billing_date) return false;
    const diff = (new Date(s.next_billing_date).getTime() - Date.now()) / (1000 * 60 * 60 * 24);
    return diff <= 30 && diff >= 0;
  });

  return {
    subscriptions, isLoading, createSubscription, updateStatus,
    activeCount, totalMRR, upcomingRenewals,
  };
};
