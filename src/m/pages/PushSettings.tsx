import { useEffect, useState } from 'react';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { ArrowLeft, Bell, BellOff } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useToast } from '@/hooks/use-toast';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { useTenantFilter } from '@/hooks/useTenantFilter';

const VAPID_LS_KEY = 'tech.vapid.publicKey';

function urlBase64ToUint8Array(base64String: string): Uint8Array {
  const padding = '='.repeat((4 - (base64String.length % 4)) % 4);
  const b64 = (base64String + padding).replace(/-/g, '+').replace(/_/g, '/');
  const raw = atob(b64);
  const out = new Uint8Array(raw.length);
  for (let i = 0; i < raw.length; ++i) out[i] = raw.charCodeAt(i);
  return out;
}

export default function MPushSettings() {
  const nav = useNavigate();
  const { toast } = useToast();
  const { user } = useAuth();
  const { tenantId } = useTenantFilter();
  const [vapidKey, setVapidKey] = useState('');
  const [subscribed, setSubscribed] = useState(false);

  useEffect(() => {
    setVapidKey(localStorage.getItem(VAPID_LS_KEY) || '');
    if ('serviceWorker' in navigator) {
      navigator.serviceWorker.getRegistration().then(async (reg) => {
        const sub = await reg?.pushManager.getSubscription();
        setSubscribed(!!sub);
      });
    }
  }, []);

  const saveKey = () => {
    localStorage.setItem(VAPID_LS_KEY, vapidKey.trim());
    toast({ title: 'VAPID key saved' });
  };

  const subscribe = async () => {
    if (!vapidKey) { toast({ title: 'Add a VAPID public key first', variant: 'destructive' }); return; }
    if (!('serviceWorker' in navigator) || !('PushManager' in window)) {
      toast({ title: 'Push not supported on this device', variant: 'destructive' }); return;
    }
    try {
      const perm = await Notification.requestPermission();
      if (perm !== 'granted') throw new Error('Notification permission denied');
      const reg = await navigator.serviceWorker.ready;
      const keyBytes = urlBase64ToUint8Array(vapidKey.trim());
      const sub = await reg.pushManager.subscribe({
        userVisibleOnly: true,
        applicationServerKey: keyBytes.buffer.slice(keyBytes.byteOffset, keyBytes.byteOffset + keyBytes.byteLength) as ArrayBuffer,
      });
      const json = sub.toJSON() as any;
      await supabase.from('push_subscriptions').upsert({
        user_id: user!.id, tenant_id: tenantId,
        endpoint: json.endpoint, p256dh: json.keys?.p256dh, auth: json.keys?.auth,
        user_agent: navigator.userAgent,
      } as any, { onConflict: 'endpoint' });
      setSubscribed(true);
      toast({ title: 'Push notifications enabled' });
    } catch (e: any) { toast({ title: 'Subscribe failed', description: e.message, variant: 'destructive' }); }
  };

  const unsubscribe = async () => {
    const reg = await navigator.serviceWorker.getRegistration();
    const sub = await reg?.pushManager.getSubscription();
    if (sub) {
      await supabase.from('push_subscriptions').delete().eq('endpoint', sub.endpoint);
      await sub.unsubscribe();
    }
    setSubscribed(false);
    toast({ title: 'Push disabled' });
  };

  return (
    <div className="p-4 space-y-4">
      <button onClick={() => nav('/m/me')} className="flex items-center gap-1 text-sm text-muted-foreground">
        <ArrowLeft className="size-4"/>Back
      </button>
      <h1 className="text-lg font-bold flex items-center gap-2"><Bell className="size-5 text-indigo-600"/>Push notifications</h1>

      <Card className="p-4 space-y-3">
        <div className="text-xs font-medium text-muted-foreground">VAPID public key</div>
        <Input value={vapidKey} onChange={(e) => setVapidKey(e.target.value)} placeholder="BNbx...your VAPID public key" />
        <p className="text-[11px] text-muted-foreground">
          Generate keys with <code>npx web-push generate-vapid-keys</code>. Paste the public key here, and add the private key + subject as <code>VAPID_PRIVATE_KEY</code> / <code>VAPID_SUBJECT</code> backend secrets when you're ready.
        </p>
        <Button onClick={saveKey} variant="outline" className="w-full">Save key</Button>
      </Card>

      <Card className="p-4 space-y-3">
        <div className="text-sm">{subscribed ? 'Push is enabled on this device.' : 'Push is not enabled on this device.'}</div>
        {subscribed
          ? <Button variant="outline" onClick={unsubscribe} className="w-full"><BellOff className="size-4 mr-2"/>Disable push</Button>
          : <Button onClick={subscribe} className="w-full"><Bell className="size-4 mr-2"/>Enable push notifications</Button>}
      </Card>

      <p className="text-[11px] text-muted-foreground">
        Push only works on the published / installed app, not inside the editor preview.
      </p>
    </div>
  );
}
