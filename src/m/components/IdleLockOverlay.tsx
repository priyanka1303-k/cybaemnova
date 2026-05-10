import { Button } from '@/components/ui/button';
import { Lock, Fingerprint, LogOut } from 'lucide-react';
import { useState } from 'react';
import { quickUnlock } from '@/m/lib/webauthn';
import { useAuth } from '@/contexts/AuthContext';
import { logMobileAudit } from '@/m/lib/audit';

export function IdleLockOverlay({ onUnlock }: { onUnlock: () => void }) {
  const { user, signOut } = useAuth();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const tryBiometric = async () => {
    if (!user) return;
    setBusy(true); setError(null);
    const ok = await quickUnlock(user.id);
    setBusy(false);
    if (ok) { await logMobileAudit({ action: 'auth.idle_unlock', metadata: { method: 'biometric' } }); onUnlock(); }
    else setError('Biometric failed. Sign out and sign back in.');
  };

  return (
    <div className="fixed inset-0 z-[100] bg-background/95 backdrop-blur-md grid place-items-center p-6">
      <div className="text-center space-y-5 max-w-xs w-full">
        <div className="size-16 rounded-full bg-gradient-to-br from-indigo-500 to-purple-600 grid place-items-center mx-auto">
          <Lock className="size-8 text-white"/>
        </div>
        <div>
          <h2 className="text-xl font-bold">Session locked</h2>
          <p className="text-sm text-muted-foreground mt-1">For your security, the app locked after inactivity.</p>
        </div>
        <Button size="lg" className="w-full" onClick={tryBiometric} disabled={busy}>
          <Fingerprint className="size-5 mr-2"/>{busy ? 'Verifying…' : 'Unlock with biometrics'}
        </Button>
        {error && <p className="text-xs text-destructive">{error}</p>}
        <Button size="sm" variant="ghost" onClick={() => signOut()} className="w-full text-muted-foreground">
          <LogOut className="size-4 mr-1"/>Sign out
        </Button>
      </div>
    </div>
  );
}
