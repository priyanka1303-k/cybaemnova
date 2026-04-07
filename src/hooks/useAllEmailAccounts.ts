import { useMemo } from 'react';
import { useEmailOAuth, EmailOAuthAccount } from '@/hooks/useEmailOAuth';
import { useUserEmailConfig, UserEmailConfig } from '@/hooks/useUserEmailConfig';
import { useDomainEmailIdentities, DomainEmailIdentity } from '@/hooks/useDomainEmailIdentities';

export interface EmailAccount {
  id: string;
  type: 'oauth' | 'smtp' | 'domain';
  provider: 'google' | 'microsoft' | 'smtp' | 'domain';
  email: string;
  displayName: string;
  label: string;
  isDefault: boolean;
  isVerified: boolean;
  isShared: boolean;
  replyTo?: string;
  signatureOverride?: string | null;
  raw: EmailOAuthAccount | UserEmailConfig | DomainEmailIdentity;
}

export const useAllEmailAccounts = () => {
  const {
    accounts: oauthAccounts,
    isLoading: oauthLoading,
  } = useEmailOAuth();

  const {
    emailConfigs,
    isLoading: smtpLoading,
  } = useUserEmailConfig();

  const {
    accessibleIdentities,
    isLoading: identitiesLoading,
  } = useDomainEmailIdentities();

  const allAccounts: EmailAccount[] = useMemo(() => {
    const list: EmailAccount[] = [];

    // Add OAuth accounts
    oauthAccounts.forEach((acct) => {
      const providerLabel = acct.provider === 'google' ? 'Gmail' : 'Outlook';
      const displayName = providerLabel;
      list.push({
        id: `oauth-${acct.id}`,
        type: 'oauth',
        provider: acct.provider,
        email: acct.email,
        displayName,
        label: `${displayName} <${acct.email}>`,
        isDefault: false,
        isVerified: acct.is_active,
        isShared: false,
        raw: acct,
      });
    });

    // Add SMTP configs
    emailConfigs.forEach((cfg) => {
      const displayName = (cfg as any).display_name || cfg.from_name || cfg.email_address.split('@')[0];
      list.push({
        id: `smtp-${cfg.id}`,
        type: 'smtp',
        provider: 'smtp',
        email: cfg.email_address,
        displayName,
        label: `${displayName} <${cfg.email_address}>`,
        isDefault: cfg.is_default || false,
        isVerified: cfg.is_verified || false,
        isShared: (cfg as any).is_shared || false,
        raw: cfg,
      });
    });

    // Add Domain email identities
    accessibleIdentities.forEach((identity) => {
      list.push({
        id: `domain-${identity.id}`,
        type: 'domain',
        provider: 'domain',
        email: identity.email_address,
        displayName: identity.display_name,
        label: `${identity.display_name} <${identity.email_address}>`,
        isDefault: identity.is_default,
        isVerified: identity.is_active,
        isShared: identity.identity_type === 'shared',
        replyTo: identity.reply_to_email || undefined,
        signatureOverride: identity.signature_override,
        raw: identity,
      });
    });

    // Sort: default first, then by display name
    list.sort((a, b) => {
      if (a.isDefault && !b.isDefault) return -1;
      if (!a.isDefault && b.isDefault) return 1;
      return a.displayName.localeCompare(b.displayName);
    });

    return list;
  }, [oauthAccounts, emailConfigs, accessibleIdentities]);

  const defaultAccount = allAccounts.find((a) => a.isDefault) || allAccounts[0] || null;

  return {
    allAccounts,
    defaultAccount,
    isLoading: oauthLoading || smtpLoading || identitiesLoading,
  };
};
