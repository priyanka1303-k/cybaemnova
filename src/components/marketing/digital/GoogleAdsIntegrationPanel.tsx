import React, { useEffect, useState } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useTenant } from '@/contexts/TenantContext';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Switch } from '@/components/ui/switch';
import { Label } from '@/components/ui/label';
import { Copy, RefreshCw, CheckCircle2, AlertCircle, ExternalLink } from 'lucide-react';
import { toast } from 'sonner';

const WEBHOOK_URL = `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/google-ads-webhook`;

const generateSecret = () =>
  Array.from(crypto.getRandomValues(new Uint8Array(24)))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');

const GoogleAdsIntegrationPanel: React.FC = () => {
  const { tenant } = useTenant();
  const tenantId = tenant?.id;
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [settingsId, setSettingsId] = useState<string | null>(null);
  const [secret, setSecret] = useState('');
  const [enabled, setEnabled] = useState(true);
  const [leadCount, setLeadCount] = useState<number | null>(null);

  const load = async () => {
    if (!tenantId) return;
    setLoading(true);
    const { data } = await supabase
      .from('integration_settings')
      .select('*')
      .eq('tenant_id', tenantId)
      .eq('integration_name', 'google_ads')
      .maybeSingle();

    if (data) {
      setSettingsId(data.id);
      setSecret(data.webhook_secret || '');
      setEnabled(!!data.is_enabled);
    } else {
      setSettingsId(null);
      setSecret('');
      setEnabled(true);
    }

    const { count } = await supabase
      .from('leads')
      .select('id', { count: 'exact', head: false })
      .eq('tenant_id', tenantId)
      .eq('lead_source', 'google_ads');
    setLeadCount(count || 0);
    setLoading(false);
  };

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tenantId]);

  const save = async (nextSecret: string, nextEnabled: boolean) => {
    if (!tenantId) return;
    setSaving(true);
    const payload = {
      tenant_id: tenantId,
      integration_name: 'google_ads',
      webhook_secret: nextSecret,
      is_enabled: nextEnabled,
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
      toast.success('Google Ads integration saved');
      setSecret(nextSecret);
      setEnabled(nextEnabled);
    }
  };

  const handleGenerate = async () => {
    const s = generateSecret();
    await save(s, enabled);
  };

  const handleToggle = async (v: boolean) => {
    await save(secret || generateSecret(), v);
  };

  const copy = (text: string, label: string) => {
    navigator.clipboard.writeText(text);
    toast.success(`${label} copied`);
  };

  if (loading) return <div className="p-8 text-center text-muted-foreground">Loading…</div>;

  const configured = !!secret;

  return (
    <div className="space-y-6 max-w-4xl">
      <div>
        <h2 className="text-[22px] font-semibold text-foreground">Google Ads Integration</h2>
        <p className="text-sm text-muted-foreground mt-1">
          Pull leads from Google Ads Lead Form Extensions in real-time. Captured leads flow into the Marketing Dashboard, Lead Sources analytics, Marketing Leads list, and are auto-assigned to sales executives in the CRM (de-duplicated by mobile).
        </p>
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
              <Label htmlFor="ga-enabled" className="text-sm">Enabled</Label>
              <Switch id="ga-enabled" checked={enabled} onCheckedChange={handleToggle} disabled={saving} />
            </div>
          </div>
        </CardHeader>
        <CardContent className="space-y-4">
          <div>
            <Label className="text-sm">Webhook URL</Label>
            <div className="flex gap-2 mt-1.5">
              <Input value={WEBHOOK_URL} readOnly className="font-mono text-xs" />
              <Button variant="outline" size="icon" onClick={() => copy(WEBHOOK_URL, 'Webhook URL')}>
                <Copy className="h-4 w-4" />
              </Button>
            </div>
          </div>

          <div>
            <Label className="text-sm">Webhook Secret (Key)</Label>
            <div className="flex gap-2 mt-1.5">
              <Input
                value={secret || 'Click Generate to create a secret'}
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
              Paste this as an HTTP header <code className="px-1 rounded bg-muted">x-webhook-secret</code> in your Google Ads webhook configuration.
            </p>
          </div>

          <div className="rounded-lg border border-border bg-muted/30 p-3">
            <div className="text-xs text-muted-foreground">Leads received from Google Ads</div>
            <div className="text-2xl font-semibold mt-1">{leadCount ?? 0}</div>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Setup Instructions</CardTitle>
          <CardDescription>Configure Google Ads to send leads to this webhook</CardDescription>
        </CardHeader>
        <CardContent className="space-y-3 text-sm text-foreground">
          <ol className="list-decimal list-inside space-y-2.5">
            <li>Open <a href="https://ads.google.com" target="_blank" rel="noreferrer" className="text-primary underline inline-flex items-center gap-1">Google Ads <ExternalLink className="h-3 w-3" /></a> and go to <b>Assets → Lead Forms</b>.</li>
            <li>Open the lead form asset attached to your campaign (or create a new one).</li>
            <li>Scroll to <b>Lead delivery options → Webhook integration</b>.</li>
            <li>Paste the <b>Webhook URL</b> above into the <b>Webhook URL</b> field.</li>
            <li>Paste the <b>Webhook Secret</b> above into the <b>Key</b> field.</li>
            <li>Click <b>Send test data</b> in Google Ads to verify — a test lead will appear in the Marketing → Leads list.</li>
            <li>Save the asset. Every new lead submitted via your Google Ads form will now flow into your CRM in real-time.</li>
          </ol>
          <div className="rounded-lg border border-primary/30 bg-primary/5 p-3 text-xs">
            <b>Tip:</b> Ensure your form collects <b>Phone / Mobile</b> — it is required for de-duplication. Name, Company, and City are auto-mapped when available.
          </div>
        </CardContent>
      </Card>
    </div>
  );
};

export default GoogleAdsIntegrationPanel;
