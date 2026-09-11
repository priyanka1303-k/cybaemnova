import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';
import { useAuth } from '@/contexts/AuthContext';
import { useTenantFilter } from '@/hooks/useTenantFilter';
import { notifyByRoles } from '@/lib/moduleNotifications';
import { 
  fireCrmLeadCreatedNotify, 
  fireCrmLeadStatusNotify, 
  fireCrmLeadAssignedNotify, 
  fireCrmLeadUpdatedNotify 
} from '@/lib/crmNotify';

/** Helper: notify prospect stakeholders (creator, assigned user, sales managers, branch managers) */
const notifyProspectStakeholders = (
  eventType: string,
  title: string,
  message: string,
  prospectId: string,
  creatorId?: string | null,
  assignedUserId?: string | null,
) => {
  notifyByRoles({
    roles: ['sales_manager', 'branch_manager'],
    additionalUserIds: [creatorId, assignedUserId],
    eventType,
    title,
    message,
    module: 'prospects',
    entityId: prospectId,
    entityType: 'prospect',
  });
};

export type ProspectStatus = 
  | 'not_called'
  | 'call_attempted'
  | 'connected'
  | 'contacted'
  | 'not_reachable'
  | 'interested'
  | 'not_interested'
  | 'callback_scheduled'
  | 'converted_to_lead'
  | 'do_not_call'
  | 'mail_sent'
  | 'follow_up_required'
  | 'meeting_scheduled'
  | 'proposal_sent'
  | 'requirement_received'
  | 'nurturing';

export type CallListPriority = 'low' | 'medium' | 'high' | 'urgent';
export type ProspectSource = 'excel_upload' | 'manual' | 'campaign' | 'api' | 'ai_auto_discovery' | 'chrome_extension' | 'csv_upload';

export interface CallList {
  id: string;
  tenant_id: string;
  list_name: string;
  description: string | null;
  priority: CallListPriority;
  assigned_to: string | null;
  assigned_team_id: string | null;
  max_call_attempts: number;
  is_active: boolean;
  total_prospects: number;
  called_count: number;
  converted_count: number;
  created_by: string | null;
  created_at: string;
  updated_at: string;
  assigned_user?: { full_name: string };
}

export interface Prospect {
  id: string;
  tenant_id: string;
  prospect_number: number;
  call_list_id: string | null;
  business_name: string;
  contact_person: string | null;
  mobile: string;
  email: string | null;
  city: string | null;
  state: string | null;
  country: string | null;
  website: string | null;
  industry_id: string | null;
  source: ProspectSource;
  source_detail: string | null;
  assigned_to: string | null;
  status: ProspectStatus;
  call_attempt_count: number;
  last_call_date: string | null;
  next_callback_date: string | null;
  notes: string | null;
  description: string | null;
  converted_lead_id: string | null;
  converted_at: string | null;
  is_locked: boolean;
  created_at: string;
  updated_at: string;
  deleted_at: string | null;
  ai_score: number | null;
  intent_signal: string | null;
  created_by_user_id: string | null;
  tags: string[] | null;
  is_converted: boolean;
  intro_email_sent: boolean;
  intro_email_sent_at: string | null;
  call_list?: CallList;
  assigned_user?: { full_name: string };
  industry?: { name: string };
  prospect_assignments?: { user_id: string; full_name: string }[];
}

export interface ProspectCallHistory {
  id: string;
  prospect_id: string;
  call_log_id: string | null;
  call_date: string;
  outcome: string | null;
  notes: string | null;
  called_by: string | null;
  duration_seconds: number | null;
  created_at: string;
  caller?: { full_name: string };
}

export const PROSPECT_STATUS_LABELS: Record<ProspectStatus, string> = {
  not_called: 'New Lead',
  call_attempted: 'Contact Attempted',
  connected: 'Connected',
  contacted: 'Contacted',
  not_reachable: 'Not Reachable',
  interested: 'Interested',
  not_interested: 'Not Interested',
  callback_scheduled: 'Callback Scheduled',
  converted_to_lead: 'Converted to Prospect',
  do_not_call: 'Do Not Call',
  mail_sent: 'Mail Sent',
  follow_up_required: 'Follow-up Scheduled',
  meeting_scheduled: 'Meeting Scheduled',
  proposal_sent: 'Proposal Sent',
  requirement_received: 'Requirement Received',
  nurturing: 'Nurturing',
};

export const PROSPECT_STATUS_COLORS: Record<ProspectStatus, string> = {
  not_called: 'secondary',
  call_attempted: 'outline',
  connected: 'default',
  contacted: 'default',
  not_reachable: 'destructive',
  interested: 'default',
  not_interested: 'destructive',
  callback_scheduled: 'outline',
  converted_to_lead: 'default',
  do_not_call: 'destructive',
  mail_sent: 'outline',
  follow_up_required: 'outline',
  meeting_scheduled: 'default',
  proposal_sent: 'default',
  requirement_received: 'default',
  nurturing: 'outline',
};

export const SERVICE_CATEGORY_OPTIONS = [
  { value: 'hardware', label: 'Hardware' },
  { value: 'network', label: 'Network' },
  { value: 'software', label: 'Software' },
  { value: 'cloud', label: 'Cloud' },
  { value: 'itsm', label: 'ITSM' },
  { value: 'website_development', label: 'Website Development' },
  { value: 'digital_marketing', label: 'Digital Marketing' },
  { value: 'erp_crm', label: 'ERP / CRM' },
  { value: 'infrastructure_setup', label: 'Infrastructure Setup' },
] as const;

export type ServiceCategory = typeof SERVICE_CATEGORY_OPTIONS[number]['value'];

export const CALL_LIST_PRIORITY_LABELS: Record<CallListPriority, string> = {
  low: 'Low',
  medium: 'Medium',
  high: 'High',
  urgent: 'Urgent',
};

export const PROSPECT_SOURCE_LABELS: Record<ProspectSource, string> = {
  excel_upload: 'Excel Upload',
  manual: 'Manual Entry',
  campaign: 'Campaign',
  api: 'API',
  ai_auto_discovery: 'AI Discovery',
  chrome_extension: 'Chrome Extension',
  csv_upload: 'CSV Upload',
};

export const useCallLists = () => {
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const { role, user } = useAuth();
  const { tenantId } = useTenantFilter();

  const { data: callLists = [], isLoading } = useQuery({
    queryKey: ['call_lists', tenantId],
    enabled: !!tenantId,
    queryFn: async () => {
      let query = supabase
        .from('call_lists')
        .select('*')
        .eq('tenant_id', tenantId!)
        .eq('is_active', true)
        .order('created_at', { ascending: false });

      // Non-admin users only see their assigned lists
      if (role !== 'admin' && role !== 'branch_manager' && user?.id) {
        query = query.or(`assigned_to.eq.${user.id},created_by.eq.${user.id}`);
      }

      const { data, error } = await query;
      if (error) throw error;

      // Fetch assigned user names
      const userIds = [...new Set(data.map(l => l.assigned_to).filter(Boolean))];
      if (userIds.length > 0) {
        const { data: profiles } = await supabase
          .from('profiles')
          .select('id, full_name')
          .in('id', userIds);
        
        const profileMap = new Map(profiles?.map(p => [p.id, p]) || []);
        return data.map(list => ({
          ...list,
          assigned_user: list.assigned_to ? profileMap.get(list.assigned_to) : undefined,
        })) as CallList[];
      }

      return data as CallList[];
    },
  });

  const createCallList = useMutation({
    mutationFn: async (listData: {
      list_name: string;
      description?: string | null;
      priority?: CallListPriority;
      assigned_to?: string | null;
      max_call_attempts?: number;
    }) => {
      const { data: userData } = await supabase.auth.getUser();
      if (!userData.user) throw new Error('Not authenticated');

      const { data, error } = await supabase
        .from('call_lists')
        .insert({
          list_name: listData.list_name,
          description: listData.description,
          priority: listData.priority || 'medium',
          assigned_to: listData.assigned_to,
          max_call_attempts: listData.max_call_attempts || 5,
        })
        .select()
        .single();

      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['call_lists'] });
      toast({ title: 'Call list created successfully' });
    },
    onError: (error: Error) => {
      toast({ title: 'Failed to create call list', description: error.message, variant: 'destructive' });
    },
  });

  const updateCallList = useMutation({
    mutationFn: async ({ id, ...listData }: Partial<CallList> & { id: string }) => {
      const { data, error } = await supabase
        .from('call_lists')
        .update(listData)
        .eq('id', id)
        .select()
        .single();

      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['call_lists'] });
      toast({ title: 'Call list updated successfully' });
    },
    onError: (error: Error) => {
      toast({ title: 'Failed to update call list', description: error.message, variant: 'destructive' });
    },
  });

  const deleteCallList = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase
        .from('call_lists')
        .update({ is_active: false })
        .eq('id', id);

      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['call_lists'] });
      toast({ title: 'Call list deleted successfully' });
    },
    onError: (error: Error) => {
      toast({ title: 'Failed to delete call list', description: error.message, variant: 'destructive' });
    },
  });

  return { callLists, isLoading, createCallList, updateCallList, deleteCallList };
};

export type ProspectDataScope = 'my' | 'team' | 'all';

const MANAGER_ROLES = ['admin', 'tenant_admin', 'founder', 'branch_manager', 'sales_manager', 'delivery_manager', 'operations_manager'];

export const useProspects = (callListId?: string, dataScope?: ProspectDataScope) => {
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const { role, user } = useAuth();
  const { tenantId } = useTenantFilter();

  const isManagerRole = MANAGER_ROLES.includes(role || '');
  const effectiveScope = isManagerRole ? (dataScope || 'all') : 'my';

  const { data: prospects = [], isLoading } = useQuery({
    queryKey: ['prospects', callListId, role, user?.id, effectiveScope, tenantId],
    enabled: !!tenantId,
    queryFn: async () => {
      let query = supabase
        .from('prospects')
        .select('*')
        .eq('tenant_id', tenantId!)
        .is('deleted_at', null)
        .order('created_at', { ascending: false });

      // Filter by call list when explicitly selected
      if (callListId) {
        query = query.eq('call_list_id', callListId);
      }

      // RLS handles security at the DB level. Client-side filtering provides UX scope.
      // For 'my' scope, we first get junction-assigned prospect IDs, then combine
      let junctionProspectIds: string[] = [];
      if (effectiveScope === 'my' && user?.id) {
        const { data: assignments } = await supabase
          .from('prospect_assignments')
          .select('prospect_id')
          .eq('user_id', user.id);
        junctionProspectIds = (assignments || []).map(a => a.prospect_id);
      }

      if (effectiveScope === 'my' && user?.id) {
        if (junctionProspectIds.length > 0) {
          // Include directly assigned, created by, or junction-assigned
          query = query.or(`assigned_to.eq.${user.id},created_by_user_id.eq.${user.id},id.in.(${junctionProspectIds.join(',')})`);
        } else {
          query = query.or(`assigned_to.eq.${user.id},created_by_user_id.eq.${user.id}`);
        }
      }
      // 'team' and 'all' scopes for managers rely on RLS returning appropriate rows

      const { data, error } = await query;
      if (error) throw error;

      // Fetch related data
      const prospectIds = data.map(p => p.id);
      const userIds = [...new Set(data.map(p => p.assigned_to).filter(Boolean))] as string[];
      const industryIds = [...new Set(data.map(p => p.industry_id).filter(Boolean))] as string[];

      const [profilesRes, industriesRes, assignmentsRes] = await Promise.all([
        userIds.length > 0 
          ? supabase.from('profiles').select('id, full_name').in('id', userIds)
          : { data: [] as { id: string; full_name: string }[] },
        industryIds.length > 0
          ? supabase.from('industries').select('id, name').in('id', industryIds)
          : { data: [] as { id: string; name: string }[] },
        prospectIds.length > 0
          ? supabase.from('prospect_assignments').select('prospect_id, user_id').in('prospect_id', prospectIds)
          : { data: [] as { prospect_id: string; user_id: string }[] },
      ]);

      // Fetch profile names for assigned users from junction table
      const assignmentUserIds = [...new Set((assignmentsRes.data || []).map(a => a.user_id))];
      const allUserIds = [...new Set([...userIds, ...assignmentUserIds])];
      let allProfileMap = new Map<string, { id: string; full_name: string }>((profilesRes.data || []).map(p => [p.id, p] as const));
      
      if (assignmentUserIds.length > 0) {
        const missingIds = assignmentUserIds.filter(id => !allProfileMap.has(id));
        if (missingIds.length > 0) {
          const { data: extraProfiles } = await supabase.from('profiles').select('id, full_name').in('id', missingIds);
          (extraProfiles || []).forEach(p => allProfileMap.set(p.id, p));
        }
      }

      const industryMap = new Map((industriesRes.data || []).map(i => [i.id, i] as const));

      // Group assignments by prospect
      const prospectAssignmentsMap = new Map<string, { user_id: string; full_name: string }[]>();
      (assignmentsRes.data || []).forEach(a => {
        const list = prospectAssignmentsMap.get(a.prospect_id) || [];
        const profile = allProfileMap.get(a.user_id);
        list.push({ user_id: a.user_id, full_name: profile?.full_name || 'Unknown' });
        prospectAssignmentsMap.set(a.prospect_id, list);
      });

      return data.map(prospect => ({
        ...prospect,
        assigned_user: prospect.assigned_to 
          ? allProfileMap.get(prospect.assigned_to) 
          : undefined,
        industry: prospect.industry_id ? industryMap.get(prospect.industry_id) : undefined,
        prospect_assignments: prospectAssignmentsMap.get(prospect.id) || [],
      })) as Prospect[];
    },
  });

  const createProspect = useMutation({
    mutationFn: async (prospectData: {
      call_list_id?: string | null;
      business_name: string;
      contact_person?: string | null;
      mobile?: string | null;
      email?: string | null;
      city?: string | null;
      state?: string | null;
      country?: string | null;
      website?: string | null;
      industry_id?: string | null;
      assigned_to?: string | null;
      assigned_sales_executive_id?: string | null;
      notes?: string | null;
      description?: string | null;
      source?: ProspectSource;
      service_category?: string | null;
    }) => {
      const assignedTo = prospectData.assigned_to ?? prospectData.assigned_sales_executive_id ?? null;

      // Check for duplicates only when call_list_id is provided and mobile is present
      if (prospectData.call_list_id && prospectData.mobile) {
        const { data: existing } = await supabase
          .from('prospects')
          .select('id')
          .eq('mobile', prospectData.mobile)
          .eq('call_list_id', prospectData.call_list_id)
          .maybeSingle();

        if (existing) {
          throw new Error('Lead with this mobile number already exists in this list');
        }
      }

      const { data: authData } = await supabase.auth.getUser();
      const userId = authData.user?.id;
      if (!userId) throw new Error('Not authenticated');
      
      // Get tenant_id from user profile with fallback
      const { data: profile } = await supabase
        .from('profiles')
        .select('tenant_id')
        .eq('id', userId)
        .maybeSingle();

      let tenantId = profile?.tenant_id;
      if (!tenantId) {
        const { data: defaultTenant } = await supabase
          .from('tenants')
          .select('id')
          .order('created_at', { ascending: true })
          .limit(1)
          .maybeSingle();
        tenantId = defaultTenant?.id;
      }

      if (!tenantId) throw new Error('Tenant not found for current user');

      const { data, error } = await supabase
        .from('prospects')
        .insert({
          call_list_id: prospectData.call_list_id || null,
          business_name: prospectData.business_name,
          contact_person: prospectData.contact_person,
          mobile: prospectData.mobile || null,
          email: prospectData.email,
          city: prospectData.city,
          state: prospectData.state,
          country: prospectData.country,
          website: prospectData.website,
          industry_id: prospectData.industry_id,
          assigned_to: assignedTo,
          notes: prospectData.notes,
          description: prospectData.description,
          source: prospectData.source || 'manual',
          service_category: prospectData.service_category,
          created_by_user_id: userId,
          tenant_id: tenantId,
        } as any)
        .select()
        .single();

      if (error) throw error;
      return data;
    },
    onSuccess: (data: any) => {
      queryClient.invalidateQueries({ queryKey: ['prospects'] });
      queryClient.invalidateQueries({ queryKey: ['prospects_paginated'] });
      queryClient.invalidateQueries({ queryKey: ['call_lists'] });
      queryClient.invalidateQueries({ queryKey: ['prospect-dashboard'] });
      queryClient.invalidateQueries({ queryKey: ['prospect-hub-dashboard'] });
      toast({ title: 'Lead added successfully' });

      fireCrmLeadCreatedNotify({
        lead_id: data.id,
        business_name: data.business_name,
        contact_person: data.contact_person || '—',
        mobile: data.mobile || '—',
        email: data.email,
        city: data.city,
        lead_source: data.source,
        call_status: data.status,
        assigned_to: data.assigned_to,
        created_by_user_id: data.created_by_user_id || userId,
        tenant_id: data.tenant_id,
      }).catch(err => console.error('[useProspects] Creation email error:', err));

      // Trigger prospect automation (async, non-blocking)
      supabase.functions.invoke('prospect-automation', {
        body: { prospect_id: data.id },
      }).then((result) => {
        if (result.data?.auto_assigned || result.data?.email_sent) {
          queryClient.invalidateQueries({ queryKey: ['prospects'] });
        }
      }).catch((err) => {
        console.error('Prospect automation failed (non-blocking):', err);
      });
    },
    onError: (error: Error) => {
      toast({ title: 'Failed to add lead', description: error.message, variant: 'destructive' });
    },
  });

  const updateProspect = useMutation({
    mutationFn: async ({ id, ...prospectData }: Partial<Prospect> & { id: string }) => {
      // Fetch previous prospect state to compare status transitions
      const { data: existingProspect } = await supabase
        .from('prospects')
        .select('*')
        .eq('id', id)
        .maybeSingle();

      const { data: authData } = await supabase.auth.getUser();

      // Strip computed/joined fields before update
      const { call_list, assigned_user, industry, prospect_assignments, parsedUA, ...updateFields } = prospectData as any;
      const { data, error } = await supabase
        .from('prospects')
        .update(updateFields as any)
        .eq('id', id)
        .select()
        .single();

      if (error) throw error;
      return { previousProspect: existingProspect, data, updaterUserId: authData.user?.id };
    },
    onSuccess: ({ previousProspect, data, updaterUserId }: any) => {
      queryClient.invalidateQueries({ queryKey: ['prospects'] });
      queryClient.invalidateQueries({ queryKey: ['prospects_paginated'] });
      queryClient.invalidateQueries({ queryKey: ['call_lists'] });
      queryClient.invalidateQueries({ queryKey: ['prospect-dashboard'] });
      queryClient.invalidateQueries({ queryKey: ['prospect-hub-dashboard'] });
      toast({ title: 'Lead updated successfully' });

      // Detect changes
      const oldStatus = previousProspect?.status;
      const newStatus = data?.status;
      const oldAssignee = previousProspect?.assigned_to;
      const newAssignee = data?.assigned_to;

      if (oldStatus && newStatus && oldStatus !== newStatus) {
        fireCrmLeadStatusNotify({
          lead_id: data.id,
          business_name: data.business_name,
          contact_person: data.contact_person,
          mobile: data.mobile,
          old_status: oldStatus,
          new_status: newStatus,
          remarks: data.notes || data.description,
          actor_user_id: updaterUserId,
          assigned_to: data.assigned_to,
          created_by_user_id: data.created_by_user_id,
          tenant_id: data.tenant_id,
        }).catch(err => console.error('[useProspects] Status change email error:', err));
      } else if (newAssignee && oldAssignee !== newAssignee) {
        fireCrmLeadAssignedNotify({
          lead_id: data.id,
          business_name: data.business_name,
          contact_person: data.contact_person,
          mobile: data.mobile,
          email: data.email,
          city: data.city,
          call_status: data.status,
          assigned_to: newAssignee,
          actor_user_id: updaterUserId,
          created_by_user_id: data.created_by_user_id,
          tenant_id: data.tenant_id,
        }).catch(err => console.error('[useProspects] Assignment change email error:', err));
      } else {
        fireCrmLeadUpdatedNotify({
          lead_id: data.id,
          business_name: data.business_name,
          contact_person: data.contact_person,
          mobile: data.mobile,
          email: data.email,
          city: data.city,
          call_status: data.status,
          remarks: data.notes || data.description,
          actor_user_id: updaterUserId,
          assigned_to: data.assigned_to,
          created_by_user_id: data.created_by_user_id,
          tenant_id: data.tenant_id,
        }).catch(err => console.error('[useProspects] Details update email error:', err));
      }
    },
    onError: (error: Error) => {
      toast({ title: 'Failed to update lead', description: error.message, variant: 'destructive' });
    },
  });

  const bulkCreateProspects = useMutation({
    mutationFn: async (prospects: {
      call_list_id: string;
      business_name: string;
      contact_person?: string | null;
      mobile: string;
      email?: string | null;
      city?: string | null;
      source?: ProspectSource;
    }[]) => {
      const { data, error } = await supabase
        .from('prospects')
        .insert(prospects.map(p => ({
          call_list_id: p.call_list_id,
          business_name: p.business_name,
          contact_person: p.contact_person,
          mobile: p.mobile,
          email: p.email,
          city: p.city,
          source: (p.source || 'excel_upload') as any,
        })) as any)
        .select();

      if (error) throw error;
      return data;
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ['prospects'] });
      queryClient.invalidateQueries({ queryKey: ['call_lists'] });
      toast({ title: `${data.length} leads imported successfully` });
    },
    onError: (error: Error) => {
      toast({ title: 'Failed to import leads', description: error.message, variant: 'destructive' });
    },
  });

  const convertToLead = useMutation({
    mutationFn: async (prospectId: string) => {
      const { data: userData } = await supabase.auth.getUser();
      if (!userData.user) throw new Error('Not authenticated');

      const { data, error } = await supabase.rpc('convert_crm_prospect_to_lead' as any, {
        p_prospect_id: prospectId,
        p_user_id: userData.user.id,
      });

      if (error) throw error;
      return data;
    },
    onSuccess: (_data: any, prospectId: string) => {
      queryClient.invalidateQueries({ queryKey: ['prospects'] });
      queryClient.invalidateQueries({ queryKey: ['call_lists'] });
      queryClient.invalidateQueries({ queryKey: ['leads'] });
      toast({ title: 'Lead converted to prospect successfully' });

      // Find the prospect from cache to get details
      const cachedProspects = queryClient.getQueryData<Prospect[]>(['prospects']) || [];
      const prospect = cachedProspects.find(p => p.id === prospectId) || prospects.find(p => p.id === prospectId);
      if (prospect) {
        fireCrmLeadStatusNotify({
          lead_id: prospect.id,
          business_name: prospect.business_name,
          contact_person: prospect.contact_person,
          mobile: prospect.mobile,
          old_status: prospect.status || 'new',
          new_status: 'converted_to_lead',
          remarks: 'Lead converted to prospect',
          assigned_to: prospect.assigned_to,
          created_by_user_id: prospect.created_by_user_id,
          tenant_id: prospect.tenant_id,
        }).catch(err => console.error('[useProspects] Convert notification error:', err));
      }
    },
    onError: (error: Error) => {
      toast({ title: 'Failed to convert lead', description: error.message, variant: 'destructive' });
    },
  });

  const recordCallHistory = useMutation({
    mutationFn: async (historyData: {
      prospect_id: string;
      call_log_id?: string;
      outcome?: string;
      notes?: string;
      duration_seconds?: number;
    }) => {
      const { data: userData } = await supabase.auth.getUser();
      if (!userData.user) throw new Error('Not authenticated');

      const { data, error } = await supabase
        .from('prospect_call_history')
        .insert({
          ...historyData,
          called_by: userData.user.id,
        })
        .select()
        .single();

      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['prospects'] });
      queryClient.invalidateQueries({ queryKey: ['prospect_call_history'] });
    },
  });

  return { 
    prospects, 
    isLoading, 
    createProspect, 
    updateProspect, 
    bulkCreateProspects,
    convertToLead,
    recordCallHistory,
  };
};

export const useProspectCallHistory = (prospectId: string) => {
  const { data: history = [], isLoading } = useQuery({
    queryKey: ['prospect_call_history', prospectId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('prospect_call_history')
        .select('*')
        .eq('prospect_id', prospectId)
        .order('call_date', { ascending: false });

      if (error) throw error;

      // Fetch caller names
      const callerIds = [...new Set(data.map(h => h.called_by).filter(Boolean))];
      if (callerIds.length > 0) {
        const { data: profiles } = await supabase
          .from('profiles')
          .select('id, full_name')
          .in('id', callerIds);
        
        const profileMap = new Map(profiles?.map(p => [p.id, p]) || []);
        return data.map(h => ({
          ...h,
          caller: h.called_by ? profileMap.get(h.called_by) : undefined,
        })) as ProspectCallHistory[];
      }

      return data as ProspectCallHistory[];
    },
    enabled: !!prospectId,
  });

  return { history, isLoading };
};
