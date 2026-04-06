import { useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { useOrganizationSettings } from '@/hooks/useOrganizationSettings';

export interface EmailVariables {
  // User
  user_name: string;
  user_email: string;
  designation: string;
  phone: string;
  // Company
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

  const { data: userProfile } = useQuery({
    queryKey: ['email-user-profile', user?.id],
    queryFn: async () => {
      if (!user?.id) return null;
      const { data } = await supabase
        .from('profiles')
        .select('full_name, email, designation, phone')
        .eq('id', user.id)
        .maybeSingle();
      return data;
    },
    enabled: !!user?.id,
  });

  const variables: EmailVariables = useMemo(() => ({
    user_name: userProfile?.full_name || user?.user_metadata?.full_name || 'Team',
    user_email: userProfile?.email || user?.email || '',
    designation: userProfile?.designation || 'Sales Executive',
    phone: userProfile?.phone || '',
    company_name: companyInfo.name || 'Company',
    company_email: companyInfo.email || '',
    company_phone: companyInfo.phone || '',
    website: companyInfo.website || '',
    company_address: companyInfo.address || '',
    logo_url: companyInfo.logo_url || '',
  }), [userProfile, user, companyInfo]);

  const replacePlaceholders = useMemo(() => {
    return (text: string): string => {
      if (!text) return text;
      return text
        // User
        .replace(/\{\{user_name\}\}/g, variables.user_name)
        .replace(/\{\{sender_name\}\}/g, variables.user_name)
        .replace(/\{\{user_email\}\}/g, variables.user_email)
        .replace(/\{\{designation\}\}/g, variables.designation)
        .replace(/\{\{phone\}\}/g, variables.phone || '')
        // Company
        .replace(/\{\{company_name\}\}/g, variables.company_name)
        .replace(/\{\{company_email\}\}/g, variables.company_email)
        .replace(/\{\{company_phone\}\}/g, variables.company_phone)
        .replace(/\{\{website\}\}/g, variables.website)
        .replace(/\{\{company_address\}\}/g, variables.company_address)
        // Lead/Recipient
        .replace(/\{\{name\}\}/g, leadData?.name || 'Sir/Madam')
        .replace(/\{\{contact_name\}\}/g, leadData?.name || 'Sir/Madam')
        .replace(/\{\{company\}\}/g, leadData?.company || '')
        .replace(/\{\{email\}\}/g, leadData?.email || '');
    };
  }, [variables, leadData]);

  const generateSignatureHtml = useMemo(() => {
    const lines: string[] = [];
    lines.push(`<strong>${variables.user_name}</strong>`);
    if (variables.designation) lines.push(variables.designation);
    if (variables.company_name) lines.push(variables.company_name);
    if (variables.phone) lines.push(`📞 ${variables.phone}`);
    if (variables.user_email) lines.push(`✉ ${variables.user_email}`);
    if (variables.website) lines.push(`🌐 ${variables.website}`);

    return `<p style="margin-top:16px">Best Regards,<br/>${lines.join('<br/>')}</p>`;
  }, [variables]);

  return {
    variables,
    replacePlaceholders,
    signatureHtml: generateSignatureHtml,
    userProfile,
  };
};
