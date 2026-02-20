import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';
import { useAuth } from '@/contexts/AuthContext';

export const useLeads = () => {
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const { role } = useAuth();

  const { data: leads = [], isLoading, error } = useQuery({
    queryKey: ['leads', role],
    queryFn: async () => {
      const { data: userData } = await supabase.auth.getUser();
      if (!userData.user) throw new Error('Not authenticated');

      // Lead partners: only their own created leads
      if (role === 'lead_partner') {
        const { data, error } = await supabase
          .from('leads')
          .select('*')
          .eq('is_archived', false)
          .eq('created_by_user_id', userData.user.id)
          .order('created_at', { ascending: false });

        if (error) throw error;
        return data;
      }

      // Sales executives: only leads they created or are assigned to
      if (role === 'sales_executive') {
        const { data, error } = await supabase
          .from('leads')
          .select('*')
          .eq('is_archived', false)
          .or(`sales_executive_id.eq.${userData.user.id},created_by_user_id.eq.${userData.user.id}`)
          .order('created_at', { ascending: false });

        if (error) throw error;
        return data;
      }

      // Admin / branch_manager: see all leads with creator profile
      const { data, error } = await supabase
        .from('leads')
        .select('*, creator:profiles!leads_created_by_user_id_fkey(full_name)')
        .eq('is_archived', false)
        .order('created_at', { ascending: false });

      if (error) throw error;
      return data;
    },
  });

  const createLead = useMutation({
    mutationFn: async (leadData: any) => {
      const { data: userData } = await supabase.auth.getUser();
      if (!userData.user) throw new Error('Not authenticated');

      // Check if user is lead_partner
      const { data: userRoleData } = await supabase
        .from('user_roles')
        .select('role')
        .eq('user_id', userData.user.id)
        .single();

      const isPartner = userRoleData?.role === 'lead_partner';

      // Get tenant_id from profile
      const { data: profileData } = await supabase
        .from('profiles')
        .select('tenant_id')
        .eq('id', userData.user.id)
        .single();

      if (!profileData?.tenant_id) throw new Error('No tenant assigned to your profile');

      const { data, error } = await supabase
        .from('leads')
        .insert({ 
          ...leadData, 
          tenant_id: profileData.tenant_id,
          sales_executive_id: userData.user.id,
          partner_id: isPartner ? userData.user.id : (leadData.partner_id || null),
          created_by_user_id: userData.user.id,
          created_by_role: userRoleData?.role || null,
          client_id: leadData.client_id || null,
        })
        .select()
        .single();

      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['leads'] });
      queryClient.invalidateQueries({ queryKey: ['clients'] });
      toast({ title: 'Lead created successfully' });
    },
    onError: (error: Error) => {
      toast({ title: 'Failed to create lead', description: error.message, variant: 'destructive' });
    },
  });

  const updateLead = useMutation({
    mutationFn: async ({ id, ...leadData }: any) => {
      // Check if lead can be edited (state machine enforcement)
      const { data: existingLead, error: fetchError } = await supabase
        .from('leads')
        .select('is_converted, is_archived, call_status')
        .eq('id', id)
        .single();

      if (fetchError) throw fetchError;

      // Converted or archived leads cannot be edited by non-admins
      if (existingLead?.is_converted || existingLead?.is_archived) {
        // Check if user is admin
        const { data: userData } = await supabase.auth.getUser();
        if (userData.user) {
          const { data: userRole } = await supabase
            .from('user_roles')
            .select('role')
            .eq('user_id', userData.user.id)
            .single();

          if (userRole?.role !== 'admin') {
            throw new Error('This lead is locked and cannot be edited');
          }
        }
      }

      const { data, error } = await supabase
        .from('leads')
        .update(leadData)
        .eq('id', id)
        .select()
        .single();

      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['leads'] });
      toast({ title: 'Lead updated successfully' });
    },
    onError: (error: Error) => {
      toast({ title: 'Failed to update lead', description: error.message, variant: 'destructive' });
    },
  });

  // Mark lead as converted (when converting to closure)
  const convertLead = useMutation({
    mutationFn: async (id: string) => {
      const { data, error } = await supabase
        .from('leads')
        .update({ 
          is_converted: true, 
          converted_at: new Date().toISOString(),
          call_status: 'closed' 
        })
        .eq('id', id)
        .select()
        .single();

      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['leads'] });
    },
  });

  // Archive lead (soft delete) - Admin only
  const archiveLead = useMutation({
    mutationFn: async (id: string) => {
      const { data: userData } = await supabase.auth.getUser();
      if (!userData.user) throw new Error('Not authenticated');

      const { data, error } = await supabase.rpc('archive_entity', {
        p_entity_type: 'lead',
        p_entity_id: id,
        p_user_id: userData.user.id,
      });

      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['leads'] });
      toast({ title: 'Lead archived successfully' });
    },
    onError: (error: Error) => {
      toast({ title: 'Failed to archive lead', description: error.message, variant: 'destructive' });
    },
  });

  return { leads, isLoading, error, createLead, updateLead, convertLead, archiveLead };
};
