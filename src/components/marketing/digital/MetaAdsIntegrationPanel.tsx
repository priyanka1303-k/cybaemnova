import React, { useEffect, useState } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useTenant } from '@/contexts/TenantContext';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Switch } from '@/components/ui/switch';
import { Label } from '@/components/ui/label';
import { Copy, RefreshCw, CheckCircle2, AlertCircle, ExternalLink, Facebook } from 'lucide-react';
import { toast } from 'sonner';

const WEBHOOK_URL = `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/meta-webhook`;

const generateSecret = () =>
  Array.from(crypto.getRandomValues(new Uint8Array(24)))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');

const MetaAdsIntegrationPanel: React.FC = () => {
  const { tenant } = useTenant();
  const tenantId = tenant?.id;
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [settingsId, setSettingsId] = useState<string | null>(null);
  const [secret, setSecret] = useState('');
  const [pageId, setPageId] = useState('');
  const [enabled, setEnabled] = useState(true);
  const [leadCount, setLeadCount] = useState<number | null>(null);
  const [lastSync, setLastSync] = useState<string | null>(null);
  const [recentLeads, setRecentLeads] = useState<Array<{ id: string; business_name: string; contact_person: string; created_at: string }>>([]);

  const load = async () => {
    if (!tenantId) return;
    setLoading(true);
    const { data } = await supabase
      .from('integration_settings')
      .select('*')
      .eq('tenant_id', tenantId)
      .eq('integration_name', 'meta')
      .maybeSingle();

    if (data) {
      setSettingsId(data.id);
      setSecret(data.webhook_secret || '');
      setEnabled(!!data.is_enabled);
      setLastSync(data.last_sync_at || null);
      const s = (data.settings as any) || {};
      setPageId(s.page_id || '');
    } else {
      setSettingsId(null);
      setSecret('');
      setEnabled(true);
      setPageId('');
      setLastSync(null);
    }

    const { count } = await supabase
      .from('leads')
      .select('id', { count: 'exact', head: false })
      .eq('tenant_id', tenantId)
      .eq('lead_source', 'meta');
    setLeadCount(count || 0);

    const { data: recents } = await supabase
      .from('leads')
      .select('id, business_name, contact_person, created_at')
      .eq('tenant_id', tenantId)
      .eq('lead_source', 'meta')
      .order('created_at', { ascending: false })
      .limit(5);
    setRecentLeads(recents || []);
    setLoading(false);
  };

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tenantId]);

  const save = async (nextSecret: string, nextEnabled: boolean, nextPageId: string) => {
    if (!tenantId) return;
    setSaving(true);
    const payload: any = {
      tenant_id: tenantId,
      integration_name: 'meta',
      display_name: 'Meta Ads',
      webhook_secret: nextSecret,
      is_enabled: nextEnabled,
      settings: { page_id: nextPageId },
    };
    let error;
    if (settingsId) {
      ({ error } = await supabase.from('integration_settings').update(payload).eq('id', settingsId));
    } else {
      const res = await supabase.from('integration_settings').insert(payload).select('id').single();
      error = res.error;
      if (res.data) setSettingsId(res.data.id);
    }
    setSaving(false);
    if (error) {
      toast.error('Failed to save: ' + error.message);
    } else {
      toast.success('Meta Ads integration saved');
      setSecret(nextSecret);
      setEnabled(nextEnabled);
      setPageId(nextPageId);
    }
  };

  const handleGenerate = async () => {
    const s = generateSecret();
    await save(s, enabled, pageId);
  };

  const handleToggle = async (v: boolean) => {
    await save(secret || generateSecret(), v, pageId);
  };

  const handleSavePageId = async () => {
    await save(secret || generateSecret(), enabled, pageId);
  };

  const copy = (text: string, label: string) => {
    navigator.clipboard.writeText(text);
    toast.success(`${label} copied`);
  };

  if (loading) return <div className="p-8 text-center text-muted-foreground">Loading…</div>;

  const configured = !!secret;

  return (
    <div className="space-y-6 max-w-4xl">
      <div className="flex items-center gap-3">
        <div className="h-10 w-10 rounded-lg bg-[#1877F2]/10 flex items-center justify-center">
          <Facebook className="h-5 w-5 text-[#1877F2]" />
        </div>
        <div>
          <h2 className="text-[22px] font-semibold text-foreground">Meta Ads Integration</h2>
          <p className="text-sm text-muted-foreground mt-0.5">
            Ingest leads from Facebook &amp; Instagram Lead Ads. Captured leads mirror into Marketing Leads, feed Lead Source analytics, and are auto-assigned to sales executives (de-duplicated by mobile).
          </p>
        </div>
      </div>

      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle className="text-base">Connection Status</CardTitle>
              <CardDescription>
                {configured ? (
                  <span className="flex items-center gap-1.5 text-emerald-600">
                    <CheckCircle2 className="h-4 w-4" /> Configured — {enabled ? 'Active' : 'Disabled'}
                  </span>
                ) : (
                  <span className="flex items-center gap-1.5 text-amber-600">
                    <AlertCircle className="h-4 w-4" /> Not configured
                  </span>
                )}
              </CardDescription>
            </div>
            <div className="flex items-center gap-2">
              <Label htmlFor="meta-enabled" className="text-sm">Enabled</Label>
              <Switch id="meta-enabled" checked={enabled} onCheckedChange={handleToggle} disabled={saving} />
            </div>
          </div>
        </CardHeader>
        <CardContent className="space-y-4">
          <div>
            <Label className="text-sm">Callback / Webhook URL</Label>
            <div className="flex gap-2 mt-1.5">
              <Input value={WEBHOOK_URL} readOnly className="font-mono text-xs" />
              <Button variant="outline" size="icon" onClick={() => copy(WEBHOOK_URL, 'Webhook URL')}>
                <Copy className="h-4 w-4" />
              </Button>
            </div>
            <p className="text-xs text-muted-foreground mt-1.5">
              Use this as the <b>Callback URL</b> when subscribing to <code className="px-1 rounded bg-muted">leadgen</code> events in Meta for Developers.
            </p>
          </div>

          <div>
            <Label className="text-sm">Verify Token / Webhook Secret</Label>
            <div className="flex gap-2 mt-1.5">
              <Input
                value={secret || 'Click Generate to create a token'}
                readOnly
                className="font-mono text-xs"
              />
              <Button variant="outline" size="icon" onClick={() => secret && copy(secret, 'Secret')}>
                <Copy className="h-4 w-4" />
              </Button>
              <Button variant="outline" size="sm" onClick={handleGenerate} disabled={saving} className="gap-1.5">
                <RefreshCw className="h-4 w-4" />
                {secret ? 'Rotate' : 'Generate'}
              </Button>
            </div>
            <p className="text-xs text-muted-foreground mt-1.5">
              Paste this as the <b>Verify Token</b> in the Meta webhook dialog. It is also sent as <code className="px-1 rounded bg-muted">x-webhook-secret</code> from Zapier/Make.com integrations.
            </p>
          </div>

          <div>
            <Label className="text-sm">Facebook Page ID (optional)</Label>
            <div className="flex gap-2 mt-1.5">
              <Input
                value={pageId}
                onChange={(e) => setPageId(e.target.value)}
                placeholder="e.g. 1234567890"
                className="font-mono text-xs"
              />
              <Button variant="outline" size="sm" onClick={handleSavePageId} disabled={saving}>Save</Button>
            </div>
            <p className="text-xs text-muted-foreground mt-1.5">
              When set, the webhook can resolve the tenant using the incoming Page ID as fallback if the secret header is missing.
            </p>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="rounded-lg border border-border bg-muted/30 p-3">
              <div className="text-xs text-muted-foreground">Leads received from Meta</div>
              <div className="text-2xl font-semibold mt-1">{leadCount ?? 0}</div>
            </div>
            <div className="rounded-lg border border-border bg-muted/30 p-3">
              <div className="text-xs text-muted-foreground">Last sync</div>
              <div className="text-sm font-medium mt-1">
                {lastSync ? new Date(lastSync).toLocaleString() : 'Never'}
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Setup Instructions</CardTitle>
          <CardDescription>Two options: native Meta webhook or Zapier/Make.com</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4 text-sm text-foreground">
          <div>
            <div className="font-semibold mb-1.5">Option A — Native Meta Webhook</div>
            <ol className="list-decimal list-inside space-y-2">
              <li>
                Open <a href="https://developers.facebook.com/apps" target="_blank" rel="noreferrer" className="text-primary underline inline-flex items-center gap-1">Meta for Developers <ExternalLink className="h-3 w-3" /></a> → your App → <b>Webhooks</b>.
              </li>
              <li>Subscribe to <code className="px-1 rounded bg-muted">Page</code> object → field <code className="px-1 rounded bg-muted">leadgen</code>.</li>
              <li>Set <b>Callback URL</b> to the Webhook URL above and <b>Verify Token</b> to the secret above.</li>
              <li>Subscribe your Facebook Page to the app, then attach the page to your Lead Ads campaign in Ads Manager.</li>
              <li>Send a test lead using the Lead Ads Testing Tool — it should land in <b>Marketing → Leads</b> with source <code className="px-1 rounded bg-muted">meta</code>.</li>
            </ol>
          </div>

          <div>
            <div className="font-semibold mb-1.5">Option B — Zapier / Make.com</div>
            <ol className="list-decimal list-inside space-y-2">
              <li>Trigger: <i>Facebook Lead Ads → New Lead</i>.</li>
              <li>Action: HTTP POST to the Webhook URL above with header <code className="px-1 rounded bg-muted">x-webhook-secret</code>.</li>
              <li>Map fields into the JSON body:
                <pre className="mt-1.5 p-2 rounded bg-muted text-[11px] font-mono overflow-x-auto">{`{
  "leadgen_id": "{{lead_id}}",
  "field_data": [
    { "name": "full_name", "values": ["{{full_name}}"] },
    { "name": "email",     "values": ["{{email}}"] },
    { "name": "phone",     "values": ["{{phone_number}}"] },
    { "name": "company",   "values": ["{{company_name}}"] },
    { "name": "city",      "values": ["{{city}}"] }
  ]
}`}</pre>
              </li>
            </ol>
          </div>

          <div className="rounded-lg border border-primary/30 bg-primary/5 p-3 text-xs">
            <b>Tip:</b> Always include <b>Phone/Mobile</b> in your Lead Ad form — it is used for de-duplication against existing CRM leads.
          </div>
        </CardContent>
      </Card>

      {recentLeads.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Recent Meta Leads</CardTitle>
            <CardDescription>Latest 5 leads received via this integration</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="divide-y divide-border">
              {recentLeads.map((l) => (
                <div key={l.id} className="py-2.5 flex items-center justify-between">
                  <div>
                    <div className="text-sm font-medium">{l.business_name}</div>
                    <div className="text-xs text-muted-foreground">{l.contact_person}</div>
                  </div>
                  <div className="text-xs text-muted-foreground">
                    {new Date(l.created_at).toLocaleString()}
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
};

export default MetaAdsIntegrationPanel;
