import { supabase } from '@/integrations/supabase/client';

export type DPDPActionCategory = 'login' | 'consent' | 'data_change' | 'cookie' | 'privacy' | 'export';

export async function logDPDPAction(
  category: DPDPActionCategory,
  actionType: string,
  description: string,
  metadata?: Record<string, any>
) {
  try {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return;

    await (supabase as any).from('dpdp_audit_logs').insert({
      user_id: user.id,
      action_category: category,
      action_type: actionType,
      description,
      metadata: metadata ?? {},
      user_agent: navigator.userAgent,
    });
  } catch {
    // Silently fail - audit logging should not block user actions
  }
}
