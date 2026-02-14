import React, { createContext, useContext, useEffect, useState } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { supabase } from '@/integrations/supabase/client';

interface Tenant {
  id: string;
  name: string;
  company_domain: string | null;
  status: string;
  plan: string;
  trial_expires_at: string | null;
  trial_starts_at: string | null;
  is_read_only: boolean;
  max_users: number;
  user_limit: number;
  currency: string;
  country: string;
  settings: Record<string, any>;
}

interface Subscription {
  id: string;
  plan_name: string;
  price_per_user: number;
  currency: string;
  billing_interval: string;
  active_users: number;
  is_active: boolean;
  current_period_start: string | null;
  current_period_end: string | null;
}

interface TenantContextType {
  tenant: Tenant | null;
  subscription: Subscription | null;
  isOwner: boolean;
  isTrial: boolean;
  trialDaysLeft: number;
  isGracePeriod: boolean;
  graceDaysLeft: number;
  isReadOnly: boolean;
  isLocked: boolean;
  loading: boolean;
  refreshTenant: () => Promise<void>;
}

const TenantContext = createContext<TenantContextType | undefined>(undefined);

export const TenantProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { user } = useAuth();
  const [tenant, setTenant] = useState<Tenant | null>(null);
  const [subscription, setSubscription] = useState<Subscription | null>(null);
  const [isOwner, setIsOwner] = useState(false);
  const [loading, setLoading] = useState(true);

  const fetchTenant = async () => {
    if (!user) {
      setTenant(null);
      setSubscription(null);
      setIsOwner(false);
      setLoading(false);
      return;
    }

    try {
      // Get tenant via membership
      const { data: membership } = await supabase
        .from('tenant_memberships')
        .select('tenant_id, is_owner')
        .eq('user_id', user.id)
        .eq('is_active', true)
        .maybeSingle();

      if (!membership) {
        // Fallback: check profile for tenant_id
        const { data: profile } = await supabase
          .from('profiles')
          .select('tenant_id')
          .eq('id', user.id)
          .maybeSingle();

        if (profile?.tenant_id) {
          const { data: tenantData } = await supabase
            .from('tenants')
            .select('*')
            .eq('id', profile.tenant_id)
            .maybeSingle();

          if (tenantData) {
            setTenant(tenantData as unknown as Tenant);
          }
        }
        setLoading(false);
        return;
      }

      setIsOwner(membership.is_owner);

      const { data: tenantData } = await supabase
        .from('tenants')
        .select('*')
        .eq('id', membership.tenant_id)
        .maybeSingle();

      if (tenantData) {
        setTenant(tenantData as unknown as Tenant);
      }

      // Fetch subscription
      const { data: subData } = await supabase
        .from('tenant_subscriptions')
        .select('*')
        .eq('tenant_id', membership.tenant_id)
        .eq('is_active', true)
        .maybeSingle();

      if (subData) {
        setSubscription(subData as unknown as Subscription);
      }
    } catch (err) {
      console.error('Error fetching tenant:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchTenant();
  }, [user]);

  const isTrial = tenant?.status === 'trial';
  const trialDaysLeft = tenant?.trial_expires_at
    ? Math.max(0, Math.ceil((new Date(tenant.trial_expires_at).getTime() - Date.now()) / (1000 * 60 * 60 * 24)))
    : 0;
  // Grace period: trial expired but within 3 days
  const isGracePeriod = tenant?.status === 'past_due' && tenant?.trial_expires_at
    ? (Date.now() - new Date(tenant.trial_expires_at).getTime()) < 3 * 24 * 60 * 60 * 1000
    : false;
  const graceDaysLeft = isGracePeriod && tenant?.trial_expires_at
    ? Math.max(0, 3 - Math.ceil((Date.now() - new Date(tenant.trial_expires_at).getTime()) / (1000 * 60 * 60 * 24)))
    : 0;
  const isReadOnly = tenant?.is_read_only ?? false;
  const isLocked = tenant?.status === 'locked' || tenant?.status === 'suspended';

  return (
    <TenantContext.Provider value={{
      tenant,
      subscription,
      isOwner,
      isTrial,
      trialDaysLeft,
      isGracePeriod,
      graceDaysLeft,
      isReadOnly,
      isLocked,
      loading,
      refreshTenant: fetchTenant,
    }}>
      {children}
    </TenantContext.Provider>
  );
};

export const useTenant = () => {
  const context = useContext(TenantContext);
  if (!context) throw new Error('useTenant must be used within TenantProvider');
  return context;
};
