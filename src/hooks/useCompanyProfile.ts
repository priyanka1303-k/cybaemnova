import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';

export interface CompanyProfile {
  company_name: string;
  legal_name: string | null;
  logo_url: string | null;
  registered_address: string | null;
  corporate_address: string | null;
  address_line1: string | null;
  address_line2: string | null;
  city: string | null;
  state: string | null;
  country: string | null;
  postal_code: string | null;
  cin_number: string | null;
  pan_number: string | null;
  gst_number: string | null;
  tax_id: string | null;
  website: string | null;
  primary_email: string | null;
  primary_phone: string | null;
  authorized_signatory_name: string | null;
  authorized_signatory_designation: string | null;
  signature_image_url: string | null;
  company_stamp_url: string | null;
  brand_color_primary: string | null;
  brand_color_secondary: string | null;
  currency: string | null;
}

/** Build a single readable address string from the profile. */
export function resolveCompanyAddress(p?: CompanyProfile | null): string {
  if (!p) return '';
  if (p.registered_address) return p.registered_address;
  return [p.address_line1, p.address_line2, [p.city, p.state, p.postal_code].filter(Boolean).join(', '), p.country]
    .filter(Boolean)
    .join(', ');
}

/**
 * Single-source company master data hook used across agreements (and future
 * invoices / proposals). RLS limits access to the caller's own tenant.
 */
export const useCompanyProfile = () => {
  const { user } = useAuth();

  const { data: tenantId } = useQuery({
    queryKey: ['my-tenant-id', user?.id],
    queryFn: async () => {
      const { data } = await supabase.from('profiles').select('tenant_id').eq('id', user!.id).maybeSingle();
      return data?.tenant_id ?? null;
    },
    enabled: !!user,
    staleTime: 5 * 60_000,
  });

  const { data: profile, isLoading } = useQuery({
    queryKey: ['company-profile', tenantId],
    enabled: !!tenantId,
    staleTime: 60_000,
    queryFn: async () => {
      const { data, error } = await supabase
        .from('tenant_organization_profile')
        .select('*')
        .eq('tenant_id', tenantId!)
        .maybeSingle();
      if (error) throw error;
      return (data as unknown as CompanyProfile) ?? null;
    },
  });

  /** Returns array of missing fields required for legal-grade PDFs. */
  const missingFields = (() => {
    if (!profile) return ['company profile not configured'];
    const missing: string[] = [];
    if (!profile.legal_name && !profile.company_name) missing.push('Legal Name');
    if (!resolveCompanyAddress(profile)) missing.push('Registered Address');
    if (!profile.gst_number && !profile.cin_number) missing.push('GST or CIN');
    if (!profile.authorized_signatory_name) missing.push('Authorized Signatory');
    return missing;
  })();

  return {
    profile,
    tenantId,
    isLoading,
    isComplete: missingFields.length === 0,
    missingFields,
  };
};
