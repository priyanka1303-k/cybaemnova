import React, { useEffect, useState } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useTenant } from '@/contexts/TenantContext';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Switch } from '@/components/ui/switch';
import { Label } from '@/components/ui/label';
import { Copy, RefreshCw, CheckCircle2, AlertCircle, ExternalLink, Linkedin } from 'lucide-react';
import { toast } from 'sonner';

const WEBHOOK_URL = `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/linkedin-webhook`;

const generateSecret = () =>
  Array.from(crypto.getRandomValues(new Uint8Array(24)))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');

const LinkedInAdsIntegrationPanel: React.FC = () => {
  const { tenant } = useTenant();
  const tenantId = tenant?.id;
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [settingsId, setSettingsId] = useState<string | null>(null);
  const [secret, setSecret] = useState('');
  const [enabled, setEnabled] = useState(true);
  const [leadCount, setLeadCount] = useState<number | null>(null);
  const [lastSync, setLastSync] = useState<string | null>(null);
  const [recentLeads, setRecentLeads] = useState<Array<{ id: string; business_name: string; contact_person: string; created_at: string }>>([]);

  const load = async () => {
    if (!tenantId) return;
    setLoading(true);
    const { data } = await supabase
      .from('lead_integration_settings')
      .select('*')
      .eq('tenant_id', tenantId)
      .eq('integration_name', 'linkedin')
      .maybeSingle();

    if (data) {
      setSettingsId(data.id);
      setSecret(data.webhook_secret || '');
      setEnabled(!!data.is_enabled);
      setLastSync(data.last_sync_at || null);
    } else {
      setSettingsId(null);
      setSecret('');
      setEnabled(true);
      setLastSync(null);
    }

    const { count } = await supabase
      .from('leads')
      .select('id', { count: 'exact', head: false })
      .eq('tenant_id', tenantId)
      .eq('lead_source', 'linkedin');
    setLeadCount(count || 0);

    const { data: recents } = await supabase
      .from('leads')
      .select('id, business_name, contact_person, created_at')
      .eq('tenant_id', tenantId)
      .eq('lead_source', 'linkedin')
      .order('created_at', { ascending: false })
      .limit(5);
    setRecentLeads(recents || []);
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
      integration_name: 'linkedin',
      display_name: 'LinkedIn Ads',
      webhook_secret: nextSecret,
      is_enabled: nextEnabled,
    };
    let error;
    if (settingsId) {
      ({ error } = await supabase.from('lead_integration_settings').update(payload).eq('id', settingsId));
    } else {
      const res = await supabase.from('lead_integration_settings').insert(payload).select('id').single();
      error = res.error;
      if (res.data) setSettingsId(res.data.id);
    }
    setSaving(false);
    if (error) {
      toast.error('Failed to save: ' + error.message);
    } else {
      toast.success('LinkedIn Ads integration saved');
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
      <div className="flex items-center gap-3">
        <div className="h-10 w-10 rounded-lg bg-[#0A66C2]/10 flex items-center justify-center">
          <Linkedin className="h-5 w-5 text-[#0A66C2]" />
        </div>
        <div>
          <h2 className="text-[22px] font-semibold text-foreground">LinkedIn Ads Integration</h2>
          <p className="text-sm text-muted-foreground mt-0.5">
            Ingest leads from LinkedIn Lead Gen Forms. Captured leads mirror into Marketing Leads, feed Lead Source analytics, and are auto-assigned to sales executives (de-duplicated by mobile).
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
              <Label htmlFor="li-enabled" className="text-sm">Enabled</Label>
              <Switch id="li-enabled" checked={enabled} onCheckedChange={handleToggle} disabled={saving} />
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
            <Label className="text-sm">Webhook Secret</Label>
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
              Send this in the <code className="px-1 rounded bg-muted">x-webhook-secret</code> header from your LinkedIn integration / Zapier / Make.com scenario.
            </p>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="rounded-lg border border-border bg-muted/30 p-3">
              <div className="text-xs text-muted-foreground">Leads received from LinkedIn</div>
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
          <CardDescription>Pipe LinkedIn Lead Gen Forms into this webhook</CardDescription>
        </CardHeader>
        <CardContent className="space-y-3 text-sm text-foreground">
          <ol className="list-decimal list-inside space-y-2.5">
            <li>
              Open <a href="https://www.linkedin.com/campaignmanager" target="_blank" rel="noreferrer" className="text-primary underline inline-flex items-center gap-1">LinkedIn Campaign Manager <ExternalLink className="h-3 w-3" /></a> and open your Lead Gen Form.
            </li>
            <li>LinkedIn does not push webhooks natively — use <b>Zapier</b>, <b>Make.com</b>, or <b>LeadsBridge</b> as the trigger on <i>New LinkedIn Lead</i>.</li>
            <li>Add an HTTP / Webhook step and set the URL to the <b>Webhook URL</b> above.</li>
            <li>Add header <code className="px-1 rounded bg-muted">x-webhook-secret</code> with the <b>Webhook Secret</b> above.</li>
            <li>Map form fields into the JSON body:
              <pre className="mt-1.5 p-2 rounded bg-muted text-[11px] font-mono overflow-x-auto">{`{
  "leadId": "{{lead_id}}",
  "campaignName": "{{campaign_name}}",
  "formName": "{{form_name}}",
  "submittedAt": "{{created_time}}",
  "formResponse": [
    { "question": "Full Name", "answer": "{{full_name}}" },
    { "question": "Email",     "answer": "{{email}}" },
    { "question": "Phone",     "answer": "{{phone}}" },
    { "question": "Company",   "answer": "{{company}}" },
    { "question": "City",      "answer": "{{city}}" }
  ]
}`}</pre>
            </li>
            <li>Send a test lead — it should appear in <b>Marketing → Leads</b> tagged with source <code className="px-1 rounded bg-muted">linkedin</code>.</li>
          </ol>
          <div className="rounded-lg border border-primary/30 bg-primary/5 p-3 text-xs">
            <b>Tip:</b> Include <b>Phone/Mobile</b> in your Lead Gen Form — it is used for de-duplication against existing CRM leads.
          </div>
        </CardContent>
      </Card>

      {recentLeads.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Recent LinkedIn Leads</CardTitle>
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

export default LinkedInAdsIntegrationPanel;
