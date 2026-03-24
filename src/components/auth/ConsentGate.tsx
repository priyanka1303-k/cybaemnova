import { useEffect } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { useConsentCheck } from '@/hooks/useConsentCheck';
import DPDPConsentDialog from '@/components/auth/DPDPConsentDialog';

const ConsentGate = ({ children }: { children: React.ReactNode }) => {
  const { user } = useAuth();
  const { needsConsent, setNeedsConsent, loading } = useConsentCheck(user?.id);

  if (loading || !user) return <>{children}</>;

  return (
    <>
      <DPDPConsentDialog
        open={needsConsent}
        onAccept={() => setNeedsConsent(false)}
        userId={user.id}
      />
      {children}
    </>
  );
};

export default ConsentGate;
