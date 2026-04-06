import { useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { useOrganizationSettings } from '@/hooks/useOrganizationSettings';
import {
  useEmailSignatures,
  useEmailBranding,
  generateSignatureHtml,
  generateBrandingHeaderHtml,
  generateBrandingFooterHtml,
} from '@/hooks/useEmailBranding';
import { useUserEmailConfig } from '@/hooks/useUserEmailConfig';

export interface EmailVariables {
  user_name: string;
  user_email: string;
  designation: string;
  phone: string;
  company_name: string;
  company_email: string;
  company_phone: string;
  website: string;
  company_address: string;
  logo_url: string;
}

export const EMAIL_VARIABLE_GROUPS = [
  {
    label: 'User',
    variables: [
      { key: '{{user_name}}', label: 'Your Name' },
      { key: '{{user_email}}', label: 'Your Email' },
      { key: '{{designation}}', label: 'Designation' },
      { key: '{{phone}}', label: 'Phone Number' },
    ],
  },
  {
    label: 'Company',
    variables: [
      { key: '{{company_name}}', label: 'Company Name' },
      { key: '{{company_email}}', label: 'Company Email' },
      { key: '{{company_phone}}', label: 'Company Phone' },
      { key: '{{website}}', label: 'Website' },
      { key: '{{company_address}}', label: 'Company Address' },
    ],
  },
  {
    label: 'Recipient',
    variables: [
      { key: '{{name}}', label: 'Contact Name' },
      { key: '{{contact_name}}', label: 'Contact Name (alt)' },
      { key: '{{company}}', label: 'Contact Company' },
      { key: '{{email}}', label: 'Contact Email' },
    ],
  },
];

export const useEmailVariables = (leadData?: {
  name?: string;
  company?: string;
  email?: string;
}) => {
  const { user } = useAuth();
  const { companyInfo } = useOrganizationSettings();
  const { defaultSignature } = useEmailSignatures();
  const { branding } = useEmailBranding();
  const { defaultConfig: userEmailConfig } = useUserEmailConfig();

  const { data: userProfile } = useQuery({
    queryKey: ['email-user-profile', user?.id],
    queryFn: async () => {
      if (!user?.id) return null;
      const { data } = await supabase
        .from('profiles')
        .select('full_name, email, employee_title, mobile')
        .eq('id', user.id)
        .maybeSingle();
      return data;
    },
    enabled: !!user?.id,
  });

  // User email config takes priority for sending identity
  const variables: EmailVariables = useMemo(() => ({
    user_name: userEmailConfig?.from_name || defaultSignature?.display_name || userProfile?.full_name || user?.user_metadata?.full_name || 'Team',
    user_email: userEmailConfig?.email_address || defaultSignature?.email || userProfile?.email || user?.email || '',
    designation: defaultSignature?.designation || userProfile?.employee_title || 'Sales Executive',
    phone: defaultSignature?.phone || userProfile?.mobile || '',
    company_name: branding?.company_name || companyInfo.name || 'Company',
    company_email: companyInfo.email || '',
    company_phone: companyInfo.phone || '',
    website: defaultSignature?.website || companyInfo.website || '',
    company_address: companyInfo.address || '',
    logo_url: branding?.logo_url || companyInfo.logo_url || '',
  }), [userEmailConfig, defaultSignature, userProfile, user, companyInfo, branding]);

  const replacePlaceholders = useMemo(() => {
    return (text: string): string => {
      if (!text) return text;
      return text
        .replace(/\{\{user_name\}\}/g, variables.user_name)
        .replace(/\{\{sender_name\}\}/g, variables.user_name)
        .replace(/\{\{user_email\}\}/g, variables.user_email)
        .replace(/\{\{designation\}\}/g, variables.designation)
        .replace(/\{\{phone\}\}/g, variables.phone || '')
        .replace(/\{\{company_name\}\}/g, variables.company_name)
        .replace(/\{\{company_email\}\}/g, variables.company_email)
        .replace(/\{\{company_phone\}\}/g, variables.company_phone)
        .replace(/\{\{website\}\}/g, variables.website)
        .replace(/\{\{company_address\}\}/g, variables.company_address)
        .replace(/\{\{name\}\}/g, leadData?.name || 'Sir/Madam')
        .replace(/\{\{contact_name\}\}/g, leadData?.name || 'Sir/Madam')
        .replace(/\{\{company\}\}/g, leadData?.company || '')
        .replace(/\{\{email\}\}/g, leadData?.email || '');
    };
  }, [variables, leadData]);

  // Use saved signature style if available, otherwise generate basic one
  const signatureHtml = useMemo(() => {
    if (defaultSignature) {
      return generateSignatureHtml(defaultSignature, branding);
    }
    // Fallback: basic signature
    const lines: string[] = [];
    lines.push(`<strong>${variables.user_name}</strong>`);
    if (variables.designation) lines.push(variables.designation);
    if (variables.company_name) lines.push(variables.company_name);
    if (variables.phone) lines.push(`📞 ${variables.phone}`);
    if (variables.user_email) lines.push(`✉ ${variables.user_email}`);
    if (variables.website) lines.push(`🌐 ${variables.website}`);
    return `<p style="margin-top:16px">Best Regards,<br/>${lines.join('<br/>')}</p>`;
  }, [defaultSignature, branding, variables]);

  // Branding header/footer
  const brandingHeaderHtml = useMemo(() => {
    if (!branding?.is_active) return '';
    return generateBrandingHeaderHtml(branding);
  }, [branding]);

  const brandingFooterHtml = useMemo(() => {
    if (!branding?.is_active) return '';
    return generateBrandingFooterHtml(branding);
  }, [branding]);

  return {
    variables,
    replacePlaceholders,
    signatureHtml,
    brandingHeaderHtml,
    brandingFooterHtml,
    userProfile,
    branding,
    userEmailConfig,
    hasPersonalEmail: !!userEmailConfig,
  };
};
