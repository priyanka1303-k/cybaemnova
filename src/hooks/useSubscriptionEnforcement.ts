import { useState, useEffect, useCallback } from 'react';
import { useTenant } from '@/contexts/TenantContext';
import { supabase } from '@/integrations/supabase/client';
import { usePlanFeatures } from './usePlanFeatures';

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
  const { features, planInfo, hasFeature: planHasFeature, hasModuleAccess, getFeatureLimit, featuresByCategory, loading: featuresLoading, refetch } = usePlanFeatures();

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

  /** Check if a specific feature is available for the current plan - DB-driven */
  const hasFeature = useCallback((featureKey: string): boolean => {
    if (!tenant) return false;
    // Free/Trial/Starter plan: grant full access to all features
    const currentPlan = (tenant.plan || tenant.status || '').toLowerCase();
    if (currentPlan === 'free' || currentPlan === 'starter') return true;
    // During trial, grant growth-level features
    if (isTrial && trialDaysLeft > 0) {
      // Core features always available
      const feat = features.find(f => f.feature_key === featureKey);
      if (!feat) return true;
      if (feat.is_core_feature) return true;
      // During trial, allow features that are enabled in growth plan
      return feat.is_enabled;
    }
    return planHasFeature(featureKey);
  }, [tenant, isTrial, trialDaysLeft, features, planHasFeature]);

  /** Check if writes are allowed based on subscription status */
  const canWrite = useCallback((): boolean => {
    if (!tenant) return false;
    if (isLocked || isReadOnly) return false;
    const status = getSubscriptionStatus();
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

  /** Check usage against limit for a feature */
  const checkUsageLimit = useCallback(async (featureKey: string): Promise<{ allowed: boolean; current: number; limit: number | null }> => {
    if (!tenant) return { allowed: false, current: 0, limit: 0 };

    const limit = getFeatureLimit(featureKey);
    if (limit === null) return { allowed: true, current: 0, limit: null }; // unlimited

    const { data } = await supabase.rpc('get_feature_usage_current', {
      _tenant_id: tenant.id,
      _feature_key: featureKey,
      _period: 'monthly',
    });

    const current = Number(data) || 0;
    return { allowed: current < limit, current, limit };
  }, [tenant, getFeatureLimit]);

  /** Record feature usage */
  const recordUsage = useCallback(async (featureKey: string, value: number = 1) => {
    if (!tenant) return;
    await supabase.from('feature_usage_logs').insert({
      tenant_id: tenant.id,
      feature_key: featureKey,
      usage_value: value,
      period: 'monthly',
      period_start: new Date(new Date().getFullYear(), new Date().getMonth(), 1).toISOString().split('T')[0],
    } as any);
  }, [tenant]);

  /** Get the required plan for a feature (sync version using loaded data) */
  const getRequiredPlan = useCallback((featureKey: string): string => {
    const feat = features.find(f => f.feature_key === featureKey);
    if (!feat) return 'starter';
    if (feat.is_core_feature) return 'starter';
    if (feat.is_enabled) return planInfo?.plan_key || 'starter';
    // Feature not enabled - check which plan enables it (heuristic based on category)
    if (feat.category === 'enterprise' || feat.category === 'communication' || feat.category === 'performance' || feat.category === 'support' || feat.category === 'security' || feat.category === 'integration') {
      return 'enterprise';
    }
    return 'growth';
  }, [features, planInfo]);

  /** Get features grouped by category */
  const getFeaturesByCategory = useCallback(() => featuresByCategory, [featuresByCategory]);

  // Build a featureFlags-compatible array for backward compat
  const featureFlags = features.map(f => ({
    feature_key: f.feature_key,
    feature_name: f.feature_name,
    category: f.category,
    starter_enabled: f.is_core_feature,
    growth_enabled: f.is_enabled || f.is_core_feature,
    enterprise_enabled: true,
  }));

  return {
    hasFeature,
    hasModuleAccess,
    canWrite,
    checkUserLimit,
    checkUsageLimit,
    recordUsage,
    checkDowngradeEligibility,
    getSubscriptionStatus,
    getFeaturesByCategory,
    getRequiredPlan,
    getFeatureLimit,
    featureFlags,
    planInfo,
    isGracePeriod,
    graceDaysLeft,
    loading: featuresLoading,
    refetch,
  };
};
