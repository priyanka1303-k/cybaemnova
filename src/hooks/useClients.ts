import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { toast } from '@/hooks/use-toast';
import { useRealtimeSync } from '@/hooks/useRealtimeSync';
import { useTenantFilter } from '@/hooks/useTenantFilter';

export interface Client {
  id: string;
  tenant_id: string;
  business_name: string;
  contact_person: string | null;
  mobile: string;
  email: string | null;
  city: string | null;
  website_url: string | null;
  industry_id: string | null;
  company_size: string | null;
  primary_sales_executive_id: string | null;
  assigned_relationship_manager_id: string | null;
  total_revenue_collected: number;
  total_deals_count: number;
  average_deal_size: number;
  first_purchase_date: string | null;
  last_purchase_date: string | null;
  client_age_months: number;
  clv_actual: number;
  clv_trend: 'up' | 'stable' | 'down';
  purchase_frequency_per_year: number;
  payment_reliability_score: number;
  avg_payment_delay_days: number;
  status: 'active' | 'inactive' | 'churned' | 'merged';
  merged_into_client_id: string | null;
  created_at: string;
  updated_at: string;
  // Joined data
  industries?: { id: string; name: string } | null;
  profiles?: { id: string; full_name: string } | null;
}

export interface ClientContact {
  id: string;
  client_id: string;
  contact_name: string;
  role_title: string | null;
  mobile: string | null;
  email: string | null;
  is_primary: boolean;
  is_decision_maker: boolean;
  last_call_date: string | null;
  last_meeting_date: string | null;
  total_interactions: number;
  notes: string | null;
  is_active: boolean;
}

export interface ClientAIRecommendation {
  id: string;
  client_id: string;
  recommendation_type: string;
  recommended_service_id: string | null;
  recommended_package: string | null;
  reasoning: string | null;
  confidence_score: number | null;
  expected_revenue_min: number | null;
  expected_revenue_max: number | null;
  status: 'pending' | 'accepted' | 'ignored' | 'expired';
  generated_at: string;
  expires_at: string;
  services?: { id: string; name: string } | null;
}

export interface DuplicateClient {
  client_a_id: string;
  client_a_name: string;
  client_b_id: string;
  client_b_name: string;
  match_reason: string;
  confidence: number;
}

export const useClients = () => {
  const { user, role } = useAuth();
  const queryClient = useQueryClient();
  const { tenantId } = useTenantFilter();

  // Real-time sync for clients table
  useRealtimeSync({
    table: 'clients',
    queryKeys: [['clients']],
    enabled: !!user,
  });

  // Fetch all clients
  const { data: clients = [], isLoading } = useQuery({
    queryKey: ['clients', role, tenantId],
    queryFn: async () => {
      // Sales executives & lead partners: clients they are primary on OR linked via deals
      if ((role === 'sales_executive' || role === 'lead_partner') && user) {
        // Get clients where user is primary sales executive
        const { data: primaryClients, error: primaryError } = await supabase
          .from('clients')
          .select(`*, industries(id, name)`)
          .eq('tenant_id', tenantId!)
          .eq('status', 'active')
          .eq('primary_sales_executive_id', user.id)
          .order('clv_actual', { ascending: false });

        if (primaryError) throw primaryError;

        // Get client IDs linked via closures (deals)
        const { data: dealLinks, error: dealError } = await supabase
          .from('closures')
          .select('client_id')
          .eq('sales_executive_id', user.id);

        if (dealError) throw dealError;

        const dealClientIds = (dealLinks || [])
          .map(d => d.client_id)
          .filter((id): id is string => !!id);

        // Fetch deal-linked clients not already in primary list
        const primaryIds = new Set((primaryClients || []).map(c => c.id));
        const missingIds = dealClientIds.filter(id => !primaryIds.has(id));

        let dealClients: Client[] = [];
        if (missingIds.length > 0) {
          const { data, error } = await supabase
            .from('clients')
            .select(`*, industries(id, name)`)
            .eq('status', 'active')
            .in('id', missingIds)
            .order('clv_actual', { ascending: false });

          if (error) throw error;
          dealClients = (data || []) as unknown as Client[];
        }

        return [...(primaryClients as unknown as Client[]), ...dealClients];
      }

      // Admin / branch_manager / founder / others: all clients
      const { data, error } = await supabase
        .from('clients')
        .select(`*, industries(id, name)`)
        .eq('tenant_id', tenantId!)
        .eq('status', 'active')
        .order('clv_actual', { ascending: false });

      if (error) throw error;
      return data as unknown as Client[];
    },
    enabled: !!user && !!tenantId,
  });

  // Fetch single client with details
  const useClient = (clientId: string | undefined) => {
    return useQuery({
      queryKey: ['clients', clientId],
      queryFn: async () => {
        if (!clientId) return null;
        
        const { data, error } = await supabase
          .from('clients')
          .select(`
            *,
            industries(id, name)
          `)
          .eq('id', clientId)
          .single();

        if (error) throw error;
        return data as unknown as Client;
      },
      enabled: !!clientId && !!user,
    });
  };

  // Fetch client contacts
  const useClientContacts = (clientId: string | undefined) => {
    return useQuery({
      queryKey: ['client_contacts', clientId],
      queryFn: async () => {
        if (!clientId) return [];
        
        const { data, error } = await supabase
          .from('client_contacts')
          .select('*')
          .eq('client_id', clientId)
          .eq('is_active', true)
          .order('is_primary', { ascending: false });

        if (error) throw error;
        return data as ClientContact[];
      },
      enabled: !!clientId && !!user,
    });
  };

  // Fetch client deals (closures)
  const useClientDeals = (clientId: string | undefined) => {
    return useQuery({
      queryKey: ['client_deals', clientId],
      queryFn: async () => {
        if (!clientId) return [];
        
        const { data, error } = await supabase
          .from('closures')
          .select('*')
          .eq('client_id', clientId)
          .order('created_at', { ascending: false });

        if (error) throw error;
        return data;
      },
      enabled: !!clientId && !!user,
    });
  };

  // Fetch AI recommendations for client
  const useClientRecommendations = (clientId: string | undefined) => {
    return useQuery({
      queryKey: ['client_recommendations', clientId],
      queryFn: async () => {
        if (!clientId) return [];
        
        const { data, error } = await supabase
          .from('client_ai_recommendations')
          .select(`
            *,
            services:recommended_service_id(id, name)
          `)
          .eq('client_id', clientId)
          .eq('status', 'pending')
          .gte('expires_at', new Date().toISOString())
          .order('confidence_score', { ascending: false });

        if (error) throw error;
        return data as ClientAIRecommendation[];
      },
      enabled: !!clientId && !!user,
    });
  };

  // Fetch duplicate clients (admin only)
  const useDuplicateClients = () => {
    return useQuery({
      queryKey: ['duplicate_clients'],
      queryFn: async () => {
        const { data, error } = await supabase.rpc('detect_duplicate_clients');
        if (error) throw error;
        return data as DuplicateClient[];
      },
      enabled: role === 'admin',
    });
  };

  // Create client
  const createClient = useMutation({
    mutationFn: async (clientData: Omit<Client, 'id' | 'created_at' | 'updated_at' | 'industries' | 'profiles'>) => {
      const { data: authData } = await supabase.auth.getUser();
      if (!authData.user) throw new Error('Not authenticated');

      // Resolve tenant_id from profile
      const { data: profile } = await supabase
        .from('profiles')
        .select('tenant_id')
        .eq('id', authData.user.id)
        .single();

      if (!profile?.tenant_id) throw new Error('No tenant assigned to your profile');

      const { data: result, error } = await supabase
        .from('clients')
        .insert([{
          ...clientData,
          tenant_id: profile.tenant_id,
          primary_sales_executive_id: clientData.primary_sales_executive_id || authData.user.id,
        }])
        .select()
        .single();

      if (error) throw error;
      return result;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['clients'] });
      queryClient.invalidateQueries({ queryKey: ['clients-selector'] });
      toast({ title: 'Client created successfully' });
    },
    onError: (error: Error) => {
      toast({ title: 'Error creating client', description: error.message, variant: 'destructive' });
    },
  });

  // Update client
  const updateClient = useMutation({
    mutationFn: async ({ id, ...data }: Partial<Client> & { id: string }) => {
      const { data: result, error } = await supabase
        .from('clients')
        .update(data)
        .eq('id', id)
        .select()
        .single();

      if (error) throw error;
      return result;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['clients'] });
      toast({ title: 'Client updated successfully' });
    },
    onError: (error: Error) => {
      toast({ title: 'Error updating client', description: error.message, variant: 'destructive' });
    },
  });

  // Delete client (soft delete by setting status to inactive)
  const deleteClient = useMutation({
    mutationFn: async (clientId: string) => {
      const { error } = await supabase
        .from('clients')
        .update({ status: 'inactive' })
        .eq('id', clientId);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['clients'] });
      toast({ title: 'Client removed successfully' });
    },
    onError: (error: Error) => {
      toast({ title: 'Error removing client', description: error.message, variant: 'destructive' });
    },
  });

  // Calculate CLV
  const calculateCLV = useMutation({
    mutationFn: async (clientId: string) => {
      const { data, error } = await supabase.rpc('calculate_client_clv', {
        p_client_id: clientId,
      });

      if (error) throw error;
      return data;
    },
    onSuccess: (_, clientId) => {
      queryClient.invalidateQueries({ queryKey: ['clients'] });
      queryClient.invalidateQueries({ queryKey: ['clients', clientId] });
      toast({ title: 'CLV calculated successfully' });
    },
    onError: (error: Error) => {
      toast({ title: 'Error calculating CLV', description: error.message, variant: 'destructive' });
    },
  });

  // Add contact
  const addContact = useMutation({
    mutationFn: async (contactData: Omit<ClientContact, 'id'>) => {
      const { data: result, error } = await supabase
        .from('client_contacts')
        .insert([contactData])
        .select()
        .single();

      if (error) throw error;
      return result;
    },
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ['client_contacts', variables.client_id] });
      toast({ title: 'Contact added successfully' });
    },
    onError: (error: Error) => {
      toast({ title: 'Error adding contact', description: error.message, variant: 'destructive' });
    },
  });

  // Update recommendation status
  const updateRecommendation = useMutation({
    mutationFn: async ({ id, status, notes }: { id: string; status: 'accepted' | 'ignored'; notes?: string }) => {
      const { error } = await supabase
        .from('client_ai_recommendations')
        .update({
          status,
          actioned_at: new Date().toISOString(),
          actioned_by: user?.id,
          action_notes: notes,
        })
        .eq('id', id);

      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['client_recommendations'] });
      toast({ title: 'Recommendation updated' });
    },
    onError: (error: Error) => {
      toast({ title: 'Error updating recommendation', description: error.message, variant: 'destructive' });
    },
  });

  // Top CLV clients
  const topCLVClients = clients?.slice(0, 10) || [];
  
  // CLV statistics
  const clvStats = {
    totalCLV: clients?.reduce((acc, c) => acc + (c.clv_actual || 0), 0) || 0,
    avgCLV: clients?.length ? (clients.reduce((acc, c) => acc + (c.clv_actual || 0), 0) / clients.length) : 0,
    trendingUp: clients?.filter(c => c.clv_trend === 'up').length || 0,
    trendingDown: clients?.filter(c => c.clv_trend === 'down').length || 0,
  };

  return {
    clients,
    isLoading,
    useClient,
    useClientContacts,
    useClientDeals,
    useClientRecommendations,
    useDuplicateClients,
    createClient,
    updateClient,
    deleteClient,
    calculateCLV,
    addContact,
    updateRecommendation,
    topCLVClients,
    clvStats,
  };
};
