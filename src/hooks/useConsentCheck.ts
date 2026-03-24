import { useEffect, useState } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { CURRENT_CONSENT_VERSION } from '@/components/auth/DPDPConsentDialog';

export function useConsentCheck(userId: string | undefined) {
  const [needsConsent, setNeedsConsent] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!userId) {
      setLoading(false);
      return;
    }

    const check = async () => {
      const { data } = await (supabase as any)
        .from('user_consent_logs')
        .select('id')
        .eq('user_id', userId)
        .eq('consent_version', CURRENT_CONSENT_VERSION)
        .eq('accepted', true)
        .limit(1);

      setNeedsConsent(!data || data.length === 0);
      setLoading(false);
    };

    check();
  }, [userId]);

  return { needsConsent, setNeedsConsent, loading };
}
