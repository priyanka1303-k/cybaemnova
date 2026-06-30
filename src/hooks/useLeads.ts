import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';
import { useAuth } from '@/contexts/AuthContext';
import { useRealtimeSync } from '@/hooks/useRealtimeSync';
import { useTenantFilter } from '@/hooks/useTenantFilter';
import { fireNotificationEmail } from '@/lib/notificationEmail';
import { notifyByRoles } from '@/lib/moduleNotifications';

export const useLeads = () => {
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const { role } = useAuth();
  const { tenantId } = useTenantFilter();

  // Real-time sync for leads table
  useRealtimeSync({
    table: 'leads',
    queryKeys: [['leads']],
    enabled: !!role,
  });
  const { data: leads = [], isLoading, error } = useQuery({
    queryKey: ['leads', role, tenantId],
    enabled: !!role && !!tenantId,
    queryFn: async () => {
      const { data: userData } = await supabase.auth.getUser();
      if (!userData.user) throw new Error('Not authenticated');

      // Lead partners: only their own created leads or assigned via lead_assignments
      if (role === 'lead_partner') {
        const { data: assignedRows } = await supabase
          .from('lead_assignments')
          .select('lead_id')
          .eq('user_id', userData.user.id);

        const assignedLeadIds = (assignedRows || []).map((r: any) => r.lead_id);

        let query = supabase
          .from('leads')
          .select('*')
          .eq('tenant_id', tenantId!)
          .eq('is_archived', false)
          .order('created_at', { ascending: false });

        if (assignedLeadIds.length > 0) {
          query = query.or(
            `created_by_user_id.eq.${userData.user.id},source_created_by.eq.${userData.user.id},id.in.(${assignedLeadIds.join(',')})`
          );
        } else {
          query = query.or(`created_by_user_id.eq.${userData.user.id},source_created_by.eq.${userData.user.id}`);
        }

        const { data, error } = await query;
        if (error) throw error;
        return data;
      }

      // Sales executives: only leads they created, are assigned to (assigned_to), or assigned via lead_assignments
      if (role === 'sales_executive') {
        // Get lead IDs from the assignments junction table
        const { data: assignedRows } = await supabase
          .from('lead_assignments')
          .select('lead_id')
          .eq('user_id', userData.user.id);

        const assignedLeadIds = (assignedRows || []).map((r: any) => r.lead_id);

        let query = supabase
          .from('leads')
          .select('*')
          .eq('tenant_id', tenantId!)
          .eq('is_archived', false)
          .order('created_at', { ascending: false });

        if (assignedLeadIds.length > 0) {
          query = query.or(
            `assigned_to.eq.${userData.user.id},created_by_user_id.eq.${userData.user.id},source_created_by.eq.${userData.user.id},id.in.(${assignedLeadIds.join(',')})`
          );
        } else {
          query = query.or(
            `assigned_to.eq.${userData.user.id},created_by_user_id.eq.${userData.user.id},source_created_by.eq.${userData.user.id}`
          );
        }

        const { data, error } = await query;
        if (error) throw error;
        return data;
      }

      // Marketing roles: only leads assigned via lead_assignments
      if (role === 'digital_marketing' || role === 'marketing_manager') {
        const { data: assignedRows } = await supabase
          .from('lead_assignments')
          .select('lead_id')
          .eq('user_id', userData.user.id);

        const assignedLeadIds = (assignedRows || []).map((r: any) => r.lead_id);

        let query = supabase
          .from('leads')
          .select('*')
          .eq('tenant_id', tenantId!)
          .eq('is_archived', false)
          .order('created_at', { ascending: false });

        if (assignedLeadIds.length > 0) {
          query = query.or(
            `created_by_user_id.eq.${userData.user.id},source_created_by.eq.${userData.user.id},id.in.(${assignedLeadIds.join(',')})`
          );
        } else {
          query = query.or(`created_by_user_id.eq.${userData.user.id},source_created_by.eq.${userData.user.id}`);
        }

        const { data, error } = await query;
        if (error) throw error;
        return data;
      }

      // Admin / branch_manager / tenant_admin / founder / sales_manager: see all leads
      const adminRoles = ['admin', 'branch_manager', 'tenant_admin', 'founder', 'super_admin', 'sales_manager'];
      if (adminRoles.includes(role as string)) {
        const { data, error } = await supabase
          .from('leads')
          .select('*')
          .eq('tenant_id', tenantId!)
          .eq('is_archived', false)
          .order('created_at', { ascending: false });

        if (error) throw error;
        return data;
      }

      // All other roles: only leads they created or are assigned to
      const { data: assignedRows } = await supabase
        .from('lead_assignments')
        .select('lead_id')
        .eq('user_id', userData.user.id);

      const assignedLeadIds = (assignedRows || []).map((r: any) => r.lead_id);

      let fallbackQuery = supabase
        .from('leads')
        .select('*')
        .eq('tenant_id', tenantId!)
        .eq('is_archived', false)
        .order('created_at', { ascending: false });

      if (assignedLeadIds.length > 0) {
        fallbackQuery = fallbackQuery.or(
          `created_by_user_id.eq.${userData.user.id},assigned_to.eq.${userData.user.id},source_created_by.eq.${userData.user.id},id.in.(${assignedLeadIds.join(',')})`
        );
      } else {
        fallbackQuery = fallbackQuery.or(
          `created_by_user_id.eq.${userData.user.id},assigned_to.eq.${userData.user.id},source_created_by.eq.${userData.user.id}`
        );
      }

      const { data, error } = await fallbackQuery;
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
          assigned_to: userData.user.id,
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
    onSuccess: (data: any) => {
      queryClient.invalidateQueries({ queryKey: ['leads'] });
      queryClient.invalidateQueries({ queryKey: ['clients'] });
      toast({ title: 'Prospect created successfully' });

      // Trigger email notification (fire-and-forget)
      supabase.functions.invoke('notify-new-lead', {
        body: {
          lead_id: data.id,
          business_name: data.business_name,
          contact_person: data.contact_person,
          mobile: data.mobile,
          city: data.city,
          lead_source: data.lead_source,
          created_by_user_id: data.created_by_user_id,
        },
      }).catch(err => console.error('Lead notification error:', err));

      // Auto-trigger AI enrichment for the linked prospect (fire-and-forget)
      if (data.prospect_id) {
        setTimeout(() => {
          supabase.functions.invoke('ai-prospect-enrichment', {
            body: {
              prospectId: data.prospect_id,
              enrichmentType: 'full_enrichment',
            },
          }).then(() => {
            queryClient.invalidateQueries({ queryKey: ['ai_prospects'] });
            queryClient.invalidateQueries({ queryKey: ['intelligence_prospects'] });
          }).catch(err => console.error('Auto-enrichment error:', err));
        }, 2000);
      }
    },
    onError: (error: Error) => {
      toast({ title: 'Failed to create prospect', description: error.message, variant: 'destructive' });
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
        const { data: userData } = await supabase.auth.getUser();
        if (userData.user) {
          // Use maybeSingle() and check ALL elevated roles (multi-role support)
          const { data: userRoles } = await supabase
            .from('user_roles')
            .select('role')
            .eq('user_id', userData.user.id);

          const elevated = ['admin', 'tenant_admin', 'founder', 'sales_manager', 'branch_manager'];
          const hasElevatedRole = (userRoles || []).some((r: any) => elevated.includes(r.role));

          if (!hasElevatedRole) {
            throw new Error('This prospect is locked and cannot be edited');
          }
        }
      }

      const { data: userData } = await supabase.auth.getUser();
      const { data, error } = await supabase
        .from('leads')
        .update({ ...leadData, last_updated_by: userData?.user?.id || null })
        .eq('id', id)
        .select()
        .single();

      if (error) throw error;
      return data;
    },
    onSuccess: (data: any) => {
      queryClient.invalidateQueries({ queryKey: ['leads'] });
      toast({ title: 'Prospect updated successfully' });

      // Notify assigned user, creator, and admin roles about lead update
      supabase.auth.getUser().then(({ data: ud }) => {
        if (ud.user && data) {
          const updaterId = ud.user.id;
          // Notify assigned sales exec if different from updater
          const additionalIds = [data.assigned_to, data.created_by_user_id].filter(
            (id: string) => id && id !== updaterId
          );

          notifyByRoles({
            roles: ['admin', 'tenant_admin', 'sales_manager', 'branch_manager'],
            additionalUserIds: additionalIds,
            eventType: 'lead_updated',
            title: '📝 Prospect Updated',
            message: `Prospect "${data.business_name}" has been updated.`,
            module: 'leads',
            entityId: data.id,
            entityType: 'lead',
            tenantId: data.tenant_id || undefined,
          });
        }
      });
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
          call_status: 'won' 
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
      toast({ title: 'Prospect archived successfully' });
    },
    onError: (error: Error) => {
      toast({ title: 'Failed to archive prospect', description: error.message, variant: 'destructive' });
    },
  });

  return { leads, isLoading, error, createLead, updateLead, convertLead, archiveLead };
};
