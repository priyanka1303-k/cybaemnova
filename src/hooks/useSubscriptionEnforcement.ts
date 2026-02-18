import { useState, useEffect, useCallback } from 'react';
import { useTenant } from '@/contexts/TenantContext';
import { supabase } from '@/integrations/supabase/client';

interface FeatureFlag {
  feature_key: string;
  feature_name: string;
  category: string;
  starter_enabled: boolean;
  growth_enabled: boolean;
  enterprise_enabled: boolean;
}

interface UserLimitInfo {
  allowed: boolean;
  current_users: number;
  max_users: number;
  plan: string;
  reason?: string;
  status?: string;
}

export type SubscriptionStatus = 'trial' | 'active' | 'past_due' | 'suspended' | 'cancelled' | 'locked' | 'grace_period';

export const useSubscriptionEnforcement = () => {
  const { tenant, isTrial, trialDaysLeft, isReadOnly, isLocked, isGracePeriod, graceDaysLeft } = useTenant();
  const [featureFlags, setFeatureFlags] = useState<FeatureFlag[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchFlags = async () => {
      const { data } = await supabase
        .from('feature_flags')
        .select('feature_key, feature_name, category, starter_enabled, growth_enabled, enterprise_enabled');
      setFeatureFlags((data as unknown as FeatureFlag[]) || []);
      setLoading(false);
    };
    fetchFlags();
  }, []);

  /** Get the subscription status for display purposes */
  const getSubscriptionStatus = useCallback((): SubscriptionStatus => {
    if (!tenant) return 'cancelled';
    const status = tenant.status;
    if (status === 'trial') return isTrial && trialDaysLeft <= 0 ? 'past_due' : 'trial';
    if (isGracePeriod) return 'grace_period';
    if (status === 'active') return 'active';
    if (status === 'past_due') return 'past_due';
    if (status === 'suspended') return 'suspended';
    if (status === 'locked') return 'locked';
    return 'cancelled';
  }, [tenant, isTrial, trialDaysLeft, isGracePeriod]);

  /** Check if a specific feature is available for the current plan */
  const hasFeature = useCallback((featureKey: string): boolean => {
    if (!tenant) return false;
    const flag = featureFlags.find(f => f.feature_key === featureKey);
    if (!flag) return true; // If not in feature_flags, allow by default (core)

    const plan = tenant.plan;
    if (plan === 'enterprise') return flag.enterprise_enabled;
    if (plan === 'professional' || plan === 'growth') return flag.growth_enabled;
    if (plan === 'trial') return flag.growth_enabled; // Trial gets growth features
    return flag.starter_enabled;
  }, [tenant, featureFlags]);

  /** Check if writes are allowed based on subscription status */
  const canWrite = useCallback((): boolean => {
    if (!tenant) return false;
    if (isLocked || isReadOnly) return false;
    const status = getSubscriptionStatus();
    // Grace period allows writes, past_due restricts new writes
    if (status === 'past_due') return false;
    return status !== 'suspended' && status !== 'cancelled' && status !== 'locked';
  }, [tenant, isLocked, isReadOnly, getSubscriptionStatus]);

  /** Check if a downgrade is safe */
  const checkDowngradeEligibility = useCallback(async (targetPlan: string) => {
    if (!tenant) return { allowed: false, warnings: ['No tenant'] };
    const { data, error } = await supabase.rpc('check_downgrade_eligibility', {
      _tenant_id: tenant.id,
      _target_plan: targetPlan,
    });
    if (error) return { allowed: false, warnings: ['Check failed'] };
    return data as unknown as { allowed: boolean; active_users: number; max_users_for_plan: number; warnings: string[] };
  }, [tenant]);

  /** Check user limit before creating users */
  const checkUserLimit = useCallback(async (): Promise<UserLimitInfo> => {
    if (!tenant) return { allowed: false, current_users: 0, max_users: 0, plan: '', reason: 'No tenant' };

    const { data, error } = await supabase.rpc('check_tenant_user_limit', {
      _tenant_id: tenant.id,
    });

    if (error || !data) {
      return { allowed: false, current_users: 0, max_users: 0, plan: '', reason: 'Check failed' };
    }

    return data as unknown as UserLimitInfo;
  }, [tenant]);

  /** Get features grouped by category */
  const getFeaturesByCategory = useCallback(() => {
    const grouped: Record<string, FeatureFlag[]> = {};
    featureFlags.forEach(f => {
      if (!grouped[f.category]) grouped[f.category] = [];
      grouped[f.category].push(f);
    });
    return grouped;
  }, [featureFlags]);

  /** Get the required plan for a feature */
  const getRequiredPlan = useCallback((featureKey: string): string => {
    const flag = featureFlags.find(f => f.feature_key === featureKey);
    if (!flag) return 'starter';
    if (flag.starter_enabled) return 'starter';
    if (flag.growth_enabled) return 'growth';
    return 'enterprise';
  }, [featureFlags]);

  return {
    hasFeature,
    canWrite,
    checkUserLimit,
    checkDowngradeEligibility,
    getSubscriptionStatus,
    getFeaturesByCategory,
    getRequiredPlan,
    featureFlags,
    isGracePeriod,
    graceDaysLeft,
    loading,
  };
};
