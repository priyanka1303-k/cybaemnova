import { supabase } from '@/integrations/supabase/client';

/**
 * Fire ITSM event notification (email + in-app) via the central dispatcher.
 * Fire-and-forget — failures are logged but never block the UI.
 */
export type ItsmEventKey =
  | 'ticket.created' | 'ticket.assigned' | 'ticket.accepted'
  | 'ticket.status_changed' | 'ticket.client_response' | 'ticket.engineer_update'
  | 'ticket.resolved' | 'ticket.closed' | 'ticket.reopened' | 'ticket.escalated'
  | 'visit.scheduled' | 'visit.checked_in' | 'visit.checked_out'
  | 'sla.warning_24h' | 'sla.warning_12h' | 'sla.warning_4h' | 'sla.warning_1h' | 'sla.breached'
  | 'approval.requested';

export const fireItsmNotify = (payload: {
  event_key: ItsmEventKey;
  ticket_id?: string;
  visit_id?: string;
  actor_user_id?: string;
  extra?: Record<string, string>;
}) => {
  supabase.functions.invoke('itsm-notify', { body: payload }).catch((err) => {
    console.error('[itsm-notify] failed:', err);
  });
};
