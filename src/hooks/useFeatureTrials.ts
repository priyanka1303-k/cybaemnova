import { useState, useEffect, useCallback } from 'react';
import { useTenant } from '@/contexts/TenantContext';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';

interface FeatureTrial {
  id: string;
  feature_key: string;
  addon_key: string | null;
  started_at: string;
  expires_at: string;
  is_active: boolean;
  trial_duration_days: number;
  converted_to_paid: boolean;
}

export const useFeatureTrials = () => {
  const { tenant } = useTenant();
  const { user } = useAuth();
  const [trials, setTrials] = useState<FeatureTrial[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchTrials = useCallback(async () => {
    if (!tenant) {
      setTrials([]);
      setLoading(false);
      return;
    }

    const { data } = await supabase
      .from('feature_trials')
      .select('*')
      .eq('tenant_id', tenant.id)
      .eq('is_active', true);

    setTrials((data as unknown as FeatureTrial[]) || []);
    setLoading(false);
  }, [tenant]);

  useEffect(() => {
    fetchTrials();
  }, [fetchTrials]);

  /** Check if a feature has an active trial */
  const hasActiveTrial = useCallback((featureKey: string): boolean => {
    const trial = trials.find(t => t.feature_key === featureKey);
    if (!trial) return false;
    return new Date(trial.expires_at).getTime() > Date.now();
  }, [trials]);

  /** Check if an addon has an active trial */
  const hasAddonTrial = useCallback((addonKey: string): boolean => {
    const trial = trials.find(t => t.addon_key === addonKey);
    if (!trial) return false;
    return new Date(trial.expires_at).getTime() > Date.now();
  }, [trials]);

  /** Get days remaining on a trial */
  const getTrialDaysLeft = useCallback((featureKey: string): number => {
    const trial = trials.find(t => t.feature_key === featureKey);
    if (!trial) return 0;
    const remaining = new Date(trial.expires_at).getTime() - Date.now();
    return Math.max(0, Math.ceil(remaining / (1000 * 60 * 60 * 24)));
  }, [trials]);

  /** Start a feature trial */
  const startTrial = useCallback(async (featureKey: string, addonKey?: string, durationDays: number = 7) => {
    if (!tenant || !user) return { success: false, error: 'No tenant or user' };

    const expiresAt = new Date();
    expiresAt.setDate(expiresAt.getDate() + durationDays);

    const { error } = await supabase
      .from('feature_trials')
      .upsert({
        tenant_id: tenant.id,
        feature_key: featureKey,
        addon_key: addonKey || null,
        expires_at: expiresAt.toISOString(),
        is_active: true,
        started_by: user.id,
        trial_duration_days: durationDays,
      } as any, { onConflict: 'tenant_id,feature_key' });

    if (error) return { success: false, error: error.message };
    
    await fetchTrials();
    return { success: true };
  }, [tenant, user, fetchTrials]);

  /** Mark trial as converted */
  const convertTrial = useCallback(async (featureKey: string) => {
    if (!tenant) return;

    await supabase
      .from('feature_trials')
      .update({
        converted_to_paid: true,
        converted_at: new Date().toISOString(),
        is_active: false,
      } as any)
      .eq('tenant_id', tenant.id)
      .eq('feature_key', featureKey);

    await fetchTrials();
  }, [tenant, fetchTrials]);

  return {
    trials,
    loading,
    hasActiveTrial,
    hasAddonTrial,
    getTrialDaysLeft,
    startTrial,
    convertTrial,
    refetch: fetchTrials,
  };
};
