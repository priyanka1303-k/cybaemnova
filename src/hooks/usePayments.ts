import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';

export interface PaymentTransaction {
  id: string;
  closure_id: string;
  amount: number;
  payment_gateway: string;
  transaction_id: string | null;
  status: string;
  gateway_response: Record<string, any> | null;
  created_at: string;
  updated_at: string;
}

export const usePayments = (closureId?: string) => {
  const queryClient = useQueryClient();
  const { toast } = useToast();

  const { data: payments = [], isLoading } = useQuery({
    queryKey: ['payment_transactions', closureId],
    queryFn: async () => {
      let query = supabase.from('payment_transactions').select('*').order('created_at', { ascending: false });
      if (closureId) {
        query = query.eq('closure_id', closureId);
      }
      const { data, error } = await query;
      if (error) throw error;
      return data as PaymentTransaction[];
    },
    enabled: !!closureId || closureId === undefined,
  });

  const createPayment = useMutation({
    mutationFn: async (paymentData: {
      closure_id: string;
      amount: number;
      payment_gateway: string;
      transaction_id?: string;
      status?: string;
      gateway_response?: Record<string, any>;
    }) => {
      const { data, error } = await supabase
        .from('payment_transactions')
        .insert({
          ...paymentData,
          status: paymentData.status || 'pending',
        })
        .select()
        .single();
      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['payment_transactions'] });
      toast({ title: 'Payment initiated' });
    },
    onError: (error: Error) => {
      toast({ title: 'Payment failed', description: error.message, variant: 'destructive' });
    },
  });

  const updatePaymentStatus = useMutation({
    mutationFn: async ({ id, status, transaction_id, gateway_response }: {
      id: string;
      status: string;
      transaction_id?: string;
      gateway_response?: Record<string, any>;
    }) => {
      const { data, error } = await supabase
        .from('payment_transactions')
        .update({ status, transaction_id, gateway_response })
        .eq('id', id)
        .select()
        .single();
      if (error) throw error;
      return data;
    },
    onSuccess: async (data) => {
      queryClient.invalidateQueries({ queryKey: ['payment_transactions'] });
      queryClient.invalidateQueries({ queryKey: ['closures'] });
      
      // Update closure payment status if payment is successful
      if (data.status === 'success') {
        // Calculate total paid for this closure
        const { data: payments } = await supabase
          .from('payment_transactions')
          .select('amount')
          .eq('closure_id', data.closure_id)
          .eq('status', 'success');
        
        const totalPaid = payments?.reduce((sum, p) => sum + p.amount, 0) || 0;
        
        // Get closure amount
        const { data: closure } = await supabase
          .from('closures')
          .select('amount')
          .eq('id', data.closure_id)
          .single();
        
        if (closure) {
          const newStatus = totalPaid >= closure.amount ? 'paid' : totalPaid > 0 ? 'partial' : 'pending';
          await supabase
            .from('closures')
            .update({ payment_status: newStatus })
            .eq('id', data.closure_id);
        }
      }
      
      toast({ title: 'Payment status updated' });
    },
    onError: (error: Error) => {
      toast({ title: 'Failed to update payment', description: error.message, variant: 'destructive' });
    },
  });

  const getTotalPaid = (closureId: string) => {
    return payments
      .filter(p => p.closure_id === closureId && p.status === 'success')
      .reduce((sum, p) => sum + p.amount, 0);
  };

  return { payments, isLoading, createPayment, updatePaymentStatus, getTotalPaid };
};

export const usePaymentHistory = () => {
  return useQuery({
    queryKey: ['all_payment_transactions'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('payment_transactions')
        .select(`
          *,
          closures:closure_id (
            business_name,
            deal_number,
            amount,
            currency
          )
        `)
        .order('created_at', { ascending: false });
      if (error) throw error;
      return data;
    },
  });
};
