import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/hooks/use-toast';

export interface EmailSignature {
  id: string;
  user_id: string;
  tenant_id: string | null;
  signature_name: string;
  display_name: string | null;
  designation: string | null;
  phone: string | null;
  email: string | null;
  website: string | null;
  logo_url: string | null;
  photo_url: string | null;
  brand_color: string;
  font_family: string;
  layout_style: 'classic' | 'modern' | 'compact';
  is_default: boolean;
  is_active: boolean;
}

export interface EmailBranding {
  id: string;
  tenant_id: string;
  company_name: string | null;
  logo_url: string | null;
  primary_color: string;
  secondary_color: string;
  font_family: string;
  header_style: 'logo_only' | 'logo_name' | 'name_only';
  footer_style: 'signature_only' | 'address_only' | 'signature_address' | 'minimal';
  email_width: number;
  footer_text: string | null;
  is_active: boolean;
}

export const useEmailSignatures = () => {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const { toast } = useToast();

  const { data: signatures = [], isLoading } = useQuery({
    queryKey: ['email_signatures', user?.id],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('email_signatures')
        .select('*')
        .eq('user_id', user!.id)
        .order('is_default', { ascending: false });
      if (error) throw error;
      return data as unknown as EmailSignature[];
    },
    enabled: !!user?.id,
  });

  const defaultSignature = signatures.find(s => s.is_default) || signatures[0] || null;

  const upsertSignature = useMutation({
    mutationFn: async (data: Partial<EmailSignature> & { id?: string }) => {
      if (data.id) {
        const { error } = await supabase
          .from('email_signatures')
          .update({ ...data, updated_at: new Date().toISOString() } as any)
          .eq('id', data.id);
        if (error) throw error;
      } else {
        const { error } = await supabase
          .from('email_signatures')
          .insert({ ...data, user_id: user!.id } as any);
        if (error) throw error;
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['email_signatures'] });
      toast({ title: 'Signature saved successfully' });
    },
    onError: (err: Error) => {
      toast({ title: 'Failed to save signature', description: err.message, variant: 'destructive' });
    },
  });

  const deleteSignature = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from('email_signatures').delete().eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['email_signatures'] });
      toast({ title: 'Signature deleted' });
    },
  });

  return { signatures, defaultSignature, isLoading, upsertSignature, deleteSignature };
};

export const useEmailBranding = () => {
  const queryClient = useQueryClient();
  const { toast } = useToast();

  const { data: branding, isLoading } = useQuery({
    queryKey: ['email_branding'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('email_branding')
        .select('*')
        .limit(1)
        .maybeSingle();
      if (error) throw error;
      return data as unknown as EmailBranding | null;
    },
  });

  const upsertBranding = useMutation({
    mutationFn: async (data: Partial<EmailBranding>) => {
      if (branding?.id) {
        const { error } = await supabase
          .from('email_branding')
          .update({ ...data, updated_at: new Date().toISOString() } as any)
          .eq('id', branding.id);
        if (error) throw error;
      } else {
        // Get tenant_id from profile
        const { data: { user } } = await supabase.auth.getUser();
        if (!user) throw new Error('Not authenticated');
        const { data: profile } = await supabase
          .from('profiles')
          .select('tenant_id')
          .eq('id', user.id)
          .maybeSingle();

        const { error } = await supabase
          .from('email_branding')
          .insert({ ...data, tenant_id: profile?.tenant_id || 'default' } as any);
        if (error) throw error;
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['email_branding'] });
      toast({ title: 'Email branding saved successfully' });
    },
    onError: (err: Error) => {
      toast({ title: 'Failed to save branding', description: err.message, variant: 'destructive' });
    },
  });

  return { branding, isLoading, upsertBranding };
};

// Generate signature HTML from a signature object + branding
export const generateSignatureHtml = (
  sig: Partial<EmailSignature>,
  branding?: Partial<EmailBranding> | null,
): string => {
  const color = sig.brand_color || branding?.primary_color || '#0A66C2';
  const font = sig.font_family || branding?.font_family || 'Inter';
  const layout = sig.layout_style || 'modern';

  const name = sig.display_name || '';
  const designation = sig.designation || '';
  const phone = sig.phone || '';
  const email = sig.email || '';
  const website = sig.website || '';
  const logoUrl = sig.logo_url || branding?.logo_url || '';

  if (layout === 'compact') {
    return `<div style="font-family:${font},Arial,sans-serif;font-size:12px;color:#333;margin-top:16px;border-top:1px solid #eee;padding-top:8px"><strong style="color:${color}">${name}</strong>${designation ? ` · ${designation}` : ''}${phone ? ` · 📞 ${phone}` : ''}${email ? ` · ${email}` : ''}${website ? ` · ${website}` : ''}</div>`;
  }

  if (layout === 'classic') {
    const lines: string[] = [];
    lines.push(`Best Regards,`);
    if (name) lines.push(`<strong>${name}</strong>`);
    if (designation) lines.push(designation);
    if (phone) lines.push(`📞 ${phone}`);
    if (email) lines.push(`✉ ${email}`);
    if (website) lines.push(`🌐 ${website}`);
    return `<div style="font-family:${font},Arial,sans-serif;font-size:13px;color:#333;margin-top:16px">${lines.join('<br/>')}</div>`;
  }

  // Modern layout (default)
  return `<table style="font-family:${font},Arial,sans-serif;font-size:13px;color:#333;margin-top:20px;border-top:2px solid ${color};padding-top:12px" cellpadding="0" cellspacing="0"><tr>${logoUrl ? `<td style="padding-right:12px;vertical-align:top"><img src="${logoUrl}" alt="" style="width:48px;height:48px;border-radius:8px;object-fit:contain" /></td>` : ''}<td style="vertical-align:top"><div style="font-weight:700;font-size:14px;color:${color}">${name}</div>${designation ? `<div style="font-size:12px;color:#666;margin-top:2px">${designation}</div>` : ''}${phone ? `<div style="font-size:12px;margin-top:4px">📞 ${phone}</div>` : ''}${email ? `<div style="font-size:12px">✉ ${email}</div>` : ''}${website ? `<div style="font-size:12px">🌐 ${website}</div>` : ''}</td></tr></table>`;
};

// Generate branding header HTML
export const generateBrandingHeaderHtml = (branding: Partial<EmailBranding>): string => {
  const color = branding.primary_color || '#0A66C2';
  const bg = branding.secondary_color || '#F5F5F5';
  const font = branding.font_family || 'Inter';
  const style = branding.header_style || 'logo_name';
  const width = branding.email_width || 600;

  let inner = '';
  if (style === 'logo_only' && branding.logo_url) {
    inner = `<img src="${branding.logo_url}" alt="${branding.company_name || ''}" style="max-height:40px" />`;
  } else if (style === 'name_only') {
    inner = `<span style="font-size:18px;font-weight:700;color:${color}">${branding.company_name || ''}</span>`;
  } else {
    inner = `${branding.logo_url ? `<img src="${branding.logo_url}" alt="" style="max-height:32px;margin-right:10px;vertical-align:middle" />` : ''}<span style="font-size:18px;font-weight:700;color:${color};vertical-align:middle">${branding.company_name || ''}</span>`;
  }

  return `<div style="font-family:${font},Arial,sans-serif;background:${bg};padding:16px 24px;text-align:center;max-width:${width}px">${inner}</div>`;
};

// Generate branding footer HTML
export const generateBrandingFooterHtml = (branding: Partial<EmailBranding>): string => {
  const color = branding.primary_color || '#0A66C2';
  const font = branding.font_family || 'Inter';
  const text = branding.footer_text || '';

  return `<div style="font-family:${font},Arial,sans-serif;font-size:11px;color:#999;text-align:center;padding:16px 24px;border-top:1px solid #eee;margin-top:24px">${branding.company_name || ''}${text ? ` | ${text}` : ''}</div>`;
};
