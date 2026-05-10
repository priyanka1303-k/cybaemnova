import { useEffect, useState } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { useTenantFilter } from '@/hooks/useTenantFilter';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Fingerprint, ArrowLeft, Trash2, ShieldCheck } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useToast } from '@/hooks/use-toast';
import { enrollBiometric, isBiometricSupported, listCredentials, removeCredential, quickUnlock } from '@/m/lib/webauthn';

export default function MBiometric() {
  const { user } = useAuth();
  const { tenantId } = useTenantFilter();
  const { toast } = useToast();
  const nav = useNavigate();
  const [label, setLabel] = useState('');
  const [creds, setCreds] = useState<any[]>([]);
  const supported = isBiometricSupported();

  const refresh = async () => { if (user) setCreds(await listCredentials(user.id)); };
  useEffect(() => { refresh(); }, [user?.id]);

  const onEnroll = async () => {
    if (!user || !tenantId) return;
    try {
      await enrollBiometric({ userId: user.id, email: user.email!, tenantId, deviceLabel: label || undefined });
      toast({ title: 'Biometric registered', description: 'You can now quick-unlock with Face/Touch ID.' });
      setLabel(''); refresh();
    } catch (e: any) { toast({ title: 'Enrollment failed', description: e.message, variant: 'destructive' }); }
  };

  const onTest = async () => {
    if (!user) return;
    const ok = await quickUnlock(user.id);
    toast({ title: ok ? 'Verified ✓' : 'Verification failed', variant: ok ? 'default' : 'destructive' });
  };

  const onRemove = async (id: string) => { await removeCredential(id); refresh(); };

  return (
    <div className="p-4 space-y-4">
      <button onClick={() => nav('/m/me')} className="flex items-center gap-1 text-sm text-muted-foreground">
        <ArrowLeft className="size-4"/>Back
      </button>

      <div className="flex items-center gap-2">
        <ShieldCheck className="size-5 text-indigo-600"/>
        <h1 className="text-lg font-bold">Biometric quick unlock</h1>
      </div>

      {!supported && (
        <Card className="p-4 text-sm bg-amber-50 text-amber-900">
          This device or browser does not support biometric authentication. Add the app to your home screen and try again on mobile.
        </Card>
      )}

      {supported && (
        <Card className="p-4 space-y-3">
          <div className="text-sm">
            Register Face ID, Touch ID or your device PIN as a fast unlock for the technician app. Your password / Google login still works as a backup.
          </div>
          <Input placeholder="Device label (optional, e.g. iPhone 15)" value={label} onChange={(e) => setLabel(e.target.value)} />
          <Button onClick={onEnroll} className="w-full"><Fingerprint className="size-4 mr-2"/>Register this device</Button>
          {creds.length > 0 && <Button variant="outline" onClick={onTest} className="w-full">Test biometric</Button>}
        </Card>
      )}

      {creds.length > 0 && (
        <Card className="p-3 space-y-2">
          <div className="text-xs font-medium text-muted-foreground">Registered devices</div>
          {creds.map((c) => (
            <div key={c.id} className="flex items-center gap-2 text-sm py-1">
              <Fingerprint className="size-4 text-indigo-500"/>
              <div className="flex-1 min-w-0">
                <div className="truncate">{c.device_label || 'Device'}</div>
                <div className="text-[11px] text-muted-foreground">
                  {c.last_used_at ? `Last used ${new Date(c.last_used_at).toLocaleDateString()}` : 'Never used'}
                </div>
              </div>
              <Button size="icon" variant="ghost" onClick={() => onRemove(c.id)}><Trash2 className="size-4 text-destructive"/></Button>
            </div>
          ))}
        </Card>
      )}
    </div>
  );
}
