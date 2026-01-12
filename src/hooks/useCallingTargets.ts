import { useMemo } from 'react';
import { useOrganizationSettings } from './useOrganizationSettings';
import { useDailyCallLogs } from './useDailyCallLogs';

export interface CallingTargets {
  dailyTarget: number;
  interestedTarget: number;
  currentCalls: number;
  currentInterested: number;
  callsProgress: number;
  interestedProgress: number;
  isTargetMet: boolean;
  isInterestedTargetMet: boolean;
}

export const useCallingTargets = (salesExecId?: string) => {
  const { callingConfig } = useOrganizationSettings();
  const today = new Date().toISOString().split('T')[0];
  const { callLogs, isLoading } = useDailyCallLogs(today, salesExecId);

  const targets = useMemo((): CallingTargets => {
    const dailyTarget = callingConfig.daily_target || 50;
    // Interested target is typically 10% of daily target
    const interestedTarget = Math.max(1, Math.round(dailyTarget * 0.1));

    const todaysCalls = callLogs?.filter(c => c.call_date === today) || [];
    const currentCalls = todaysCalls.length;
    const currentInterested = todaysCalls.filter(c => c.call_outcome === 'interested').length;

    const callsProgress = Math.min(100, (currentCalls / dailyTarget) * 100);
    const interestedProgress = Math.min(100, (currentInterested / interestedTarget) * 100);

    return {
      dailyTarget,
      interestedTarget,
      currentCalls,
      currentInterested,
      callsProgress,
      interestedProgress,
      isTargetMet: currentCalls >= dailyTarget,
      isInterestedTargetMet: currentInterested >= interestedTarget,
    };
  }, [callLogs, callingConfig, today]);

  return {
    targets,
    isLoading,
  };
};