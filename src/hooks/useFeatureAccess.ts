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

interface AddonMasterDef {
  addon_key: string;
  addon_name: string;
  module_keys: string[];
  sidebar_groups: string[];
  trial_included: boolean;
  price_per_user: number;
  is_active: boolean;
}

export const useFeatureAccess = () => {
  const { tenant, isTrial } = useTenant();
  const { hasFeature: planHasFeature, hasModuleAccess: planHasModule } = usePlanFeatures();
  const { hasActiveTrial, hasAddonTrial } = useFeatureTrials();
  const [addons, setAddons] = useState<TenantAddon[]>([]);
  const [addonMaster, setAddonMaster] = useState<AddonMasterDef[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchAddons = useCallback(async () => {
    if (!tenant) {
      setAddons([]);
      setAddonMaster([]);
      setLoading(false);
      return;
    }

    const [tenantRes, masterRes] = await Promise.all([
      supabase
        .from('tenant_addons')
        .select('addon_key, is_enabled, price_per_user, trial_included')
        .eq('tenant_id', tenant.id),
      supabase
        .from('addons_master')
        .select('addon_key, addon_name, module_keys, sidebar_groups, trial_included, price_per_user, is_active')
        .eq('is_active', true),
    ]);

    setAddons((tenantRes.data as unknown as TenantAddon[]) || []);
    setAddonMaster((masterRes.data as unknown as AddonMasterDef[]) || []);
    setLoading(false);
  }, [tenant]);

  useEffect(() => {
    fetchAddons();
  }, [fetchAddons]);

  /** Get addon definition - prefer DB master, fallback to hardcoded */
  const getAddonDef = useCallback((addonKey: string) => {
    const dbDef = addonMaster.find(a => a.addon_key === addonKey);
    if (dbDef) return { key: dbDef.addon_key, moduleKeys: dbDef.module_keys, trialIncluded: dbDef.trial_included, pricePerUser: dbDef.price_per_user };
    const hardcoded = ADDON_DEFINITIONS.find(a => a.key === addonKey);
    if (hardcoded) return { key: hardcoded.key, moduleKeys: hardcoded.moduleKeys, trialIncluded: hardcoded.trialIncluded, pricePerUser: hardcoded.pricePerUser };
    return null;
  }, [addonMaster]);

  /** Check if a specific addon is active (enabled or trial-included during trial) */
  const hasAddon = useCallback((addonKey: string): boolean => {
    if (!tenant) return false;

    // During active trial, check if addon is trial-included
    if (isTrial) {
      const trialExpiry = tenant.trial_expires_at ? new Date(tenant.trial_expires_at).getTime() : 0;
      const trialActive = trialExpiry > Date.now();
      if (trialActive) {
        const def = getAddonDef(addonKey);
        if (def?.trialIncluded) return true;
      }
    }

    // DB-driven: check if addon is explicitly enabled for this tenant
    const addon = addons.find(a => a.addon_key === addonKey);
    if (addon?.is_enabled) return true;

    // Check if there's an active feature trial for this addon
    if (hasAddonTrial(addonKey)) return true;

    return false;
  }, [tenant, isTrial, addons, hasAddonTrial, getAddonDef]);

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

    // Check DB-driven addon master definitions
    for (const def of addonMaster) {
      if (def.module_keys.includes(moduleKey) && hasAddon(def.addon_key)) {
        return true;
      }
    }

    // Fallback to hardcoded addon definitions
    for (const def of ADDON_DEFINITIONS) {
      if (def.moduleKeys.includes(moduleKey) && hasAddon(def.key)) {
        return true;
      }
    }

    return false;
  }, [tenant, hasAddon, planHasModule, addonMaster]);

  /** Get all enabled addon keys */
  const enabledAddonKeys = addons
    .filter(a => a.is_enabled)
    .map(a => a.addon_key);

  /** Toggle an addon (owner only) */
  const toggleAddon = useCallback(async (addonKey: string, enable: boolean) => {
    if (!tenant) return;

    const def = getAddonDef(addonKey);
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
  }, [tenant, addons, fetchAddons, getAddonDef]);

  return {
    hasAddon,
    hasModuleAccess,
    enabledAddonKeys,
    addons,
    addonMaster,
    toggleAddon,
    loading,
    refetch: fetchAddons,
  };
};
