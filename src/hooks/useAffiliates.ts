import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';

export interface Affiliate {
  id: string;
  user_id: string | null;
  name: string;
  email: string;
  phone: string | null;
  affiliate_code: string;
  referral_link: string;
  commission_type: string;
  commission_rate: number;
  commission_currency: string;
  status: string;
  total_clicks: number;
  total_conversions: number;
  total_earnings: number;
  total_paid: number;
  fraud_score: number;
  notes: string | null;
  created_at: string;
}

export interface Conversion {
  id: string;
  affiliate_id: string;
  converted_email: string;
  conversion_type: string;
  order_amount: number;
  commission_amount: number;
  commission_type: string;
  status: string;
  fraud_flags: string[];
  created_at: string;
}

export interface Payout {
  id: string;
  affiliate_id: string;
  amount: number;
  currency: string;
  payout_method: string;
  status: string;
  requested_at: string;
  paid_at: string | null;
  transaction_reference: string | null;
  rejection_reason: string | null;
}

export const useAffiliates = () => {
  const queryClient = useQueryClient();
  const { toast } = useToast();

  const { data: affiliates = [], isLoading } = useQuery({
    queryKey: ['affiliates'],
    queryFn: async () => {
      const { data, error } = await (supabase as any)
        .from('affiliates')
        .select('*')
        .order('created_at', { ascending: false });
      if (error) throw error;
      return data as Affiliate[];
    },
  });

  const createAffiliate = useMutation({
    mutationFn: async (input: {
      name: string; email: string; phone?: string;
      commission_type?: string; commission_rate?: number;
    }) => {
      const code = input.name.toLowerCase().replace(/[^a-z0-9]/g, '') + '-' + Math.random().toString(36).slice(2, 8);
      const origin = window.location.origin;
      const { data, error } = await (supabase as any)
        .from('affiliates')
        .insert({
          ...input,
          affiliate_code: code,
          referral_link: `${origin}/register?ref=${code}`,
          status: 'pending',
        })
        .select()
        .single();
      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['affiliates'] });
      toast({ title: 'Affiliate created' });
    },
    onError: (e: Error) => {
      toast({ title: 'Error', description: e.message, variant: 'destructive' });
    },
  });

  const updateStatus = useMutation({
    mutationFn: async ({ id, status }: { id: string; status: string }) => {
      const updates: any = { status, updated_at: new Date().toISOString() };
      if (status === 'active') {
        const { data: userData } = await supabase.auth.getUser();
        updates.approved_by = userData.user?.id;
        updates.approved_at = new Date().toISOString();
      }
      const { error } = await (supabase as any)
        .from('affiliates')
        .update(updates)
        .eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['affiliates'] });
      toast({ title: 'Affiliate status updated' });
    },
  });

  return { affiliates, isLoading, createAffiliate, updateStatus };
};

export const useConversions = (affiliateId?: string) => {
  const { data: conversions = [], isLoading } = useQuery({
    queryKey: ['conversions', affiliateId],
    queryFn: async () => {
      let query = (supabase as any)
        .from('referral_conversions')
        .select('*')
        .order('created_at', { ascending: false });
      if (affiliateId) query = query.eq('affiliate_id', affiliateId);
      const { data, error } = await query;
      if (error) throw error;
      return data as Conversion[];
    },
  });

  return { conversions, isLoading };
};

export const usePayouts = (affiliateId?: string) => {
  const queryClient = useQueryClient();
  const { toast } = useToast();

  const { data: payouts = [], isLoading } = useQuery({
    queryKey: ['payouts', affiliateId],
    queryFn: async () => {
      let query = (supabase as any)
        .from('affiliate_payouts')
        .select('*')
        .order('created_at', { ascending: false });
      if (affiliateId) query = query.eq('affiliate_id', affiliateId);
      const { data, error } = await query;
      if (error) throw error;
      return data as Payout[];
    },
  });

  const requestPayout = useMutation({
    mutationFn: async (input: { affiliate_id: string; amount: number; payout_method?: string; payout_details?: any }) => {
      const { data, error } = await (supabase as any)
        .from('affiliate_payouts')
        .insert({ ...input, status: 'requested' })
        .select()
        .single();
      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['payouts'] });
      toast({ title: 'Payout requested' });
    },
    onError: (e: Error) => {
      toast({ title: 'Error', description: e.message, variant: 'destructive' });
    },
  });

  const updatePayoutStatus = useMutation({
    mutationFn: async ({ id, status, transaction_reference, rejection_reason }: {
      id: string; status: string; transaction_reference?: string; rejection_reason?: string;
    }) => {
      const updates: any = { status };
      if (status === 'paid') {
        updates.paid_at = new Date().toISOString();
        updates.transaction_reference = transaction_reference;
        const { data: userData } = await supabase.auth.getUser();
        updates.approved_by = userData.user?.id;
        updates.approved_at = new Date().toISOString();
      }
      if (status === 'rejected') updates.rejection_reason = rejection_reason;
      if (status === 'approved') {
        const { data: userData } = await supabase.auth.getUser();
        updates.approved_by = userData.user?.id;
        updates.approved_at = new Date().toISOString();
      }
      const { error } = await (supabase as any)
        .from('affiliate_payouts')
        .update(updates)
        .eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['payouts'] });
      toast({ title: 'Payout updated' });
    },
  });

  return { payouts, isLoading, requestPayout, updatePayoutStatus };
};
