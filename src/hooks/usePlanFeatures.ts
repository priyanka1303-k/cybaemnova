import { useState, useEffect, useCallback } from 'react';
import { useTenant } from '@/contexts/TenantContext';
import { supabase } from '@/integrations/supabase/client';

interface PlanFeature {
  feature_key: string;
  feature_name: string;
  module_key: string | null;
  category: string;
  is_core_feature: boolean;
  limit_type: string | null;
  is_enabled: boolean;
  limit_value: number | null;
}

interface PlanInfo {
  plan_key: string;
  plan_name: string;
  max_users: number;
  max_projects: number | null;
  max_storage_mb: number | null;
  max_ai_tokens: number | null;
}

export const usePlanFeatures = () => {
  const { tenant } = useTenant();
  const [features, setFeatures] = useState<PlanFeature[]>([]);
  const [planInfo, setPlanInfo] = useState<PlanInfo | null>(null);
  const [loading, setLoading] = useState(true);

  const fetchFeatures = useCallback(async () => {
    if (!tenant) {
      setFeatures([]);
      setPlanInfo(null);
      setLoading(false);
      return;
    }

    try {
      // Get tenant's active subscription with plan_id
      const { data: sub } = await supabase
        .from('tenant_subscriptions')
        .select('plan_id, plan_name')
        .eq('tenant_id', tenant.id)
        .eq('is_active', true)
        .maybeSingle();

      let planId = (sub as any)?.plan_id;

      // Fallback: resolve plan_id from tenant.plan if sub has no plan_id
      if (!planId && tenant.plan) {
        const { data: pm } = await supabase
          .from('plans_master')
          .select('id')
          .eq('plan_key', tenant.plan)
          .eq('is_active', true)
          .maybeSingle();
        planId = (pm as any)?.id;
      }

      if (!planId) {
        // Default to starter
        const { data: pm } = await supabase
          .from('plans_master')
          .select('id')
          .eq('plan_key', 'starter')
          .maybeSingle();
        planId = (pm as any)?.id;
      }

      if (!planId) {
        setLoading(false);
        return;
      }

      // Fetch plan info
      const { data: plan } = await supabase
        .from('plans_master')
        .select('plan_key, plan_name, max_users, max_projects, max_storage_mb, max_ai_tokens')
        .eq('id', planId)
        .maybeSingle();

      if (plan) setPlanInfo(plan as unknown as PlanInfo);

      // Fetch all features with their mapping for this plan
      const { data: allFeatures } = await supabase
        .from('plan_features_master')
        .select('feature_key, feature_name, module_key, category, is_core_feature, limit_type, display_order')
        .eq('is_active', true)
        .order('display_order');

      const { data: mappings } = await supabase
        .from('plan_feature_mapping')
        .select('feature_id, is_enabled, limit_value')
        .eq('plan_id', planId);

      // Get feature IDs for mapping lookup
      const { data: featureIds } = await supabase
        .from('plan_features_master')
        .select('id, feature_key')
        .eq('is_active', true);

      const featureIdMap = new Map((featureIds as any[] || []).map((f: any) => [f.id, f.feature_key]));
      const mappingByKey = new Map<string, { is_enabled: boolean; limit_value: number | null }>();
      (mappings as any[] || []).forEach((m: any) => {
        const key = featureIdMap.get(m.feature_id);
        if (key) mappingByKey.set(key, { is_enabled: m.is_enabled, limit_value: m.limit_value });
      });

      const merged: PlanFeature[] = (allFeatures as any[] || []).map((f: any) => {
        const mapping = mappingByKey.get(f.feature_key);
        return {
          ...f,
          is_enabled: f.is_core_feature ? true : (mapping?.is_enabled ?? false),
          limit_value: mapping?.limit_value ?? null,
        };
      });

      setFeatures(merged);
    } catch (err) {
      console.error('Error fetching plan features:', err);
    } finally {
      setLoading(false);
    }
  }, [tenant]);

  useEffect(() => {
    fetchFeatures();
  }, [fetchFeatures]);

  /** Check if a feature is enabled for the current plan */
  const hasFeature = useCallback((featureKey: string): boolean => {
    if (!tenant) return false;
    const f = features.find(feat => feat.feature_key === featureKey);
    if (!f) return true; // Unknown features allowed by default (core)
    return f.is_enabled;
  }, [tenant, features]);

  /** Check if a module is accessible */
  const hasModuleAccess = useCallback((moduleKey: string): boolean => {
    if (!tenant) return false;
    // Core modules always accessible
    const coreModules = ['dashboard', 'leads', 'deals', 'calling_tracker', 'tasks', 'settings', 'targets', 'quotations', 'board_dashboard', 'clients'];
    if (coreModules.includes(moduleKey)) return true;
    // Check if any enabled feature maps to this module
    return features.some(f => f.module_key === moduleKey && f.is_enabled);
  }, [tenant, features]);

  /** Get the limit for a feature (null = unlimited) */
  const getFeatureLimit = useCallback((featureKey: string): number | null => {
    const f = features.find(feat => feat.feature_key === featureKey);
    return f?.limit_value ?? null;
  }, [features]);

  /** Get required plan for a feature */
  const getRequiredPlan = useCallback(async (featureKey: string): Promise<string> => {
    const { data } = await supabase
      .from('plan_feature_mapping')
      .select(`
        plan_id,
        is_enabled
      `)
      .eq('is_enabled', true);

    if (!data) return 'enterprise';

    // Get feature id
    const { data: feat } = await supabase
      .from('plan_features_master')
      .select('id')
      .eq('feature_key', featureKey)
      .maybeSingle();

    if (!feat) return 'starter';

    const enabledMappings = (data as any[]).filter((m: any) => m.is_enabled);
    const planIds = enabledMappings.map((m: any) => m.plan_id);

    // Check which plans have it
    const { data: plans } = await supabase
      .from('plans_master')
      .select('plan_key, display_order')
      .in('id', planIds)
      .order('display_order');

    if (plans && plans.length > 0) {
      return (plans as any[])[0].plan_key;
    }
    return 'enterprise';
  }, []);

  /** Get features grouped by category */
  const featuresByCategory = features.reduce<Record<string, PlanFeature[]>>((acc, f) => {
    if (!acc[f.category]) acc[f.category] = [];
    acc[f.category].push(f);
    return acc;
  }, {});

  return {
    features,
    planInfo,
    hasFeature,
    hasModuleAccess,
    getFeatureLimit,
    getRequiredPlan,
    featuresByCategory,
    loading,
    refetch: fetchFeatures,
  };
};
