import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';
import { useAuth } from '@/contexts/AuthContext';
import { useRealtimeSync } from '@/hooks/useRealtimeSync';
import { useTenantFilter } from '@/hooks/useTenantFilter';
import { fireNotificationEmail } from '@/lib/notificationEmail';
import { notifyByRoles } from '@/lib/moduleNotifications';

import { 
  fireCrmLeadCreatedNotify, 
  fireCrmLeadStatusNotify, 
  fireCrmLeadAssignedNotify, 
  fireCrmLeadUpdatedNotify 
} from '@/lib/crmNotify';

export const useLeads = () => {
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const { role, roles: authRoles = [] } = useAuth();
  const { tenantId } = useTenantFilter();

  const userRoles = (authRoles.length > 0 ? authRoles : (role ? [role] : [])) as string[];

  // Real-time sync for leads table
  useRealtimeSync({
    table: 'leads',
    queryKeys: [['leads']],
    enabled: !!role,
  });

  const { data: leads = [], isLoading, error } = useQuery({
    queryKey: ['leads', userRoles.join(','), tenantId],
    enabled: !!role && !!tenantId,
    queryFn: async () => {
      const { data: userData } = await supabase.auth.getUser();
      if (!userData.user) throw new Error('Not authenticated');

      const adminRoles = ['admin', 'branch_manager', 'tenant_admin', 'founder', 'super_admin', 'sales_manager'];
      const hasAdminAccess = userRoles.some(r => adminRoles.includes(r));

      let fetchedLeads: any[] = [];

      if (hasAdminAccess) {
        const { data, error } = await supabase
          .from('leads')
          .select('*')
          .eq('tenant_id', tenantId!)
          .eq('is_archived', false)
          .order('created_at', { ascending: false });

        if (error) throw error;
        fetchedLeads = data || [];
      } else {
        // Non-admin roles (sales_executive, digital_marketing, marketing_manager, lead_partner, etc.):
        // Include leads created by user, directly assigned to user, source created by user,
        // or assigned via lead_assignments junction table.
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

        const orConditions = [
          `created_by_user_id.eq.${userData.user.id}`,
          `source_created_by.eq.${userData.user.id}`,
          `assigned_to.eq.${userData.user.id}`,
        ];

        if (assignedLeadIds.length > 0) {
          orConditions.push(`id.in.(${assignedLeadIds.join(',')})`);
        }

        query = query.or(orConditions.join(','));

        const { data, error } = await query;
        if (error) throw error;
        fetchedLeads = data || [];
      }

      // Also query prospects table for any converted prospects (status = 'converted_to_lead' or is_converted = true)
      // to ensure all converted prospects display in Prospect Intelligence view even if lead record creation was skipped.
      let prospectQuery = supabase
        .from('prospects')
        .select('*')
        .eq('tenant_id', tenantId!)
        .is('deleted_at', null)
        .or('status.eq.converted_to_lead,is_converted.eq.true');

      if (!hasAdminAccess) {
        prospectQuery = prospectQuery.or(`assigned_to.eq.${userData.user.id},created_by_user_id.eq.${userData.user.id}`);
      }

      const { data: convertedProspects } = await prospectQuery;

      const existingProspectIds = new Set(fetchedLeads.map(l => l.prospect_id).filter(Boolean));
      const existingLeadIds = new Set(fetchedLeads.map(l => l.id));

      const missingConvertedLeads: any[] = [];
      const autoCreateRows: any[] = [];

      (convertedProspects || []).forEach((p: any) => {
        if (!existingProspectIds.has(p.id) && !existingLeadIds.has(p.converted_lead_id)) {
          const virtualLead = {
            id: p.converted_lead_id || p.id,
            lead_number: p.prospect_number || Math.floor(100 + Math.random() * 900),
            business_name: p.business_name,
            contact_person: p.contact_person || '—',
            mobile: p.mobile || '—',
            email: p.email || null,
            city: p.city || null,
            call_status: 'new',
            lead_source: p.source || 'telecalling',
            lead_priority: 'medium',
            assigned_to: p.assigned_to,
            created_by_user_id: p.created_by_user_id || userData.user.id,
            source_created_by: p.created_by_user_id || userData.user.id,
            prospect_id: p.id,
            tenant_id: p.tenant_id,
            created_at: p.created_at,
            updated_at: p.updated_at,
            is_archived: false,
            is_converted: false,
          };
          missingConvertedLeads.push(virtualLead);

          autoCreateRows.push({
            business_name: p.business_name,
            contact_person: p.contact_person || '—',
            mobile: p.mobile || '0000000000',
            email: p.email || null,
            city: p.city || null,
            call_status: 'new',
            lead_source: p.source || 'telecalling',
            lead_priority: 'medium',
            assigned_to: p.assigned_to,
            created_by_user_id: p.created_by_user_id || userData.user.id,
            source_created_by: p.created_by_user_id || userData.user.id,
            prospect_id: p.id,
            tenant_id: p.tenant_id,
          });
        }
      });

      if (autoCreateRows.length > 0) {
        supabase
          .from('leads')
          .insert(autoCreateRows as any)
          .then(({ error: err }) => {
            if (err) console.warn('[useLeads] Auto-create missing converted leads warning:', err);
            else queryClient.invalidateQueries({ queryKey: ['leads'] });
          });
      }

      const combined = [...fetchedLeads, ...missingConvertedLeads];
      combined.sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());

      return combined;
    },
  });

  const createLead = useMutation({
    mutationFn: async (leadData: any) => {
      const { data: userData } = await supabase.auth.getUser();
      if (!userData.user) throw new Error('Not authenticated');

      // Check user roles safely (support multi-role / external domain users)
      const { data: userRoles } = await supabase
        .from('user_roles')
        .select('role')
        .eq('user_id', userData.user.id);

      const userRoleList = (userRoles || []).map((r: any) => r.role);
      const isPartner = userRoleList.includes('lead_partner');
      const primaryRole = userRoleList[0] || null;

      // Get tenant_id from profile with fallback for external domain users
      const { data: profileData } = await supabase
        .from('profiles')
        .select('tenant_id')
        .eq('id', userData.user.id)
        .maybeSingle();

      let tenantId = profileData?.tenant_id;
      if (!tenantId) {
        const { data: defaultTenant } = await supabase
          .from('tenants')
          .select('id')
          .order('created_at', { ascending: true })
          .limit(1)
          .maybeSingle();
        tenantId = defaultTenant?.id;
      }

      if (!tenantId) throw new Error('No tenant available for lead creation');

      const { data, error } = await supabase
        .from('leads')
        .insert({ 
          ...leadData, 
          tenant_id: tenantId,
          assigned_to: leadData.assigned_to || userData.user.id,
          partner_id: isPartner ? userData.user.id : (leadData.partner_id || null),
          created_by_user_id: userData.user.id,
          created_by_role: primaryRole,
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

      // Trigger email notification via crmNotify

      fireCrmLeadCreatedNotify({
        lead_id: data.id,
        business_name: data.business_name,
        contact_person: data.contact_person,
        mobile: data.mobile,
        email: data.email,
        city: data.city,
        lead_source: data.lead_source,
        call_status: data.call_status,
        expected_amount: data.expected_amount,
        expected_currency: data.expected_currency,
        assigned_to: data.assigned_to,
        created_by_user_id: data.created_by_user_id,
        tenant_id: data.tenant_id,
      }).catch(err => console.error('CRM Lead creation email error:', err));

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
      // Check if lead can be edited (state machine enforcement) and fetch previous state
      const { data: existingLead, error: fetchError } = await supabase
        .from('leads')
        .select('*')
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
      return { previousLead: existingLead, data, updaterUserId: userData?.user?.id };
    },
    onSuccess: ({ previousLead, data, updaterUserId }: any) => {
      queryClient.invalidateQueries({ queryKey: ['leads'] });
      toast({ title: 'Prospect updated successfully' });

      // Detect changes
      const oldStatus = previousLead?.call_status;
      const newStatus = data?.call_status;
      const oldAssignee = previousLead?.assigned_to;
      const newAssignee = data?.assigned_to;

      // 1. If status changed, fire status email notification
      if (oldStatus && newStatus && oldStatus !== newStatus) {
        fireCrmLeadStatusNotify({
          lead_id: data.id,
          business_name: data.business_name,
          contact_person: data.contact_person,
          mobile: data.mobile,
          old_status: oldStatus,
          new_status: newStatus,
          remarks: data.remarks,
          actor_user_id: updaterUserId,
          assigned_to: data.assigned_to,
          created_by_user_id: data.created_by_user_id,
          tenant_id: data.tenant_id,
        }).catch(err => console.error('Lead status notification error:', err));
      }

      // 2. If assignee changed/reassigned, fire lead assigned email notification
      if (newAssignee && oldAssignee !== newAssignee) {
        fireCrmLeadAssignedNotify({
          lead_id: data.id,
          business_name: data.business_name,
          contact_person: data.contact_person,
          mobile: data.mobile,
          email: data.email,
          city: data.city,
          call_status: data.call_status,
          expected_amount: data.expected_amount,
          expected_currency: data.expected_currency,
          assigned_to: newAssignee,
          actor_user_id: updaterUserId,
          created_by_user_id: data.created_by_user_id,
          tenant_id: data.tenant_id,
        }).catch(err => console.error('Lead assignment notification error:', err));
      }

      // 3. If general details/remarks updated (and status/assignee were NOT changed)
      if (oldStatus === newStatus && oldAssignee === newAssignee) {
        fireCrmLeadUpdatedNotify({
          lead_id: data.id,
          business_name: data.business_name,
          contact_person: data.contact_person,
          mobile: data.mobile,
          email: data.email,
          city: data.city,
          call_status: data.call_status,
          remarks: data.remarks,
          actor_user_id: updaterUserId,
          assigned_to: data.assigned_to,
          created_by_user_id: data.created_by_user_id,
          tenant_id: data.tenant_id,
        }).catch(err => console.error('Lead detail update notification error:', err));
      }
    },
  });

  // Mark lead as converted (when converting to closure)
  const convertLead = useMutation({
    mutationFn: async (id: string) => {
      const { data: existingLead } = await supabase
        .from('leads')
        .select('*')
        .eq('id', id)
        .maybeSingle();

      const { data: userData } = await supabase.auth.getUser();

      const { data, error } = await supabase
        .from('leads')
        .update({ 
          is_converted: true, 
          converted_at: new Date().toISOString(),
          call_status: 'won',
          last_updated_by: userData?.user?.id || null
        })
        .eq('id', id)
        .select()
        .single();

      if (error) throw error;
      return { previousLead: existingLead, data, updaterUserId: userData?.user?.id };
    },
    onSuccess: ({ previousLead, data, updaterUserId }: any) => {
      queryClient.invalidateQueries({ queryKey: ['leads'] });

      if (data && previousLead?.call_status !== 'won') {
        fireCrmLeadStatusNotify({
          lead_id: data.id,
          business_name: data.business_name,
          contact_person: data.contact_person,
          mobile: data.mobile,
          old_status: previousLead?.call_status || 'new',
          new_status: 'won',
          remarks: 'Lead converted to closure / won deal',
          actor_user_id: updaterUserId,
          assigned_to: data.assigned_to,
          created_by_user_id: data.created_by_user_id,
          tenant_id: data.tenant_id,
        }).catch(err => console.error('Convert lead status notification error:', err));
      }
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
