import { useEffect, useRef, useState, useCallback } from 'react';
import {
  getDiscoveryConfig,
  saveDiscoveryConfig,
  appendProspects,
  addDiscoveryLog,
  getDiscoveredProspects,
  getDiscoveryLogs,
  type DiscoveryConfig,
  type DiscoveredProspect,
  type DiscoveryLog,
} from '@/lib/discoveryStorage';
import { generateProspects } from '@/lib/prospectGenerator';
import { useToast } from '@/hooks/use-toast';

export const useAutoDiscoveryEngine = () => {
  const { toast } = useToast();
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const hasRunInitial = useRef(false);
  const [config, setConfig] = useState<DiscoveryConfig>(getDiscoveryConfig);
  const [prospects, setProspects] = useState<DiscoveredProspect[]>(getDiscoveredProspects);
  const [logs, setLogs] = useState<DiscoveryLog[]>(getDiscoveryLogs);
  const [isRunning, setIsRunning] = useState(false);

  const refreshState = useCallback(() => {
    setConfig(getDiscoveryConfig());
    setProspects(getDiscoveredProspects());
    setLogs(getDiscoveryLogs());
  }, []);

  // Core discovery execution
  const runDiscovery = useCallback(async () => {
    const currentConfig = getDiscoveryConfig();
    if (!currentConfig.enabled) return;

    const remaining = currentConfig.dailyCap - currentConfig.totalDiscoveredToday;
    if (remaining <= 0) {
      console.log('[AutoDiscovery] Daily cap reached');
      return;
    }

    setIsRunning(true);
    const updatedConfig = { ...currentConfig, status: 'running' as const, lastError: null };
    saveDiscoveryConfig(updatedConfig);
    setConfig(updatedConfig);

    try {
      const count = Math.min(remaining, Math.floor(Math.random() * 8) + 3); // 3-10 prospects per run
      const newProspects = generateProspects(count);
      const { added, duplicates } = appendProspects(newProspects);

      const now = new Date();
      const nextRun = new Date(now.getTime() + currentConfig.frequencyHours * 60 * 60 * 1000);

      const finalConfig: DiscoveryConfig = {
        ...currentConfig,
        status: 'idle',
        lastRunAt: now.toISOString(),
        nextRunAt: nextRun.toISOString(),
        totalDiscoveredToday: currentConfig.totalDiscoveredToday + added,
        lastError: null,
      };
      saveDiscoveryConfig(finalConfig);

      const log: DiscoveryLog = {
        timestamp: now.toISOString(),
        prospectsFound: added,
        duplicatesSkipped: duplicates,
        errors: [],
        status: 'success',
      };
      addDiscoveryLog(log);

      if (added > 0) {
        toast({
          title: '🔍 Auto Discovery Complete',
          description: `Found ${added} new prospect${added > 1 ? 's' : ''}${duplicates > 0 ? `, ${duplicates} duplicates skipped` : ''}`,
        });
      }

      refreshState();
    } catch (error) {
      const errMsg = error instanceof Error ? error.message : 'Unknown error';
      const failConfig: DiscoveryConfig = {
        ...currentConfig,
        status: 'error',
        lastError: errMsg,
      };
      saveDiscoveryConfig(failConfig);

      addDiscoveryLog({
        timestamp: new Date().toISOString(),
        prospectsFound: 0,
        duplicatesSkipped: 0,
        errors: [errMsg],
        status: 'error',
      });

      refreshState();
    } finally {
      setIsRunning(false);
    }
  }, [toast, refreshState]);

  // Scheduler
  const startScheduler = useCallback(() => {
    if (intervalRef.current) {
      clearInterval(intervalRef.current);
    }

    const currentConfig = getDiscoveryConfig();
    if (!currentConfig.enabled) return;

    const intervalMs = currentConfig.frequencyHours * 60 * 60 * 1000;
    intervalRef.current = setInterval(() => {
      runDiscovery();
    }, intervalMs);
  }, [runDiscovery]);

  // Initialize: run immediately on mount, then schedule
  useEffect(() => {
    const currentConfig = getDiscoveryConfig();
    if (currentConfig.enabled && !hasRunInitial.current) {
      hasRunInitial.current = true;
      // Check if enough time has passed since last run
      const lastRun = currentConfig.lastRunAt ? new Date(currentConfig.lastRunAt).getTime() : 0;
      const elapsed = Date.now() - lastRun;
      const interval = currentConfig.frequencyHours * 60 * 60 * 1000;

      if (elapsed >= interval || !currentConfig.lastRunAt) {
        // Run immediately
        setTimeout(() => runDiscovery(), 2000); // Small delay for UI to settle
      }
    }

    startScheduler();

    return () => {
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
      }
    };
  }, [runDiscovery, startScheduler]);

  // Admin controls
  const updateConfig = useCallback((updates: Partial<DiscoveryConfig>) => {
    const current = getDiscoveryConfig();
    const updated = { ...current, ...updates };
    saveDiscoveryConfig(updated);
    setConfig(updated);

    // Restart scheduler if frequency or enabled changed
    if ('frequencyHours' in updates || 'enabled' in updates) {
      if (intervalRef.current) clearInterval(intervalRef.current);
      if (updated.enabled) {
        const intervalMs = updated.frequencyHours * 60 * 60 * 1000;
        intervalRef.current = setInterval(() => runDiscovery(), intervalMs);
      }
    }
  }, [runDiscovery]);

  const forceRun = useCallback(() => {
    runDiscovery();
  }, [runDiscovery]);

  const toggleEnabled = useCallback((enabled: boolean) => {
    updateConfig({ enabled, status: enabled ? 'idle' : 'paused' });
    if (!enabled && intervalRef.current) {
      clearInterval(intervalRef.current);
      intervalRef.current = null;
    }
  }, [updateConfig]);

  return {
    config,
    prospects,
    logs,
    isRunning,
    updateConfig,
    forceRun,
    toggleEnabled,
    refreshState,
  };
};
