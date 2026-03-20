import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { toast } from 'sonner';

export interface MarketingLead {
  id: string;
  tenant_id: string;
  lead_name: string;
  email: string | null;
  phone: string | null;
  company_name: string | null;
  designation: string | null;
  campaign_id: string | null;
  lead_source: string;
  utm_source: string | null;
  utm_medium: string | null;
  utm_campaign: string | null;
  utm_term: string | null;
  utm_content: string | null;
  status: 'new' | 'engaged' | 'mql' | 'sql' | 'converted';
  lead_score: number;
  score_breakdown: Record<string, unknown>;
  assigned_to: string | null;
  notes: string | null;
  converted_to_lead_id: string | null;
  converted_at: string | null;
  converted_by: string | null;
  created_by: string | null;
  is_deleted: boolean;
  deleted_at: string | null;
  deleted_by: string | null;
  synced_prospect_id: string | null;
  prospect_sync_status: 'not_synced' | 'synced' | 'failed';
  prospect_sync_error: string | null;
  created_at: string;
  updated_at: string;
  campaign?: { campaign_name: string } | null;
  assignee?: { full_name: string } | null;
}

export interface MarketingLeadEvent {
  id: string;
  marketing_lead_id: string;
  event_type: string;
  score_impact: number;
  metadata: Record<string, unknown>;
  created_at: string;
}

export const LEAD_STATUS_OPTIONS = [
  { value: 'new', label: 'New', color: 'bg-muted text-muted-foreground' },
  { value: 'engaged', label: 'Engaged', color: 'bg-blue-500/15 text-blue-700 dark:text-blue-400' },
  { value: 'mql', label: 'MQL', color: 'bg-amber-500/15 text-amber-700 dark:text-amber-400' },
  { value: 'sql', label: 'SQL', color: 'bg-green-500/15 text-green-700 dark:text-green-400' },
  { value: 'converted', label: 'Converted', color: 'bg-primary/15 text-primary' },
  { value: 'won', label: 'Won', color: 'bg-green-600/15 text-green-700 dark:text-green-400' },
  { value: 'lost', label: 'Lost', color: 'bg-destructive/15 text-destructive' },
  { value: 'closed', label: 'Closed', color: 'bg-muted text-muted-foreground' },
];

export const LEAD_SOURCE_OPTIONS = [
  { value: 'website', label: 'Website' },
  { value: 'google_ads', label: 'Google Ads' },
  { value: 'linkedin', label: 'LinkedIn' },
  { value: 'facebook', label: 'Facebook' },
  { value: 'email', label: 'Email Campaign' },
  { value: 'events', label: 'Events' },
  { value: 'referral', label: 'Referral' },
  { value: 'organic', label: 'Organic' },
  { value: 'other', label: 'Other' },
];

export const SCORING_EVENTS = [
  { type: 'email_opened', label: 'Email Opened', score: 10 },
  { type: 'website_visit', label: 'Website Visit', score: 20 },
  { type: 'form_submitted', label: 'Form Submitted', score: 30 },
  { type: 'content_downloaded', label: 'Content Downloaded', score: 15 },
  { type: 'webinar_attended', label: 'Webinar Attended', score: 25 },
  { type: 'demo_requested', label: 'Demo Requested', score: 40 },
  { type: 'social_engagement', label: 'Social Engagement', score: 5 },
  { type: 'ad_clicked', label: 'Ad Clicked', score: 10 },
];

const ADMIN_ROLES = ['admin', 'super_admin', 'founder', 'tenant_admin', 'branch_manager', 'sales_manager', 'marketing_manager'];

export const useMarketingLeads = () => {
  const queryClient = useQueryClient();
  const { user, role, roles } = useAuth();

  const isManager = roles?.some(r => ADMIN_ROLES.includes(r)) || ADMIN_ROLES.includes(role || '');

  // Active leads
  const { data: leads = [], isLoading } = useQuery({
    queryKey: ['marketing-leads'],
    queryFn: async () => {
      const { data, error } = await (supabase as any)
        .from('marketing_leads')
        .select('*, campaign:marketing_campaigns(campaign_name), assignee:profiles!marketing_leads_assigned_to_fkey(full_name)')
        .eq('is_deleted', false)
        .order('created_at', { ascending: false })
        .limit(500);
      if (error) {
        const { data: d2, error: e2 } = await (supabase as any)
          .from('marketing_leads')
          .select('*')
          .eq('is_deleted', false)
          .order('created_at', { ascending: false })
          .limit(500);
        if (e2) throw e2;
        return (d2 || []) as MarketingLead[];
      }
      return (data || []) as MarketingLead[];
    },
    staleTime: 60_000,
  });

  // Trash leads
  const { data: trashedLeads = [], isLoading: isLoadingTrash } = useQuery({
    queryKey: ['marketing-leads-trash'],
    queryFn: async () => {
      const { data, error } = await (supabase as any)
        .from('marketing_leads')
        .select('*, campaign:marketing_campaigns(campaign_name)')
        .eq('is_deleted', true)
        .order('deleted_at', { ascending: false })
        .limit(200);
      if (error) {
        const { data: d2, error: e2 } = await (supabase as any)
          .from('marketing_leads')
          .select('*')
          .eq('is_deleted', true)
          .order('deleted_at', { ascending: false })
          .limit(200);
        if (e2) throw e2;
        return (d2 || []) as MarketingLead[];
      }
      return (data || []) as MarketingLead[];
    },
    staleTime: 60_000,
  });

  const createLead = useMutation({
    mutationFn: async (lead: Partial<MarketingLead>) => {
      const { data: profile } = await supabase
        .from('profiles')
        .select('tenant_id')
        .eq('id', user!.id)
        .single();

      const tenantId = profile?.tenant_id;

      const { data, error } = await (supabase as any)
        .from('marketing_leads')
        .insert([{
          ...lead,
          tenant_id: tenantId,
          created_by: user!.id,
          is_deleted: false,
        }])
        .select()
        .single();
      if (error) throw error;

      // Auto-sync to Sales leads table
      let campaignName = '';
      if (lead.campaign_id) {
        const { data: camp } = await (supabase as any)
          .from('marketing_campaigns')
          .select('campaign_name')
          .eq('id', lead.campaign_id)
          .single();
        campaignName = camp?.campaign_name || '';
      }

      try {
        await supabase
          .from('leads')
          .insert([{
            tenant_id: tenantId,
            contact_person: lead.lead_name || '',
            email: lead.email || '',
            mobile: lead.phone || '',
            business_name: lead.company_name || '',
            designation: lead.designation || '',
            lead_source: lead.lead_source || 'website',
            campaign_name: campaignName,
            source_channel_detail: `Auto-synced from Marketing Lead #${data.id?.slice(0, 8)}`,
            call_status: 'new',
            is_archived: false,
            is_converted: false,
            created_by: user!.id,
            created_by_user_id: user!.id,
            remarks: lead.notes || `Auto-created from Marketing module. Source: ${lead.lead_source || 'website'}`,
          } as any])
          .select()
          .single()
          .then(async (salesResult) => {
            if (salesResult.data && !salesResult.error) {
              await (supabase as any)
                .from('marketing_leads')
                .update({ converted_to_lead_id: salesResult.data.id })
                .eq('id', data.id);
            }
          });
      } catch (syncErr) {
        console.error('Auto-sync to sales failed:', syncErr);
      }

      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['marketing-leads'] });
      queryClient.invalidateQueries({ queryKey: ['leads'] });
      toast.success('Marketing lead created & synced to Sales');
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const updateLead = useMutation({
    mutationFn: async ({ id, ...updates }: Partial<MarketingLead> & { id: string }) => {
      const { error } = await (supabase as any)
        .from('marketing_leads')
        .update({ ...updates, updated_at: new Date().toISOString() })
        .eq('id', id);
      if (error) throw error;

      // Sync edits to linked sales lead if converted
      const lead = leads.find(l => l.id === id);
      if (lead?.converted_to_lead_id) {
        const syncPayload: Record<string, unknown> = {};
        if (updates.lead_name) syncPayload.contact_person = updates.lead_name;
        if (updates.email !== undefined) syncPayload.email = updates.email || '';
        if (updates.phone !== undefined) syncPayload.mobile = updates.phone || '';
        if (updates.company_name !== undefined) syncPayload.business_name = updates.company_name || '';
        if (updates.designation !== undefined) syncPayload.designation = updates.designation || '';
        if (updates.lead_source) syncPayload.lead_source = updates.lead_source;
        if (updates.notes !== undefined) syncPayload.remarks = updates.notes || '';
        if (Object.keys(syncPayload).length > 0) {
          await supabase
            .from('leads')
            .update(syncPayload as any)
            .eq('id', lead.converted_to_lead_id);
        }
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['marketing-leads'] });
      queryClient.invalidateQueries({ queryKey: ['leads'] });
      toast.success('Lead updated');
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const logEvent = useMutation({
    mutationFn: async ({ leadId, eventType, scoreImpact }: { leadId: string; eventType: string; scoreImpact: number }) => {
      const { data: profile } = await supabase
        .from('profiles')
        .select('tenant_id')
        .eq('id', user!.id)
        .single();

      const { error } = await (supabase as any)
        .from('marketing_lead_events')
        .insert([{
          tenant_id: profile?.tenant_id,
          marketing_lead_id: leadId,
          event_type: eventType,
          score_impact: scoreImpact,
        }]);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['marketing-leads'] });
      toast.success('Score event logged');
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const convertToSalesLead = useMutation({
    mutationFn: async (leadId: string) => {
      const lead = leads.find(l => l.id === leadId);
      if (!lead) throw new Error('Lead not found');

      const { data: profile } = await supabase
        .from('profiles')
        .select('tenant_id')
        .eq('id', user!.id)
        .single();

      const campaignName = lead.campaign?.campaign_name || '';
      const { data: salesLead, error: leadError } = await supabase
        .from('leads')
        .insert([{
          tenant_id: profile?.tenant_id,
          contact_person: lead.lead_name,
          email: lead.email || '',
          mobile: lead.phone || '',
          business_name: lead.company_name || '',
          lead_source: lead.lead_source,
          campaign_name: campaignName,
          source_channel_detail: `Marketing Lead #${lead.id.slice(0, 8)} | Score: ${lead.lead_score}`,
          call_status: 'new',
          is_archived: false,
          is_converted: false,
          created_by: user!.id,
          remarks: lead.notes || `Converted from Marketing. Source: ${lead.lead_source}${campaignName ? `, Campaign: ${campaignName}` : ''}`,
        } as any])
        .select()
        .single();
      if (leadError) throw leadError;

      await (supabase as any)
        .from('marketing_leads')
        .update({
          status: 'converted',
          converted_to_lead_id: salesLead.id,
          converted_at: new Date().toISOString(),
          converted_by: user!.id,
          updated_at: new Date().toISOString(),
        })
        .eq('id', leadId);

      return salesLead;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['marketing-leads'] });
      queryClient.invalidateQueries({ queryKey: ['leads'] });
      toast.success('Lead converted to Sales pipeline!');
    },
    onError: (e: Error) => toast.error(e.message),
  });

  // Soft delete
  const softDeleteLead = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await (supabase as any)
        .from('marketing_leads')
        .update({
          is_deleted: true,
          deleted_at: new Date().toISOString(),
          deleted_by: user!.id,
          updated_at: new Date().toISOString(),
        })
        .eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['marketing-leads'] });
      queryClient.invalidateQueries({ queryKey: ['marketing-leads-trash'] });
      toast.success('Lead moved to trash');
    },
    onError: (e: Error) => toast.error(e.message),
  });

  // Restore
  const restoreLead = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await (supabase as any)
        .from('marketing_leads')
        .update({
          is_deleted: false,
          deleted_at: null,
          deleted_by: null,
          updated_at: new Date().toISOString(),
        })
        .eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['marketing-leads'] });
      queryClient.invalidateQueries({ queryKey: ['marketing-leads-trash'] });
      toast.success('Lead restored');
    },
    onError: (e: Error) => toast.error(e.message),
  });

  // Hard delete (admin only)
  const hardDeleteLead = useMutation({
    mutationFn: async (id: string) => {
      if (!isManager) throw new Error('Only managers can permanently delete leads');
      const { error } = await (supabase as any)
        .from('marketing_leads')
        .delete()
        .eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['marketing-leads'] });
      queryClient.invalidateQueries({ queryKey: ['marketing-leads-trash'] });
      toast.success('Lead permanently deleted');
    },
    onError: (e: Error) => toast.error(e.message),
  });

  // Stats (active leads only)
  const stats = {
    total: leads.length,
    new: leads.filter(l => l.status === 'new').length,
    engaged: leads.filter(l => l.status === 'engaged').length,
    mql: leads.filter(l => l.status === 'mql').length,
    sql: leads.filter(l => l.status === 'sql').length,
    converted: leads.filter(l => l.status === 'converted').length,
    avgScore: leads.length > 0 ? Math.round(leads.reduce((s, l) => s + l.lead_score, 0) / leads.length) : 0,
  };

  // Check ownership for role-based access
  const canEditLead = (lead: MarketingLead) => {
    if (isManager) return true;
    return lead.created_by === user?.id || lead.assigned_to === user?.id;
  };

  const canDeleteLead = (lead: MarketingLead) => {
    if (isManager) return true;
    return lead.created_by === user?.id || lead.assigned_to === user?.id;
  };

  return {
    leads, isLoading, stats, trashedLeads, isLoadingTrash,
    createLead, updateLead, logEvent, convertToSalesLead,
    softDeleteLead, restoreLead, hardDeleteLead,
    isManager, canEditLead, canDeleteLead,
  };
};
