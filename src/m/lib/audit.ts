import { supabase } from '@/integrations/supabase/client';

export interface AuditEvent {
  action: string;                 // e.g. 'ticket.update', 'visit.checkin', 'auth.idle_lock'
  entityType?: string;
  entityId?: string;
  metadata?: Record<string, any>;
}

export async function logMobileAudit(e: AuditEvent) {
  try {
    const { data: u } = await supabase.auth.getUser();
    if (!u.user) return;
    // Resolve tenant via profile
    const { data: prof } = await supabase.from('profiles').select('tenant_id').eq('id', u.user.id).maybeSingle();
    if (!prof?.tenant_id) return;
    await supabase.from('mobile_audit_log').insert({
      user_id: u.user.id,
      tenant_id: prof.tenant_id,
      action: e.action,
      entity_type: e.entityType ?? null,
      entity_id: e.entityId ?? null,
      metadata: e.metadata ?? null,
      user_agent: navigator.userAgent.slice(0, 240),
    } as any);
  } catch {
    // never block UX on audit failure
  }
}
