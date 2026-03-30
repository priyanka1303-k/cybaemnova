import { useState, useEffect, useCallback } from 'react';
import { useTenant } from '@/contexts/TenantContext';
import { supabase } from '@/integrations/supabase/client';
import { ADDON_DEFINITIONS, ALL_ADDON_KEYS } from '@/lib/addonDefinitions';
import { usePlanFeatures } from './usePlanFeatures';
import { useFeatureTrials } from './useFeatureTrials';

interface TenantAddon {
  addon_key: string;
  is_enabled: boolean;
  price_per_user: number;
  trial_included: boolean;
}

export const useFeatureAccess = () => {
  const { tenant, isTrial } = useTenant();
  const { hasFeature: planHasFeature, hasModuleAccess: planHasModule } = usePlanFeatures();
  const { hasActiveTrial, hasAddonTrial } = useFeatureTrials();
  const [addons, setAddons] = useState<TenantAddon[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchAddons = useCallback(async () => {
    if (!tenant) {
      setAddons([]);
      setLoading(false);
      return;
    }

    const { data } = await supabase
      .from('tenant_addons')
      .select('addon_key, is_enabled, price_per_user, trial_included')
      .eq('tenant_id', tenant.id);

    setAddons((data as unknown as TenantAddon[]) || []);
    setLoading(false);
  }, [tenant]);

  useEffect(() => {
    fetchAddons();
  }, [fetchAddons]);

  /** Check if a specific addon is active (enabled or trial-included during trial) */
  const hasAddon = useCallback((addonKey: string): boolean => {
    if (!tenant) return false;

    // During active trial, check if addon is trial-included
    if (isTrial) {
      const trialExpiry = tenant.trial_expires_at ? new Date(tenant.trial_expires_at).getTime() : 0;
      const trialActive = trialExpiry > Date.now();
      if (trialActive) {
        const def = ADDON_DEFINITIONS.find(a => a.key === addonKey);
        if (def?.trialIncluded) return true;
      }
    }

    // DB-driven: check if addon is explicitly enabled for this tenant
    const addon = addons.find(a => a.addon_key === addonKey);
    if (addon?.is_enabled) return true;

    // Check if there's an active feature trial for this addon
    if (hasAddonTrial(addonKey)) return true;

    return false;
  }, [tenant, isTrial, addons, hasAddonTrial]);

  /** Check if a module key is accessible - DB-driven first, then addon fallback */
  const hasModuleAccess = useCallback((moduleKey: string): boolean => {
    if (!tenant) return false;

    // Core modules are always accessible
    const coreModules = [
      'dashboard', 'leads', 'deals', 'delivery', 'clients',
      'calling_tracker', 'tasks', 'settings', 'targets',
      'quotations', 'board_dashboard',
    ];
    if (coreModules.includes(moduleKey)) return true;

    // Check DB-driven plan features first
    if (planHasModule(moduleKey)) return true;

    // Fallback to addon-based check
    for (const def of ADDON_DEFINITIONS) {
      if (def.moduleKeys.includes(moduleKey) && hasAddon(def.key)) {
        return true;
      }
    }

    return false;
  }, [tenant, hasAddon, planHasModule]);

  /** Get all enabled addon keys */
  const enabledAddonKeys = addons
    .filter(a => a.is_enabled)
    .map(a => a.addon_key);

  /** Toggle an addon (owner only) */
  const toggleAddon = useCallback(async (addonKey: string, enable: boolean) => {
    if (!tenant) return;

    const def = ADDON_DEFINITIONS.find(a => a.key === addonKey);
    if (!def) return;

    const existing = addons.find(a => a.addon_key === addonKey);

    if (existing) {
      await supabase
        .from('tenant_addons')
        .update({
          is_enabled: enable,
          enabled_at: enable ? new Date().toISOString() : null,
          disabled_at: enable ? null : new Date().toISOString(),
        })
        .eq('tenant_id', tenant.id)
        .eq('addon_key', addonKey);
    } else {
      await supabase
        .from('tenant_addons')
        .insert({
          tenant_id: tenant.id,
          addon_key: addonKey,
          is_enabled: enable,
          price_per_user: def.pricePerUser,
          trial_included: def.trialIncluded,
          enabled_at: enable ? new Date().toISOString() : null,
        });
    }

    await fetchAddons();
  }, [tenant, addons, fetchAddons]);

  return {
    hasAddon,
    hasModuleAccess,
    enabledAddonKeys,
    addons,
    toggleAddon,
    loading,
    refetch: fetchAddons,
  };
};
