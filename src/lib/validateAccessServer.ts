import { supabase } from '@/integrations/supabase/client';

/**
 * Server-side access validation via the check-access edge function.
 * Use in critical mutation flows to double-check permissions server-side.
 */
export const validateAccessServer = async (opts: {
  module?: string;
  action?: string;
  feature_key?: string;
  addon_key?: string;
}): Promise<{ allowed: boolean; reason?: string }> => {
  try {
    const { data, error } = await supabase.functions.invoke('check-access', {
      body: opts,
    });

    if (error) {
      console.error('Server access check failed:', error);
      return { allowed: false, reason: 'server_error' };
    }

    return data as { allowed: boolean; reason?: string };
  } catch (err) {
    console.error('Server access check error:', err);
    return { allowed: false, reason: 'network_error' };
  }
};
