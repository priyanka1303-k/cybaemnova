import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useTenantFilter } from './useTenantFilter';
import { toast } from 'sonner';

export interface ClientBrand {
  id: string;
  tenant_id: string;
  client_id: string | null;
  name: string;
  slug: string;
  logo_url: string | null;
  favicon_url: string | null;
  login_bg_url: string | null;
  primary_color: string;
  secondary_color: string;
  accent_color: string;
  font_family: string;
  theme_mode: string;
  button_radius: string;
  sidebar_style: string;
  footer_text: string | null;
  support_email: string | null;
  support_phone: string | null;
  address: string | null;
  social_links: Record<string, string>;
  welcome_text: string | null;
  is_active: boolean;
  is_default: boolean;
  created_at: string;
  updated_at: string;
}

export interface BrandDomain {
  id: string;
  brand_id: string;
  tenant_id: string;
  domain: string;
  type: string;
  verification_token: string;
  dns_status: string;
  ssl_status: string;
  verified_at: string | null;
}

export interface BrandEmailTemplate {
  id: string;
  brand_id: string;
  tenant_id: string;
  template_key: string;
  subject: string;
  html_body: string;
  variables: any[];
  signature_html: string | null;
  is_active: boolean;
}

export const TEMPLATE_KEYS = [
  { key: 'ticket_created', label: 'Ticket Created' },
  { key: 'ticket_updated', label: 'Ticket Updated' },
  { key: 'sla_breach', label: 'SLA Breach Alert' },
  { key: 'password_reset', label: 'Password Reset' },
  { key: 'invoice', label: 'Invoice' },
  { key: 'approval', label: 'Approval Request' },
];

export function useClientBrands() {
  const { tenantId } = useTenantFilter();
  return useQuery({
    queryKey: ['client-brands', tenantId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('client_brands' as any)
        .select('*')
        .eq('tenant_id', tenantId!)
        .order('created_at', { ascending: false });
      if (error) throw error;
      return (data || []) as unknown as ClientBrand[];
    },
    enabled: !!tenantId,
  });
}

export function useBrandDomains(brandId: string | null) {
  return useQuery({
    queryKey: ['brand-domains', brandId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('client_brand_domains' as any)
        .select('*')
        .eq('brand_id', brandId!);
      if (error) throw error;
      return (data || []) as unknown as BrandDomain[];
    },
    enabled: !!brandId,
  });
}

export function useBrandEmailTemplates(brandId: string | null) {
  return useQuery({
    queryKey: ['brand-emails', brandId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('client_brand_email_templates' as any)
        .select('*')
        .eq('brand_id', brandId!);
      if (error) throw error;
      return (data || []) as unknown as BrandEmailTemplate[];
    },
    enabled: !!brandId,
  });
}

export function useUpsertBrand() {
  const qc = useQueryClient();
  const { tenantId } = useTenantFilter();
  return useMutation({
    mutationFn: async (brand: Partial<ClientBrand> & { name: string; slug: string }) => {
      const payload = { ...brand, tenant_id: tenantId };
      const { data, error } = brand.id
        ? await supabase.from('client_brands' as any).update(payload).eq('id', brand.id).select().single()
        : await supabase.from('client_brands' as any).insert(payload as any).select().single();
      if (error) throw error;
      return data as unknown as ClientBrand;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['client-brands'] });
      toast.success('Brand saved');
    },
    onError: (e: any) => toast.error(e.message || 'Failed to save brand'),
  });
}

export function useDeleteBrand() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from('client_brands' as any).delete().eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['client-brands'] });
      toast.success('Brand deleted');
    },
  });
}

export function useUpsertDomain() {
  const qc = useQueryClient();
  const { tenantId } = useTenantFilter();
  return useMutation({
    mutationFn: async (d: Partial<BrandDomain> & { brand_id: string; domain: string }) => {
      const payload = { ...d, tenant_id: tenantId };
      const { data, error } = d.id
        ? await supabase.from('client_brand_domains' as any).update(payload).eq('id', d.id).select().single()
        : await supabase.from('client_brand_domains' as any).insert(payload as any).select().single();
      if (error) throw error;
      return data;
    },
    onSuccess: (_, v) => {
      qc.invalidateQueries({ queryKey: ['brand-domains', v.brand_id] });
      toast.success('Domain saved');
    },
    onError: (e: any) => toast.error(e.message || 'Failed'),
  });
}

export function useDeleteDomain(brandId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from('client_brand_domains' as any).delete().eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ['brand-domains', brandId] }),
  });
}

export function useUpsertEmailTemplate() {
  const qc = useQueryClient();
  const { tenantId } = useTenantFilter();
  return useMutation({
    mutationFn: async (t: Partial<BrandEmailTemplate> & { brand_id: string; template_key: string; subject: string; html_body: string }) => {
      const payload = { ...t, tenant_id: tenantId };
      const { data, error } = t.id
        ? await supabase.from('client_brand_email_templates' as any).update(payload).eq('id', t.id).select().single()
        : await supabase.from('client_brand_email_templates' as any).insert(payload as any).select().single();
      if (error) throw error;
      return data;
    },
    onSuccess: (_, v) => {
      qc.invalidateQueries({ queryKey: ['brand-emails', v.brand_id] });
      toast.success('Template saved');
    },
    onError: (e: any) => toast.error(e.message || 'Failed'),
  });
}

export async function uploadBrandAsset(file: File, brandId: string, tenantId: string, kind: string) {
  const ext = file.name.split('.').pop();
  const path = `${tenantId}/${brandId}/${kind}-${Date.now()}.${ext}`;
  const { error } = await supabase.storage.from('client-branding').upload(path, file, {
    upsert: true,
    contentType: file.type,
  });
  if (error) throw error;
  const { data } = supabase.storage.from('client-branding').getPublicUrl(path);
  await supabase.from('client_brand_assets' as any).insert({
    brand_id: brandId,
    tenant_id: tenantId,
    kind,
    storage_path: path,
    public_url: data.publicUrl,
    mime: file.type,
    size_bytes: file.size,
  } as any);
  return data.publicUrl;
}
