import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';

export interface PricingGuardrail {
  id: string;
  tenant_id: string | null;
  service_id: string;
  currency: string;
  minimum_price: number;
  recommended_min: number | null;
  recommended_max: number | null;
  maximum_price: number | null;
  requires_approval_below_min: boolean;
  approval_role: string;
  is_active: boolean;
  service?: { id: string; name: string } | null;
}

export interface PricingViolation {
  id: string;
  quotation_id: string;
  service_id: string;
  violation_type: string;
  quoted_price: number;
  guardrail_price: number;
  variance_percent: number;
  requires_approval: boolean;
  approval_status: string;
  approved_by: string | null;
  approved_at: string | null;
  notes: string | null;
  created_at: string;
}

export const usePricingGuardrails = () => {
  const queryClient = useQueryClient();
  const { toast } = useToast();

  const { data: guardrails = [], isLoading } = useQuery({
    queryKey: ['pricing-guardrails'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('service_pricing_guardrails')
        .select(`
          *,
          service:services(id, name)
        `)
        .order('created_at', { ascending: true });
      if (error) throw error;
      return data as unknown as PricingGuardrail[];
    },
  });

  const createGuardrail = useMutation({
    mutationFn: async (guardrail: Omit<PricingGuardrail, 'id' | 'tenant_id' | 'service'>) => {
      const { data, error } = await supabase
        .from('service_pricing_guardrails')
        .insert(guardrail)
        .select()
        .single();
      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['pricing-guardrails'] });
      toast({ title: 'Pricing guardrail created' });
    },
    onError: (error: Error) => {
      toast({ title: 'Failed to create guardrail', description: error.message, variant: 'destructive' });
    },
  });

  const updateGuardrail = useMutation({
    mutationFn: async ({ id, ...updates }: { id: string } & Partial<PricingGuardrail>) => {
      const { data, error } = await supabase
        .from('service_pricing_guardrails')
        .update({ ...updates, updated_at: new Date().toISOString() })
        .eq('id', id)
        .select()
        .single();
      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['pricing-guardrails'] });
      toast({ title: 'Pricing guardrail updated' });
    },
  });

  const deleteGuardrail = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase
        .from('service_pricing_guardrails')
        .delete()
        .eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['pricing-guardrails'] });
      toast({ title: 'Pricing guardrail deleted' });
    },
  });

  // Validate pricing against guardrails
  const validatePricing = (
    serviceId: string, 
    price: number, 
    currency: string = 'INR'
  ): { isValid: boolean; violation?: { type: string; guardrailPrice: number; variance: number } } => {
    const guardrail = guardrails.find(
      g => g.service_id === serviceId && g.currency === currency && g.is_active
    );

    if (!guardrail) {
      return { isValid: true };
    }

    if (price < guardrail.minimum_price) {
      const variance = ((guardrail.minimum_price - price) / guardrail.minimum_price) * 100;
      return {
        isValid: false,
        violation: {
          type: 'below_minimum',
          guardrailPrice: guardrail.minimum_price,
          variance,
        },
      };
    }

    if (guardrail.maximum_price && price > guardrail.maximum_price) {
      const variance = ((price - guardrail.maximum_price) / guardrail.maximum_price) * 100;
      return {
        isValid: false,
        violation: {
          type: 'above_maximum',
          guardrailPrice: guardrail.maximum_price,
          variance,
        },
      };
    }

    return { isValid: true };
  };

  const getGuardrailForService = (serviceId: string, currency: string = 'INR') => {
    return guardrails.find(
      g => g.service_id === serviceId && g.currency === currency && g.is_active
    );
  };

  return {
    guardrails,
    isLoading,
    createGuardrail,
    updateGuardrail,
    deleteGuardrail,
    validatePricing,
    getGuardrailForService,
  };
};

// Hook for pricing violations
export const usePricingViolations = (quotationId?: string) => {
  const { data: violations = [], isLoading } = useQuery({
    queryKey: ['pricing-violations', quotationId],
    queryFn: async () => {
      if (!quotationId) return [];
      const { data, error } = await supabase
        .from('quotation_pricing_violations')
        .select('*')
        .eq('quotation_id', quotationId)
        .order('created_at', { ascending: false });
      if (error) throw error;
      return data as PricingViolation[];
    },
    enabled: !!quotationId,
  });

  return { violations, isLoading };
};
