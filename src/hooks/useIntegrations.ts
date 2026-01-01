import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';

export const useIntegrations = () => {
  const queryClient = useQueryClient();
  const { toast } = useToast();

  const { data: integrations = [], isLoading } = useQuery({
    queryKey: ['integration_settings'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('integration_settings')
        .select('*')
        .order('integration_name');
      if (error) throw error;
      return data;
    },
  });

  const updateIntegration = useMutation({
    mutationFn: async ({ id, is_enabled }: { id: string; is_enabled?: boolean }) => {
      const { error } = await supabase
        .from('integration_settings')
        .update({ is_enabled })
        .eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['integration_settings'] });
      toast({ title: 'Integration updated' });
    },
    onError: (error: Error) => {
      toast({ title: 'Failed to update integration', description: error.message, variant: 'destructive' });
    },
  });

  const regenerateSecret = useMutation({
    mutationFn: async (id: string) => {
      // Generate a new random secret
      const newSecret = Array.from(crypto.getRandomValues(new Uint8Array(32)))
        .map(b => b.toString(16).padStart(2, '0'))
        .join('');
      
      const { error } = await supabase
        .from('integration_settings')
        .update({ webhook_secret: newSecret })
        .eq('id', id);
      if (error) throw error;
      return newSecret;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['integration_settings'] });
      toast({ title: 'Webhook secret regenerated' });
    },
    onError: (error: Error) => {
      toast({ title: 'Failed to regenerate secret', description: error.message, variant: 'destructive' });
    },
  });

  return { integrations, isLoading, updateIntegration, regenerateSecret };
};

export const useLeadSourceStats = () => {
  return useQuery({
    queryKey: ['lead_source_stats'],
    queryFn: async () => {
      const { data: leads, error } = await supabase
        .from('leads')
        .select('lead_source, call_status, created_at');
      
      if (error) throw error;

      const sources = ['google_ads', 'meta', 'telecalling', 'whatsapp', 'referral'];
      const stats: Record<string, { total: number; closed: number; conversionRate: number; thisMonth: number }> = {};

      const now = new Date();
      const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);

      sources.forEach(source => {
        const sourceLeads = leads?.filter(l => l.lead_source === source) || [];
        const closedLeads = sourceLeads.filter(l => l.call_status === 'closed');
        const thisMonthLeads = sourceLeads.filter(l => new Date(l.created_at) >= startOfMonth);

        stats[source] = {
          total: sourceLeads.length,
          closed: closedLeads.length,
          conversionRate: sourceLeads.length > 0 ? (closedLeads.length / sourceLeads.length) * 100 : 0,
          thisMonth: thisMonthLeads.length,
        };
      });

      return stats;
    },
  });
};
