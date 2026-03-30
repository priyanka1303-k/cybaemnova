import { useState, useEffect, useCallback } from 'react';
import { supabase } from '@/integrations/supabase/client';

export interface DynamicPlan {
  id: string;
  plan_key: string;
  plan_name: string;
  description: string | null;
  monthly_price_per_user: number;
  yearly_price_per_user: number;
  max_users: number;
  max_projects: number | null;
  max_storage_mb: number | null;
  max_ai_tokens: number | null;
  is_active: boolean;
  display_order: number;
}

export interface DynamicPlanFeature {
  id: string;
  feature_key: string;
  feature_name: string;
  module_key: string | null;
  category: string;
  description: string | null;
  is_core_feature: boolean;
  limit_type: string | null;
  display_order: number;
}

export interface PlanFeatureMapping {
  plan_id: string;
  feature_id: string;
  is_enabled: boolean;
  limit_value: number | null;
}

export interface PlanWithFeatures extends DynamicPlan {
  features: Array<DynamicPlanFeature & { is_enabled: boolean; limit_value: number | null }>;
}

/**
 * Fetches plans, features, and their mappings from the database.
 * This is the single source of truth — matches Super Admin configuration.
 */
export const useDynamicPlans = () => {
  const [plans, setPlans] = useState<DynamicPlan[]>([]);
  const [features, setFeatures] = useState<DynamicPlanFeature[]>([]);
  const [mappings, setMappings] = useState<PlanFeatureMapping[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchPlans = useCallback(async () => {
    setLoading(true);
    try {
      const [plansRes, featuresRes, mappingsRes] = await Promise.all([
        supabase.from('plans_master').select('*').eq('is_active', true).order('display_order'),
        supabase.from('plan_features_master').select('*').eq('is_active', true).order('display_order'),
        supabase.from('plan_feature_mapping').select('*'),
      ]);

      setPlans((plansRes.data || []) as unknown as DynamicPlan[]);
      setFeatures((featuresRes.data || []) as unknown as DynamicPlanFeature[]);
      setMappings((mappingsRes.data || []) as unknown as PlanFeatureMapping[]);
    } catch (err) {
      console.error('Error fetching dynamic plans:', err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchPlans();
  }, [fetchPlans]);

  /** Get a plan with all its mapped features */
  const getPlanWithFeatures = useCallback((planKey: string): PlanWithFeatures | null => {
    const plan = plans.find(p => p.plan_key === planKey);
    if (!plan) return null;

    const planMappings = mappings.filter(m => m.plan_id === plan.id);
    const featureIdMap = new Map(features.map(f => [f.id, f]));

    const mappedFeatures = planMappings
      .map(m => {
        const feat = featureIdMap.get(m.feature_id);
        if (!feat) return null;
        return {
          ...feat,
          is_enabled: feat.is_core_feature ? true : m.is_enabled,
          limit_value: m.limit_value,
        };
      })
      .filter(Boolean) as PlanWithFeatures['features'];

    // Add core features that might not have mappings
    features.forEach(f => {
      if (f.is_core_feature && !mappedFeatures.find(mf => mf.id === f.id)) {
        mappedFeatures.push({ ...f, is_enabled: true, limit_value: null });
      }
    });

    // Sort by display_order
    mappedFeatures.sort((a, b) => a.display_order - b.display_order);

    return { ...plan, features: mappedFeatures };
  }, [plans, features, mappings]);

  /** Get all plans with their features */
  const plansWithFeatures = plans.map(p => getPlanWithFeatures(p.plan_key)).filter(Boolean) as PlanWithFeatures[];

  /** Get features grouped by category */
  const featuresByCategory = features.reduce<Record<string, DynamicPlanFeature[]>>((acc, f) => {
    if (!acc[f.category]) acc[f.category] = [];
    acc[f.category].push(f);
    return acc;
  }, {});

  /** Check if a feature is enabled for a given plan */
  const isFeatureInPlan = useCallback((planKey: string, featureKey: string): boolean => {
    const plan = plans.find(p => p.plan_key === planKey);
    if (!plan) return false;

    const feature = features.find(f => f.feature_key === featureKey);
    if (!feature) return false;
    if (feature.is_core_feature) return true;

    const mapping = mappings.find(m => m.plan_id === plan.id && m.feature_id === feature.id);
    return mapping?.is_enabled ?? false;
  }, [plans, features, mappings]);

  /** Get the minimum plan that includes a feature */
  const getMinimumPlanForFeature = useCallback((featureKey: string): DynamicPlan | null => {
    const feature = features.find(f => f.feature_key === featureKey);
    if (!feature) return null;
    if (feature.is_core_feature) return plans[0] || null;

    for (const plan of plans) {
      const mapping = mappings.find(m => m.plan_id === plan.id && m.feature_id === feature.id);
      if (mapping?.is_enabled) return plan;
    }
    return null;
  }, [plans, features, mappings]);

  return {
    plans,
    features,
    mappings,
    plansWithFeatures,
    featuresByCategory,
    getPlanWithFeatures,
    isFeatureInPlan,
    getMinimumPlanForFeature,
    loading,
    refetch: fetchPlans,
  };
};
