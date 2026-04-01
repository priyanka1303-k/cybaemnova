import { useState } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';
import { useTenant } from '@/contexts/TenantContext';

interface ZohoBillingOptions {
  planCode: string;
  billingInterval: 'monthly' | 'yearly';
  customerEmail: string;
  customerName: string;
  redirectUrl?: string;
}

export const useZohoBilling = () => {
  const [loading, setLoading] = useState(false);
  const { tenant } = useTenant();
  const { toast } = useToast();

  const createSubscription = async (options: ZohoBillingOptions) => {
    if (!tenant) {
      toast({ title: 'No active tenant', variant: 'destructive' });
      return null;
    }

    setLoading(true);
    try {
      const { data, error } = await supabase.functions.invoke('zoho-billing', {
        body: {
          action: 'create_subscription',
          tenant_id: tenant.id,
          plan_code: options.planCode,
          customer_email: options.customerEmail,
          customer_name: options.customerName,
          billing_interval: options.billingInterval,
          redirect_url: options.redirectUrl || `${window.location.origin}/billing?zoho=success`,
        },
      });

      if (error) throw error;

      if (data?.payment_url) {
        window.location.href = data.payment_url;
      } else {
        toast({ title: 'Zoho subscription initiated', description: data?.message || 'Check your email for payment link' });
      }

      return data;
    } catch (err: any) {
      toast({ title: 'Zoho billing error', description: err.message, variant: 'destructive' });
      return null;
    } finally {
      setLoading(false);
    }
  };

  const cancelSubscription = async (zohoSubscriptionId: string, cancelAtEnd = true) => {
    setLoading(true);
    try {
      const { data, error } = await supabase.functions.invoke('zoho-billing', {
        body: {
          action: 'cancel_subscription',
          zoho_subscription_id: zohoSubscriptionId,
          cancel_at_end: cancelAtEnd,
        },
      });

      if (error) throw error;
      toast({ title: 'Subscription cancelled', description: data?.message });
      return data;
    } catch (err: any) {
      toast({ title: 'Cancellation failed', description: err.message, variant: 'destructive' });
      return null;
    } finally {
      setLoading(false);
    }
  };

  const checkStatus = async (zohoSubscriptionId: string) => {
    try {
      const { data, error } = await supabase.functions.invoke('zoho-billing', {
        body: {
          action: 'check_status',
          zoho_subscription_id: zohoSubscriptionId,
        },
      });
      if (error) throw error;
      return data?.subscription;
    } catch {
      return null;
    }
  };

  return { createSubscription, cancelSubscription, checkStatus, loading };
};
