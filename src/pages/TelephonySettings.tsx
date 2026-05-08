import React, { useEffect, useState } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useTenantFilter } from '@/hooks/useTenantFilter';
import MainLayout from '@/components/layout/MainLayout';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { Badge } from '@/components/ui/badge';
import { useToast } from '@/hooks/use-toast';
import { Plus, Trash2, Copy, Eye, EyeOff } from 'lucide-react';
import TelephonyAdvancedTabs from '@/components/telephony/TelephonyAdvancedTabs';

interface Pbx {
  id?: string;
  pbx_host: string;
  sip_wss_url: string;
  sip_domain: string;
  default_outbound_caller_id: string;
  enabled: boolean;
}
interface Ext {
  id: string;
  user_id: string;
  extension: string;
  sip_password: string;
  display_name: string | null;
  outbound_caller_id: string | null;
  is_active: boolean;
}

export default function TelephonySettings() {
  const { tenantId } = useTenantFilter();
  const { toast } = useToast();
  const [pbx, setPbx] = useState<Pbx>({ pbx_host: '', sip_wss_url: '', sip_domain: '', default_outbound_caller_id: '', enabled: false });
  const [exts, setExts] = useState<Ext[]>([]);
  const [users, setUsers] = useState<{ id: string; email: string; full_name: string | null }[]>([]);
  const [showSecret, setShowSecret] = useState(false);
  const [webhookSecret, setWebhookSecret] = useState<string>('');
  const [newExt, setNewExt] = useState({ user_id: '', extension: '', display_name: '' });
  const [loading, setLoading] = useState(true);

  const load = async () => {
    if (!tenantId) return;
    setLoading(true);
    const [{ data: pbxData }, { data: extData }, { data: profileData }] = await Promise.all([
      supabase.from('pbx_settings').select('*').eq('tenant_id', tenantId).maybeSingle(),
      supabase.from('sip_extensions').select('*').eq('tenant_id', tenantId).order('extension'),
      supabase.from('profiles').select('id, email, full_name').eq('tenant_id', tenantId).limit(500),
    ]);
    if (pbxData) {
      setPbx({
        id: pbxData.id,
        pbx_host: pbxData.pbx_host || '',
        sip_wss_url: pbxData.sip_wss_url || '',
        sip_domain: pbxData.sip_domain || '',
        default_outbound_caller_id: pbxData.default_outbound_caller_id || '',
        enabled: pbxData.enabled,
      });
      setWebhookSecret(pbxData.webhook_secret || '');
    }
    setExts((extData as Ext[]) || []);
    setUsers((profileData as any) || []);
    setLoading(false);
  };

  useEffect(() => { load(); }, [tenantId]);

  const savePbx = async () => {
    if (!tenantId) return;
    const payload = { ...pbx, tenant_id: tenantId };
    const { error } = pbx.id
      ? await supabase.from('pbx_settings').update(payload).eq('id', pbx.id)
      : await supabase.from('pbx_settings').insert(payload);
    if (error) toast({ title: 'Save failed', description: error.message, variant: 'destructive' });
    else { toast({ title: 'PBX settings saved' }); load(); }
  };

  const addExtension = async () => {
    if (!tenantId || !newExt.user_id || !newExt.extension) {
      toast({ title: 'User and extension required', variant: 'destructive' }); return;
    }
    const sip_password = crypto.randomUUID().replace(/-/g, '').slice(0, 20);
    const { error } = await supabase.from('sip_extensions').insert({
      tenant_id: tenantId,
      user_id: newExt.user_id,
      extension: newExt.extension,
      sip_password,
      display_name: newExt.display_name || null,
      is_active: true,
    });
    if (error) toast({ title: 'Failed to add', description: error.message, variant: 'destructive' });
    else { toast({ title: 'Extension created' }); setNewExt({ user_id: '', extension: '', display_name: '' }); load(); }
  };

  const removeExtension = async (id: string) => {
    const { error } = await supabase.from('sip_extensions').delete().eq('id', id);
    if (error) toast({ title: 'Delete failed', description: error.message, variant: 'destructive' });
    else load();
  };

  const copy = (s: string) => { navigator.clipboard.writeText(s); toast({ title: 'Copied' }); };

  const webhookUrl = `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/asterisk-webhook`;

  return (
    <MainLayout>
    <div className="p-6 space-y-6 max-w-5xl">
      <div>
        <h1 className="text-2xl font-bold">Cloud Telephony</h1>
        <p className="text-sm text-muted-foreground">Connect your self-hosted Asterisk PBX and assign SIP extensions to users.</p>
      </div>

      <Card className="p-6 space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="font-semibold">PBX Connection</h2>
          <div className="flex items-center gap-2">
            <Label htmlFor="enabled" className="text-sm">Enabled</Label>
            <Switch id="enabled" checked={pbx.enabled} onCheckedChange={v => setPbx({ ...pbx, enabled: v })} />
          </div>
        </div>
        <div className="grid grid-cols-2 gap-4">
          <div>
            <Label>PBX Host</Label>
            <Input value={pbx.pbx_host} onChange={e => setPbx({ ...pbx, pbx_host: e.target.value })} placeholder="pbx.example.com" />
          </div>
          <div>
            <Label>SIP WSS URL</Label>
            <Input value={pbx.sip_wss_url} onChange={e => setPbx({ ...pbx, sip_wss_url: e.target.value })} placeholder="wss://pbx.example.com:8089/ws" />
          </div>
          <div>
            <Label>SIP Domain / Realm</Label>
            <Input value={pbx.sip_domain} onChange={e => setPbx({ ...pbx, sip_domain: e.target.value })} placeholder="pbx.example.com" />
          </div>
          <div>
            <Label>Default Outbound Caller ID</Label>
            <Input value={pbx.default_outbound_caller_id} onChange={e => setPbx({ ...pbx, default_outbound_caller_id: e.target.value })} placeholder="+15551234567" />
          </div>
        </div>

        <div>
          <Label>Webhook URL (configure on Asterisk)</Label>
          <div className="flex gap-2 mt-1">
            <Input readOnly value={webhookUrl} className="font-mono text-xs" />
            <Button variant="outline" size="icon" onClick={() => copy(webhookUrl)}><Copy className="h-4 w-4" /></Button>
          </div>
        </div>

        <div>
          <Label>Webhook Shared Secret</Label>
          <div className="flex gap-2 mt-1">
            <Input readOnly type={showSecret ? 'text' : 'password'} value={webhookSecret} className="font-mono text-xs" />
            <Button variant="outline" size="icon" onClick={() => setShowSecret(s => !s)}>{showSecret ? <EyeOff className="h-4 w-4"/> : <Eye className="h-4 w-4"/>}</Button>
            <Button variant="outline" size="icon" onClick={() => copy(webhookSecret)}><Copy className="h-4 w-4" /></Button>
          </div>
          <p className="text-xs text-muted-foreground mt-1">Send as <code>X-PBX-Secret</code> header along with <code>X-Tenant-Id: {tenantId}</code></p>
        </div>

        <Button onClick={savePbx}>Save PBX Settings</Button>
      </Card>

      <Card className="p-6 space-y-4">
        <h2 className="font-semibold">SIP Extensions</h2>

        <div className="grid grid-cols-[1fr_120px_1fr_auto] gap-2 items-end">
          <div>
            <Label>User</Label>
            <select
              className="w-full h-10 px-3 border rounded-md bg-background"
              value={newExt.user_id}
              onChange={e => setNewExt({ ...newExt, user_id: e.target.value })}
            >
              <option value="">Select user…</option>
              {users.map(u => (
                <option key={u.id} value={u.id}>{u.full_name || u.email}</option>
              ))}
            </select>
          </div>
          <div>
            <Label>Extension</Label>
            <Input value={newExt.extension} onChange={e => setNewExt({ ...newExt, extension: e.target.value })} placeholder="1001" />
          </div>
          <div>
            <Label>Display name</Label>
            <Input value={newExt.display_name} onChange={e => setNewExt({ ...newExt, display_name: e.target.value })} placeholder="Sales 01" />
          </div>
          <Button onClick={addExtension}><Plus className="h-4 w-4 mr-1"/>Add</Button>
        </div>

        <table className="w-full text-sm mt-3">
          <thead className="text-left bg-muted/50">
            <tr><th className="p-2">Ext</th><th className="p-2">User</th><th className="p-2">Display</th><th className="p-2">SIP Password</th><th className="p-2">Status</th><th></th></tr>
          </thead>
          <tbody>
            {exts.length === 0 && (
              <tr><td colSpan={6} className="p-6 text-center text-muted-foreground">No extensions yet. Add one above.</td></tr>
            )}
            {exts.map(e => {
              const user = users.find(u => u.id === e.user_id);
              return (
                <tr key={e.id} className="border-t">
                  <td className="p-2 font-mono">{e.extension}</td>
                  <td className="p-2">{user?.full_name || user?.email || e.user_id.slice(0,8)}</td>
                  <td className="p-2">{e.display_name || '—'}</td>
                  <td className="p-2 font-mono text-xs">
                    <code className="bg-muted px-1 py-0.5 rounded">{e.sip_password}</code>
                    <Button variant="ghost" size="icon" className="h-6 w-6 ml-1" onClick={() => copy(e.sip_password)}><Copy className="h-3 w-3"/></Button>
                  </td>
                  <td className="p-2"><Badge variant={e.is_active ? 'default' : 'outline'}>{e.is_active ? 'Active' : 'Disabled'}</Badge></td>
                  <td className="p-2 text-right">
                    <Button variant="ghost" size="icon" onClick={() => removeExtension(e.id)}><Trash2 className="h-4 w-4 text-destructive"/></Button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>

        <p className="text-xs text-muted-foreground">
          Configure each extension on Asterisk (PJSIP endpoint) using the same extension number and SIP password shown here. The display name and outbound caller ID can be set per extension.
        </p>
      </Card>

      <TelephonyAdvancedTabs />
    </div>
    </MainLayout>
  );
}
