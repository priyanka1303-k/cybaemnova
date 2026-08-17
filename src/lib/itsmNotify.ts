import { supabase } from '@/integrations/supabase/client';

export interface ItsmNotifyPayload {
  event_key: string; // e.g. 'ticket.created', 'ticket.assigned', 'ticket.resolved', 'visit.scheduled'
  ticket_id?: string;
  visit_id?: string;
  actor_user_id?: string;
  extra?: Record<string, any>;
}

/**
 * Fires an ITSM notification event asynchronously.
 * Invokes the `itsm-notify` Edge Function which handles email templates,
 * DB logging, and subscriber delivery server-side using service_role.
 */
export const fireItsmNotify = async (payload: ItsmNotifyPayload): Promise<void> => {
  try {
    // Resolve the actor user ID from the current session if not provided
    let actorId = payload.actor_user_id;
    if (!actorId) {
      const { data: { user } } = await supabase.auth.getUser();
      actorId = user?.id;
    }

    // Pass the current app base URL so the edge function can build working ticket links
    const baseUrl = window.location.origin;

    await supabase.functions.invoke('itsm-notify', {
      body: {
        event_key: payload.event_key,
        ticket_id: payload.ticket_id,
        visit_id: payload.visit_id,
        actor_user_id: actorId,
        extra: {
          ...(payload.extra || {}),
          base_url: baseUrl,
        },
      },
    });
  } catch (err) {
    console.error('[itsm-notify] client dispatch error:', err);
  }
};
