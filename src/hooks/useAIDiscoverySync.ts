import { useCallback, useEffect, useRef } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { getDiscoveredProspects, type DiscoveredProspect } from '@/lib/discoveryStorage';
import { useAuth } from '@/contexts/AuthContext';

/**
 * Syncs localStorage AI-discovered prospects into the Supabase `prospects` table.
 * Runs on mount, on page focus, and whenever the discovery engine writes new data.
 */
export const useAIDiscoverySync = () => {
  const queryClient = useQueryClient();
  const { user } = useAuth();
  const isSyncing = useRef(false);

  const syncProspects = useCallback(async () => {
    if (isSyncing.current || !user?.id) return;
    isSyncing.current = true;

    try {
      const localProspects = getDiscoveredProspects();
      if (localProspects.length === 0) return;

      // Get existing AI prospects from DB to avoid duplicates (check by name+city OR email)
      const { data: existing } = await supabase
        .from('prospects')
        .select('business_name, city, email')
        .eq('source', 'ai_auto_discovery');

      const existingNameCityKeys = new Set(
        (existing || []).map(p => `${p.business_name?.toLowerCase()}|${(p.city || '').toLowerCase()}`)
      );
      const existingEmails = new Set(
        (existing || []).map(p => p.email?.toLowerCase()).filter(Boolean)
      );

      // Filter to only new prospects
      const newProspects = localProspects.filter(p => {
        const nameKey = `${p.company_name.toLowerCase()}|${(p.city || '').toLowerCase()}`;
        const emailKey = p.primary_contact_email?.toLowerCase();
        return !existingNameCityKeys.has(nameKey) && !(emailKey && existingEmails.has(emailKey));
      });

      if (newProspects.length === 0) return;

      // Insert in batches of 50
      const batchSize = 50;
      let totalInserted = 0;

      for (let i = 0; i < newProspects.length; i += batchSize) {
        const batch = newProspects.slice(i, i + batchSize);
        const rows = batch.map((p: DiscoveredProspect) => ({
          business_name: p.company_name,
          contact_person: p.primary_contact_name,
          mobile: p.primary_contact_phone || 'N/A',
          email: p.primary_contact_email,
          city: p.city,
          source: 'ai_auto_discovery' as const,
          source_detail: `Score: ${p.lead_score} | ${p.lead_classification} | Signals: ${p.discovery_signals?.join(', ') || 'none'}`,
          notes: p.ai_research_summary,
          status: 'not_called' as const,
          call_list_id: null,
          ai_score: p.lead_score,
          intent_signal: p.intent_level,
          created_by_user_id: user.id,
        }));

        const { data, error } = await supabase
          .from('prospects')
          .insert(rows as any)
          .select('id');

        if (error) {
          console.error('[AIDiscoverySync] Batch insert error:', error);
        } else {
          totalInserted += (data?.length || 0);
        }
      }

      if (totalInserted > 0) {
        console.log(`[AIDiscoverySync] Synced ${totalInserted} AI prospects to DB`);
        queryClient.invalidateQueries({ queryKey: ['prospects'] });
        queryClient.invalidateQueries({ queryKey: ['call_lists'] });
      }
    } catch (err) {
      console.error('[AIDiscoverySync] Sync failed:', err);
    } finally {
      isSyncing.current = false;
    }
  }, [user?.id, queryClient]);

  // Sync on mount
  useEffect(() => {
    const timer = setTimeout(syncProspects, 3000);
    return () => clearTimeout(timer);
  }, [syncProspects]);

  // Sync on page focus
  useEffect(() => {
    const handleFocus = () => syncProspects();
    window.addEventListener('focus', handleFocus);
    return () => window.removeEventListener('focus', handleFocus);
  }, [syncProspects]);

  // Listen for localStorage changes (from discovery engine)
  useEffect(() => {
    const handleStorage = (e: StorageEvent) => {
      if (e.key === 'cybaem_discovered_prospects') {
        syncProspects();
      }
    };
    window.addEventListener('storage', handleStorage);
    return () => window.removeEventListener('storage', handleStorage);
  }, [syncProspects]);

  return { syncNow: syncProspects };
};
