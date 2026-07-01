import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';
import { useAuth } from '@/contexts/AuthContext';
import { notifyByRoles } from '@/lib/moduleNotifications';

export interface MarketingCampaign {
  id: string;
  tenant_id: string;
  campaign_name: string;
  channel: string;
  budget: number;
  spent: number;
  start_date: string | null;
  end_date: string | null;
  target_audience: string | null;
  campaign_owner: string | null;
  status: 'draft' | 'active' | 'paused' | 'completed' | 'cancelled';
  description: string | null;
  leads_generated: number;
  prospects_created: number;
  deals_converted: number;
  cost_per_lead: number;
  conversion_rate: number;
  tags: string[] | null;
  created_by: string | null;
  created_at: string;
  updated_at: string;
  owner?: { full_name: string };
}

export const CAMPAIGN_CHANNELS = [
  { value: 'google_ads', label: 'Google Ads' },
  { value: 'linkedin', label: 'LinkedIn Ads' },
  { value: 'meta', label: 'Meta (Facebook/Instagram)' },
  { value: 'email', label: 'Email Marketing' },
  { value: 'seo', label: 'SEO' },
  { value: 'social_media', label: 'Social Media' },
  { value: 'events', label: 'Events & Webinars' },
  { value: 'content', label: 'Content Marketing' },
  { value: 'referral', label: 'Referral Program' },
  { value: 'whatsapp', label: 'WhatsApp' },
  { value: 'other', label: 'Other' },
];

export const CAMPAIGN_STATUS_OPTIONS = [
  { value: 'draft', label: 'Draft' },
  { value: 'active', label: 'Active' },
  { value: 'paused', label: 'Paused' },
  { value: 'completed', label: 'Completed' },
  { value: 'cancelled', label: 'Cancelled' },
];

export const useMarketingCampaigns = () => {
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const { user } = useAuth();

  const { data: campaigns = [], isLoading } = useQuery({
    queryKey: ['marketing_campaigns'],
    queryFn: async () => {
      const { data, error } = await (supabase as any)
        .from('marketing_campaigns')
        .select('*, owner:profiles!marketing_campaigns_campaign_owner_fkey(full_name)')
        .order('created_at', { ascending: false });
      if (error) throw error;
      return (data || []) as MarketingCampaign[];
    },
  });

  const createCampaign = useMutation({
    mutationFn: async (campaign: Partial<MarketingCampaign>) => {
      const { data: profile } = await supabase
        .from('profiles')
        .select('tenant_id')
        .eq('id', user!.id)
        .single();

      const { data, error } = await (supabase as any)
        .from('marketing_campaigns')
        .insert([{
          ...campaign,
          tenant_id: profile?.tenant_id,
          created_by: user!.id,
        }])
        .select()
        .single();
      if (error) throw error;
      return data;
    },
    onSuccess: (data: any) => {
      queryClient.invalidateQueries({ queryKey: ['marketing_campaigns'] });
      toast({ title: 'Campaign created successfully' });
      notifyByRoles({
        roles: ['admin', 'tenant_admin', 'marketing_manager', 'digital_marketing'],
        additionalUserIds: [data?.campaign_owner, data?.created_by],
        eventType: 'campaign_created',
        title: 'New Marketing Campaign',
        message: `Campaign "${data?.campaign_name}" has been created.`,
        module: 'marketing',
        entityId: data?.id,
        entityType: 'campaign',
      });
    },
    onError: (error: Error) => {
      toast({ title: 'Failed to create campaign', description: error.message, variant: 'destructive' });
    },
  });

  const updateCampaign = useMutation({
    mutationFn: async ({ id, ...updates }: Partial<MarketingCampaign> & { id: string }) => {
      const { data, error } = await (supabase as any)
        .from('marketing_campaigns')
        .update(updates)
        .eq('id', id)
        .select()
        .single();
      if (error) throw error;
      return data;
    },
    onSuccess: (data: any) => {
      queryClient.invalidateQueries({ queryKey: ['marketing_campaigns'] });
      toast({ title: 'Campaign updated' });
      notifyByRoles({
        roles: ['admin', 'tenant_admin', 'marketing_manager'],
        additionalUserIds: [data?.campaign_owner],
        eventType: 'campaign_updated',
        title: 'Campaign Updated',
        message: `Campaign "${data?.campaign_name}" has been updated.`,
        module: 'marketing',
        entityId: data?.id,
        entityType: 'campaign',
      });
    },
    onError: (error: Error) => {
      toast({ title: 'Update failed', description: error.message, variant: 'destructive' });
    },
  });

  const deleteCampaign = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await (supabase as any)
        .from('marketing_campaigns')
        .delete()
        .eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['marketing_campaigns'] });
      toast({ title: 'Campaign deleted' });
    },
    onError: (error: Error) => {
      toast({ title: 'Delete failed', description: error.message, variant: 'destructive' });
    },
  });

  const setCampaignStatus = useMutation({
    mutationFn: async ({ id, status }: { id: string; status: MarketingCampaign['status'] }) => {
      const { data, error } = await (supabase as any)
        .from('marketing_campaigns')
        .update({ status })
        .eq('id', id)
        .select()
        .single();
      if (error) throw error;
      return data;
    },
    onSuccess: (data: any, vars) => {
      queryClient.invalidateQueries({ queryKey: ['marketing_campaigns'] });
      const labels: Record<string, string> = {
        active: 'Activated', paused: 'Paused', completed: 'Completed',
        cancelled: 'Archived', draft: 'Moved to draft',
      };
      toast({ title: `Campaign ${labels[vars.status] || 'updated'}` });
    },
    onError: (error: Error) => {
      toast({ title: 'Status change failed', description: error.message, variant: 'destructive' });
    },
  });

  const duplicateCampaign = useMutation({
    mutationFn: async (campaign: MarketingCampaign) => {
      const { data: profile } = await supabase
        .from('profiles').select('tenant_id').eq('id', user!.id).single();
      const {
        id, created_at, updated_at, owner, leads_generated, prospects_created,
        deals_converted, spent, cost_per_lead, conversion_rate, ...rest
      } = campaign as any;
      const { data, error } = await (supabase as any)
        .from('marketing_campaigns')
        .insert([{
          ...rest,
          campaign_name: `${campaign.campaign_name} (Copy)`,
          status: 'draft',
          spent: 0,
          leads_generated: 0,
          prospects_created: 0,
          deals_converted: 0,
          cost_per_lead: 0,
          conversion_rate: 0,
          tenant_id: profile?.tenant_id,
          created_by: user!.id,
        }])
        .select()
        .single();
      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['marketing_campaigns'] });
      toast({ title: 'Campaign duplicated' });
    },
    onError: (error: Error) => {
      toast({ title: 'Duplicate failed', description: error.message, variant: 'destructive' });
    },
  });

  const scheduleCampaign = useMutation({
    mutationFn: async ({ id, start_date, end_date }: { id: string; start_date: string; end_date: string | null }) => {
      const { data, error } = await (supabase as any)
        .from('marketing_campaigns')
        .update({ start_date, end_date, status: 'active' })
        .eq('id', id)
        .select()
        .single();
      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['marketing_campaigns'] });
      toast({ title: 'Campaign scheduled' });
    },
    onError: (error: Error) => {
      toast({ title: 'Schedule failed', description: error.message, variant: 'destructive' });
    },
  });

  return {
    campaigns, isLoading,
    createCampaign, updateCampaign, deleteCampaign,
    setCampaignStatus, duplicateCampaign, scheduleCampaign,
  };
};

