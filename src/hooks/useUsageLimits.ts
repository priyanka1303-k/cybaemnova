import { useCallback } from 'react';
import { useTenant } from '@/contexts/TenantContext';
import { useSubscriptionEnforcement } from './useSubscriptionEnforcement';
import { useToast } from './use-toast';
import { supabase } from '@/integrations/supabase/client';

/**
 * Hook that provides limit enforcement for various actions.
 * Blocks actions and shows toast when limits are exceeded.
 * Auto-logs usage alerts at 75% and 90% thresholds.
 */
export const useUsageLimits = () => {
  const { tenant, isLocked, isReadOnly } = useTenant();
  const { checkUsageLimit, checkUserLimit, canWrite, recordUsage } = useSubscriptionEnforcement();
  const { toast } = useToast();

  /** Log a usage alert when threshold is crossed */
  const logUsageAlert = useCallback(async (featureKey: string, current: number, limit: number, percent: number) => {
    if (!tenant) return;
    const alertType = percent >= 90 ? 'critical' : 'warning';
    const thresholdPercent = percent >= 90 ? 90 : 75;

    // Only log if we haven't already logged this threshold level
    const { data: existing } = await supabase
      .from('usage_limit_alerts')
      .select('id')
      .eq('tenant_id', tenant.id)
      .eq('feature_key', featureKey)
      .eq('threshold_percent', thresholdPercent)
      .eq('acknowledged', false)
      .maybeSingle();

    if (!existing) {
      await supabase.from('usage_limit_alerts').insert({
        tenant_id: tenant.id,
        feature_key: featureKey,
        alert_type: alertType,
        threshold_percent: thresholdPercent,
        current_usage: current,
        limit_value: limit,
      } as any);
    }
  }, [tenant]);

  /** Check if an action is allowed. Returns true if allowed, false + shows toast if blocked. */
  const enforceLimit = useCallback(async (featureKey: string, actionLabel?: string): Promise<boolean> => {
    if (!tenant) {
      toast({ title: 'Access Denied', description: 'No active subscription found.', variant: 'destructive' });
      return false;
    }

    if (isLocked || isReadOnly) {
      toast({
        title: 'Account Restricted',
        description: 'Your account is currently restricted. Please contact your administrator or upgrade your plan.',
        variant: 'destructive',
      });
      return false;
    }

    if (!canWrite()) {
      toast({
        title: 'Subscription Required',
        description: 'Your subscription is not active. Please upgrade to continue.',
        variant: 'destructive',
      });
      return false;
    }

    const result = await checkUsageLimit(featureKey);
    if (!result.allowed) {
      toast({
        title: 'Limit Reached',
        description: `You've reached the ${actionLabel || featureKey} limit (${result.current}/${result.limit}). Please upgrade your plan.`,
        variant: 'destructive',
      });
      // Log critical alert
      if (result.limit) {
        await logUsageAlert(featureKey, result.current, result.limit, 100);
      }
      return false;
    }

    // Log warning alerts at thresholds
    if (result.limit) {
      const percent = Math.round((result.current / result.limit) * 100);
      if (percent >= 75) {
        await logUsageAlert(featureKey, result.current, result.limit, percent);
      }
    }

    return true;
  }, [tenant, isLocked, isReadOnly, canWrite, checkUsageLimit, toast, logUsageAlert]);

  /** Check user creation limit */
  const enforceUserLimit = useCallback(async (): Promise<boolean> => {
    const result = await checkUserLimit();
    if (!result.allowed) {
      toast({
        title: 'User Limit Reached',
        description: `Maximum ${result.max_users} users allowed on your plan. Current: ${result.current_users}.`,
        variant: 'destructive',
      });
      return false;
    }
    return true;
  }, [checkUserLimit, toast]);

  /** Record usage after a successful action */
  const trackUsage = useCallback(async (featureKey: string, value: number = 1) => {
    await recordUsage(featureKey, value);
  }, [recordUsage]);

  return { enforceLimit, enforceUserLimit, trackUsage };
};
