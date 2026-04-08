import { useEffect, useRef } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/hooks/use-toast';
import { useQueryClient } from '@tanstack/react-query';

/**
 * Listens for new HOT prospects via Supabase Realtime and triggers in-app notifications.
 * Also creates a notification record in the notifications table.
 */
export const useHotProspectNotifications = () => {
  const { user } = useAuth();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const channelRef = useRef<ReturnType<typeof supabase.channel> | null>(null);

  useEffect(() => {
    if (!user) return;

    const channel = supabase
      .channel('hot-prospect-alerts')
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'ai_prospects',
          filter: 'intent_level=eq.hot',
        },
        async (payload) => {
          const prospect = payload.new as any;
          const companyName = prospect.company_name || 'Unknown Company';

          // Show in-app toast
          toast({
            title: '🔥 New HOT Prospect Detected!',
            description: `${companyName} — Score: ${prospect.lead_score || 0}. Immediate outreach recommended.`,
            duration: 8000,
          });

          // Create notification record
          try {
            await supabase.from('notifications').insert({
              user_id: user.id,
              title: `🔥 HOT Prospect: ${companyName}`,
              message: `New high-intent prospect detected with score ${prospect.lead_score || 0}. ${prospect.ai_summary || 'Immediate action recommended.'}`,
              type: 'prospect_alert',
              link: '/prospects',
              is_read: false,
            } as any);
            queryClient.invalidateQueries({ queryKey: ['notifications'] });
          } catch (e) {
            console.error('Failed to create notification:', e);
          }
        }
      )
      .subscribe();

    channelRef.current = channel;

    return () => {
      if (channelRef.current) {
        supabase.removeChannel(channelRef.current);
      }
    };
  }, [user?.id, toast, queryClient]);
};
