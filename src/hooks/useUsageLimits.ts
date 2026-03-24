import { useCallback } from 'react';
import { useTenant } from '@/contexts/TenantContext';
import { useSubscriptionEnforcement } from './useSubscriptionEnforcement';
import { useToast } from './use-toast';

/**
 * Hook that provides limit enforcement for various actions.
 * Blocks actions and shows toast when limits are exceeded.
 */
export const useUsageLimits = () => {
  const { tenant, isLocked, isReadOnly } = useTenant();
  const { checkUsageLimit, checkUserLimit, canWrite, recordUsage } = useSubscriptionEnforcement();
  const { toast } = useToast();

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
      return false;
    }

    return true;
  }, [tenant, isLocked, isReadOnly, canWrite, checkUsageLimit, toast]);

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
