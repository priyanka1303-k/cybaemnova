import { useEffect } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';

interface RealtimeSyncOptions {
  /** Supabase table name */
  table: string;
  /** Query keys to invalidate when changes happen */
  queryKeys: string[][];
  /** Events to listen for (default: all) */
  events?: ('INSERT' | 'UPDATE' | 'DELETE')[];
  /** Filter string e.g. "tenant_id=eq.abc" */
  filter?: string;
  /** Whether to enable the subscription (default: true) */
  enabled?: boolean;
}

/**
 * Reusable hook for Supabase Realtime subscriptions.
 * Automatically invalidates query cache when table changes are detected.
 */
export const useRealtimeSync = (options: RealtimeSyncOptions | RealtimeSyncOptions[]) => {
  const queryClient = useQueryClient();
  const configs = Array.isArray(options) ? options : [options];

  useEffect(() => {
    const activeConfigs = configs.filter(c => c.enabled !== false);
    if (activeConfigs.length === 0) return;

    const channelName = `realtime-${activeConfigs.map(c => c.table).join('-')}-${Date.now()}`;
    let channel = supabase.channel(channelName);

    activeConfigs.forEach(config => {
      const events = config.events || ['INSERT', 'UPDATE', 'DELETE'];
      events.forEach(event => {
        const channelConfig: Record<string, string> = {
          event,
          schema: 'public',
          table: config.table,
        };
        if (config.filter) channelConfig.filter = config.filter;
        
        channel = channel.on(
          'postgres_changes' as any,
          channelConfig as any,
          () => {
            config.queryKeys.forEach(key => {
              queryClient.invalidateQueries({ queryKey: key });
            });
          }
        );
      });
    });

    channel.subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [
    queryClient,
    // Stable dependency using serialized config
    configs.map(c => `${c.table}:${c.enabled}:${c.filter}`).join('|'),
  ]);
};
