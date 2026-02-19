import React, { useState, useCallback } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/hooks/use-toast';
import { useQueryClient } from '@tanstack/react-query';
import {
  getDiscoveryConfig,
  saveDiscoveryConfig,
  type DiscoveryConfig,
} from '@/lib/discoveryStorage';

export const useIntelligenceDiscoveryEngine = () => {
  const { user } = useAuth();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [isRunning, setIsRunning] = useState(false);
  const [config, setConfig] = useState<DiscoveryConfig>(getDiscoveryConfig);

  const updateConfig = useCallback((updates: Partial<DiscoveryConfig>) => {
    const current = getDiscoveryConfig();
    const updated = { ...current, ...updates };
    saveDiscoveryConfig(updated);
    setConfig(updated);
  }, []);

  const runDiscovery = useCallback(async (criteria?: {
    targetIndustry?: string;
    targetCountry?: string;
    targetCity?: string;
    employeeRange?: string;
    signalTypes?: string[];
    count?: number;
  }) => {
    if (isRunning) return;

    const { data: authData } = await supabase.auth.getUser();
    if (!authData.user) {
      toast({ title: 'Not authenticated', variant: 'destructive' });
      return;
    }

    // Get tenant_id from profile
    const { data: profile } = await supabase
      .from('profiles')
      .select('tenant_id')
      .eq('id', authData.user.id)
      .single();

    if (!profile?.tenant_id) {
      toast({ title: 'Tenant not found', variant: 'destructive' });
      return;
    }

    setIsRunning(true);
    const currentConfig = getDiscoveryConfig();
    const runCriteria = criteria || currentConfig.criteria;

    try {
      const { data, error } = await supabase.functions.invoke('ai-prospect-discovery', {
        body: {
          targetIndustry: runCriteria.targetIndustry,
          targetCountry: runCriteria.targetCountry,
          targetCity: runCriteria.targetCity,
          employeeRange: runCriteria.employeeRange,
          signalTypes: runCriteria.signalTypes,
          count: Math.min(criteria?.count || 5, 5),
          tenantId: profile.tenant_id,
          userId: authData.user.id,
        },
      });

      if (error) throw new Error(error.message);
      if (!data?.success) throw new Error(data?.error || 'Discovery failed');

      const now = new Date();
      updateConfig({
        status: 'idle',
        lastRunAt: now.toISOString(),
        nextRunAt: new Date(now.getTime() + currentConfig.frequencyHours * 3600000).toISOString(),
        totalDiscoveredToday: currentConfig.totalDiscoveredToday + (data.added || 0),
        lastError: null,
      });

      queryClient.invalidateQueries({ queryKey: ['intelligence_prospects'] });
      queryClient.invalidateQueries({ queryKey: ['prospect_intelligence_logs'] });

      toast({
        title: '🔍 Discovery Complete',
        description: `${data.added} new prospects found${data.updated ? `, ${data.updated} updated` : ''}${data.duplicates ? `, ${data.duplicates} duplicates skipped` : ''}`,
      });

      return data;
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unknown error';
      updateConfig({ status: 'error', lastError: msg });
      toast({ title: '❌ Discovery Failed', description: msg, variant: 'destructive' });
    } finally {
      setIsRunning(false);
    }
  }, [isRunning, toast, updateConfig, queryClient]);

  return { isRunning, config, updateConfig, runDiscovery };
};
