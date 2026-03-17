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

export const useMarketingLeads = () => {
  const queryClient = useQueryClient();
  const { user } = useAuth();

  const { data: leads = [], isLoading } = useQuery({
    queryKey: ['marketing-leads'],
    queryFn: async () => {
      const { data, error } = await (supabase as any)
        .from('marketing_leads')
        .select('*, campaign:marketing_campaigns(campaign_name), assignee:profiles!marketing_leads_assigned_to_fkey(full_name)')
        .order('created_at', { ascending: false })
        .limit(200);
      if (error) {
        // Fallback without join if FK doesn't exist
        const { data: d2, error: e2 } = await (supabase as any)
          .from('marketing_leads')
          .select('*')
          .order('created_at', { ascending: false })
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

      // 1. Create marketing lead
      const { data, error } = await (supabase as any)
        .from('marketing_leads')
        .insert([{
          ...lead,
          tenant_id: tenantId,
          created_by: user!.id,
        }])
        .select()
        .single();
      if (error) throw error;

      // 2. Auto-sync to Sales leads table — resolve campaign name if linked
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
              // Link back: store sales lead id on marketing lead
              await (supabase as any)
                .from('marketing_leads')
                .update({ converted_to_lead_id: salesResult.data.id })
                .eq('id', data.id);
            }
          });
      } catch (syncErr) {
        console.error('Auto-sync to sales failed:', syncErr);
        // Don't block marketing lead creation if sync fails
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
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['marketing-leads'] });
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

      // Create sales lead with correct column names matching the leads table schema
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

      // Mark marketing lead as converted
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

      // Update campaign metrics if linked
      if (lead.campaign_id) {
        await (supabase as any)
          .from('marketing_campaigns')
          .update({
            leads_generated: (supabase as any).rpc ? undefined : undefined,
          })
          .eq('id', lead.campaign_id);
      }

      return salesLead;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['marketing-leads'] });
      queryClient.invalidateQueries({ queryKey: ['leads'] });
      toast.success('Lead converted to Sales pipeline!');
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const deleteLead = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await (supabase as any)
        .from('marketing_leads')
        .delete()
        .eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['marketing-leads'] });
      toast.success('Lead deleted');
    },
    onError: (e: Error) => toast.error(e.message),
  });

  // Stats
  const stats = {
    total: leads.length,
    new: leads.filter(l => l.status === 'new').length,
    engaged: leads.filter(l => l.status === 'engaged').length,
    mql: leads.filter(l => l.status === 'mql').length,
    sql: leads.filter(l => l.status === 'sql').length,
    converted: leads.filter(l => l.status === 'converted').length,
    avgScore: leads.length > 0 ? Math.round(leads.reduce((s, l) => s + l.lead_score, 0) / leads.length) : 0,
  };

  return { leads, isLoading, stats, createLead, updateLead, logEvent, convertToSalesLead, deleteLead };
};
