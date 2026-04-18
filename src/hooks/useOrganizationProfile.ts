import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';
import { useAuth } from '@/contexts/AuthContext';

export interface OrgProfile {
  id?: string;
  tenant_id: string;
  company_name: string;
  legal_name: string | null;
  industry: string | null;
  sub_industry: string | null;
  company_size: string | null;
  website: string | null;
  primary_email: string | null;
  primary_phone: string | null;
  address_line1: string | null;
  address_line2: string | null;
  city: string | null;
  state: string | null;
  country: string | null;
  postal_code: string | null;
  tax_id: string | null;
  gst_number: string | null;
  cin_number: string | null;
  pan_number: string | null;
  registered_address: string | null;
  corporate_address: string | null;
  authorized_signatory_name: string | null;
  authorized_signatory_designation: string | null;
  signature_image_url: string | null;
  company_stamp_url: string | null;
  logo_url: string | null;
  brand_color_primary: string | null;
  brand_color_secondary: string | null;
  time_zone: string | null;
  currency: string | null;
  fiscal_year_start_month: number | null;
  updated_by?: string | null;
}

export interface OrgSettings {
  id?: string;
  tenant_id: string;
  default_currency: string | null;
  default_tax_percent: number | null;
  invoice_prefix: string | null;
  quotation_prefix: string | null;
  auto_assign_leads: boolean | null;
  lead_assignment_strategy: string | null;
  enable_workflows: boolean | null;
  enable_ai: boolean | null;
  enable_integrations: boolean | null;
  enable_notifications: boolean | null;
  enable_partner_portal: boolean | null;
  storage_limit_mb: number | null;
  max_users: number | null;
}

export const useOrganizationProfile = () => {
  const { user } = useAuth();
  const { toast } = useToast();
  const queryClient = useQueryClient();

  // Fetch current user's tenant_id
  const { data: profile } = useQuery({
    queryKey: ['my-profile', user?.id],
    queryFn: async () => {
      const { data } = await supabase
        .from('profiles')
        .select('tenant_id')
        .eq('id', user!.id)
        .maybeSingle();
      return data;
    },
    enabled: !!user,
  });

  const tenantId = profile?.tenant_id;

  // Fetch org profile
  const { data: orgProfile, isLoading: profileLoading } = useQuery({
    queryKey: ['org-profile', tenantId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('tenant_organization_profile')
        .select('*')
        .eq('tenant_id', tenantId!)
        .maybeSingle();
      if (error) throw error;
      return data as OrgProfile | null;
    },
    enabled: !!tenantId,
  });

  // Fetch org settings
  const { data: orgSettings, isLoading: settingsLoading } = useQuery({
    queryKey: ['org-settings', tenantId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('tenant_organization_settings')
        .select('*')
        .eq('tenant_id', tenantId!)
        .maybeSingle();
      if (error) throw error;
      return data as OrgSettings | null;
    },
    enabled: !!tenantId,
  });

  // Fetch audit log
  const { data: changeLogs = [] } = useQuery({
    queryKey: ['org-change-logs', tenantId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('organization_change_logs')
        .select('*')
        .eq('tenant_id', tenantId!)
        .order('changed_at', { ascending: false })
        .limit(50);
      if (error) throw error;
      return data || [];
    },
    enabled: !!tenantId,
  });

  // Helper: log a field change
  const logChange = async (field: string, oldVal: string | null, newVal: string | null) => {
    if (!tenantId || !user) return;
    await supabase.from('organization_change_logs').insert({
      tenant_id: tenantId,
      changed_by: user.id,
      field_changed: field,
      old_value: oldVal,
      new_value: newVal,
    });
  };

  // Upsert org profile
  const saveProfile = useMutation({
    mutationFn: async (data: Partial<OrgProfile>) => {
      if (!tenantId || !user) throw new Error('No tenant context');
      const payload = { ...data, tenant_id: tenantId, updated_by: user.id };

      if (orgProfile?.id) {
        // Log changed fields
        const changedFields = Object.entries(data).filter(([k, v]) => {
          const key = k as keyof OrgProfile;
          return orgProfile[key] !== v;
        });
        for (const [field, newVal] of changedFields) {
          await logChange(
            field,
            String((orgProfile as unknown as Record<string, unknown>)[field] ?? ''),
            String(newVal ?? '')
          );
        }
        const { error } = await supabase
          .from('tenant_organization_profile')
          .update(payload)
          .eq('tenant_id', tenantId);
        if (error) throw error;
      } else {
        const { error } = await supabase
          .from('tenant_organization_profile')
          .insert({ ...payload, created_by: user.id, company_name: data.company_name || 'My Company' });
        if (error) throw error;
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['org-profile', tenantId] });
      queryClient.invalidateQueries({ queryKey: ['org-change-logs', tenantId] });
      toast({ title: 'Company profile saved' });
    },
    onError: (e: Error) => toast({ title: 'Save failed', description: e.message, variant: 'destructive' }),
  });

  // Upsert org settings
  const saveSettings = useMutation({
    mutationFn: async (data: Partial<OrgSettings>) => {
      if (!tenantId) throw new Error('No tenant context');
      const payload = { ...data, tenant_id: tenantId };
      if (orgSettings?.id) {
        const { error } = await supabase
          .from('tenant_organization_settings')
          .update(payload)
          .eq('tenant_id', tenantId);
        if (error) throw error;
      } else {
        const { error } = await supabase
          .from('tenant_organization_settings')
          .insert(payload);
        if (error) throw error;
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['org-settings', tenantId] });
      toast({ title: 'Settings saved' });
    },
    onError: (e: Error) => toast({ title: 'Save failed', description: e.message, variant: 'destructive' }),
  });

  // Upload logo
  const uploadLogo = async (file: File): Promise<string | null> => {
    if (!tenantId) return null;
    const ext = file.name.split('.').pop();
    const path = `tenants/${tenantId}/branding/logo.${ext}`;
    const { error } = await supabase.storage
      .from('org-branding')
      .upload(path, file, { upsert: true });
    if (error) {
      toast({ title: 'Upload failed', description: error.message, variant: 'destructive' });
      return null;
    }
    const { data } = supabase.storage.from('org-branding').getPublicUrl(path);
    return data.publicUrl;
  };

  return {
    tenantId,
    orgProfile,
    orgSettings,
    changeLogs,
    profileLoading,
    settingsLoading,
    saveProfile,
    saveSettings,
    uploadLogo,
  };
};
