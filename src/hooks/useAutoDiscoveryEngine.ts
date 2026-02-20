import { useEffect, useRef, useState, useCallback } from 'react';
import { supabase } from '@/integrations/supabase/client';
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

  // Core AI-powered discovery execution
  const runDiscovery = useCallback(async () => {
    const currentConfig = getDiscoveryConfig();
    if (!currentConfig.enabled) return;

    const remaining = currentConfig.dailyCap - currentConfig.totalDiscoveredToday;
    if (remaining <= 0) {
      console.log('[AutoDiscovery] Daily cap reached');
      return;
    }

    // Fetch auth user and tenant
    const { data: authData } = await supabase.auth.getUser();
    if (!authData.user) {
      console.log('[AutoDiscovery] Not authenticated');
      return;
    }

    const { data: profile } = await supabase
      .from('profiles')
      .select('tenant_id')
      .eq('id', authData.user.id)
      .single();

    if (!profile?.tenant_id) {
      console.log('[AutoDiscovery] Tenant not found');
      return;
    }

    setIsRunning(true);
    const updatedConfig = { ...currentConfig, status: 'running' as const, lastError: null };
    saveDiscoveryConfig(updatedConfig);
    setConfig(updatedConfig);

    try {
      const count = Math.min(remaining, Math.floor(Math.random() * 6) + 5); // 5-10 per run

      // Call AI discovery edge function
      const { data, error } = await supabase.functions.invoke('ai-prospect-discovery', {
        body: {
          targetIndustry: currentConfig.criteria?.targetIndustry,
          targetCountry: currentConfig.criteria?.targetCountry,
          targetCity: currentConfig.criteria?.targetCity,
          employeeRange: currentConfig.criteria?.employeeRange,
          signalTypes: currentConfig.criteria?.signalTypes,
          count,
          tenantId: profile.tenant_id,
          userId: authData.user.id,
        },
      });

      if (error) throw new Error(error.message);
      if (!data?.success) throw new Error(data?.error || 'Discovery failed');

      const aiProspects: DiscoveredProspect[] = data.prospects;
      const { added, duplicates } = appendProspects(aiProspects);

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
          title: '🔍 AI Discovery Complete',
          description: `Found ${added} new prospect${added > 1 ? 's' : ''} with intent signals${duplicates > 0 ? `, ${duplicates} duplicates skipped` : ''}`,
        });
      }

      refreshState();
    } catch (error) {
      const errMsg = error instanceof Error ? error.message : 'Unknown error';
      
      // Handle rate limit / credit errors with user-friendly toasts
      if (errMsg.includes('Rate limit') || errMsg.includes('429')) {
        toast({ title: '⏱ Rate Limited', description: 'AI discovery rate limited. Will retry next scheduled run.', variant: 'destructive' });
      } else if (errMsg.includes('credits') || errMsg.includes('402')) {
        toast({ title: '💳 Credits Exhausted', description: 'AI credits used up. Add credits to continue discovery.', variant: 'destructive' });
      }

      const failConfig: DiscoveryConfig = {
        ...getDiscoveryConfig(),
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
    if (intervalRef.current) clearInterval(intervalRef.current);
    const currentConfig = getDiscoveryConfig();
    if (!currentConfig.enabled) return;

    const intervalMs = currentConfig.frequencyHours * 60 * 60 * 1000;
    intervalRef.current = setInterval(() => {
      runDiscovery();
    }, intervalMs);
  }, [runDiscovery]);

  // Initialize: check if overdue, then schedule
  useEffect(() => {
    const currentConfig = getDiscoveryConfig();
    if (currentConfig.enabled && !hasRunInitial.current) {
      hasRunInitial.current = true;
      const lastRun = currentConfig.lastRunAt ? new Date(currentConfig.lastRunAt).getTime() : 0;
      const elapsed = Date.now() - lastRun;
      const interval = currentConfig.frequencyHours * 60 * 60 * 1000;

      if (elapsed >= interval || !currentConfig.lastRunAt) {
        setTimeout(() => runDiscovery(), 2000);
      }
    }

    startScheduler();

    return () => {
      if (intervalRef.current) clearInterval(intervalRef.current);
    };
  }, [runDiscovery, startScheduler]);

  // Admin controls
  const updateConfig = useCallback((updates: Partial<DiscoveryConfig>) => {
    const current = getDiscoveryConfig();
    const updated = { ...current, ...updates };
    saveDiscoveryConfig(updated);
    setConfig(updated);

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
