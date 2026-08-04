import React, { useEffect, useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Loader2, Save, Send, ShieldCheck, Crown, Mail, TestTube, CheckCircle, XCircle } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { toast } from '@/hooks/use-toast';
import { verifySmtpConnection, sendEmail } from '@/lib/sendEmail';

interface MasterSender {
  id: string;
  smtp_host: string;
  smtp_port: number;
  smtp_encryption: string;
  smtp_username: string;
  smtp_password_encrypted: string;
  smtp_from_name: string;
  from_email: string;
  is_enabled: boolean;
  email_priority: string;
}

const EMPTY: MasterSender = {
  id: '',
  smtp_host: '',
  smtp_port: 587,
  smtp_encryption: 'tls',
  smtp_username: '',
  smtp_password_encrypted: '',
  smtp_from_name: '',
  from_email: '',
  is_enabled: true,
  email_priority: 'smtp',
};

const USED_BY = [
  'Support & ITSM ticket notifications',
  'System / module notification emails',
  'Welcome & password reset emails',
  'Queued and automated app emails',
];

const MasterSenderSettings: React.FC = () => {
  const [form, setForm] = useState<MasterSender>(EMPTY);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [testing, setTesting] = useState(false);
  const [sending, setSending] = useState(false);
  const [applyToAll, setApplyToAll] = useState(true);
  const [testTo, setTestTo] = useState('');
  const [result, setResult] = useState<'success' | 'error' | null>(null);
  const [message, setMessage] = useState('');

  useEffect(() => {
    void load();
  }, []);

  const load = async () => {
    setLoading(true);
    try {
      const { data, error } = await supabase
        .from('integration_settings')
        .select('*')
        .eq('integration_name', 'smtp')
        .maybeSingle();
      if (error) throw error;
      if (data) {
        setForm({
          id: data.id,
          smtp_host: data.smtp_host || '',
          smtp_port: data.smtp_port || 587,
          smtp_encryption: data.smtp_encryption || 'tls',
          smtp_username: data.smtp_username || '',
          smtp_password_encrypted: data.smtp_password_encrypted || '',
          smtp_from_name: data.smtp_from_name || '',
          from_email: data.from_email || '',
          is_enabled: data.is_enabled ?? true,
          email_priority: data.email_priority || 'smtp',
        });
        setTestTo(data.from_email || '');
      }
    } catch (err) {
      console.error(err);
      toast({ title: 'Failed to load sender settings', variant: 'destructive' });
    } finally {
      setLoading(false);
    }
  };

  const resolvedFrom = (form.from_email || form.smtp_username || '').trim();
  const resolvedDisplay = resolvedFrom
    ? form.smtp_from_name ? `${form.smtp_from_name} <${resolvedFrom}>` : resolvedFrom
    : 'Not configured';

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!resolvedFrom) {
      toast({ title: 'From Email is required', variant: 'destructive' });
      return;
    }
    setSaving(true);
    try {
      const payload = {
        smtp_host: form.smtp_host,
        smtp_port: form.smtp_port,
        smtp_encryption: form.smtp_encryption,
        smtp_username: form.smtp_username,
        smtp_password_encrypted: form.smtp_password_encrypted,
        smtp_from_name: form.smtp_from_name,
        from_email: form.from_email,
        is_enabled: form.is_enabled,
        email_priority: form.email_priority,
        updated_at: new Date().toISOString(),
      };

      if (form.id) {
        const { error } = await supabase.from('integration_settings').update(payload).eq('id', form.id);
        if (error) throw error;
      } else {
        const { error } = await supabase
          .from('integration_settings')
          .insert({ ...payload, integration_name: 'smtp', provider_type: 'email' });
        if (error) throw error;
      }

      if (applyToAll) {
        // Keep other system sender profiles in sync with the master.
        // `smtp_itsm` is excluded — the support desk has its own dedicated mailbox.
        const { error: syncError } = await supabase
          .from('integration_settings')
          .update(payload)
          .eq('provider_type', 'email')
          .neq('integration_name', 'smtp')
          .neq('integration_name', 'smtp_itsm');
        if (syncError) console.warn('Sync of secondary senders failed:', syncError.message);
      }

      toast({
        title: 'Master sender updated',
        description: `All system emails will now be sent from ${resolvedDisplay}.`,
      });
      void load();
    } catch (err: any) {
      toast({ title: 'Failed to save', description: err?.message, variant: 'destructive' });
    } finally {
      setSaving(false);
    }
  };

  const smtpConfig = form.smtp_host
    ? {
        host: form.smtp_host,
        port: form.smtp_port,
        encryption: form.smtp_encryption,
        username: form.smtp_username,
        password: form.smtp_password_encrypted,
        from_name: form.smtp_from_name,
        from_email: resolvedFrom,
      }
    : undefined;

  const testConnection = async () => {
    setTesting(true);
    setResult(null);
    setMessage('');
    try {
      const data = await verifySmtpConnection({
        host: form.smtp_host,
        port: form.smtp_port,
        encryption: form.smtp_encryption as 'ssl' | 'tls' | 'none',
        username: form.smtp_username,
        password: form.smtp_password_encrypted,
        from_name: form.smtp_from_name,
        from_email: resolvedFrom,
      });
      if (data.success) {
        setResult('success');
        setMessage('Connection verified. No email was sent.');
      } else {
        setResult('error');
        setMessage(data?.message || data?.error || 'Connection failed.');
      }
    } catch (err: any) {
      setResult('error');
      setMessage(err?.message || 'Connection failed.');
    } finally {
      setTesting(false);
    }
  };

  const sendSample = async () => {
    if (!testTo || !resolvedFrom) return;
    setSending(true);
    setResult(null);
    setMessage('');
    const html = `
      <div style="font-family:Segoe UI,Arial,sans-serif;max-width:640px;margin:0 auto;border:1px solid #e5e7eb;border-radius:8px;overflow:hidden">
        <div style="background:#2383E2;color:#ffffff;padding:16px 20px;font-size:16px;font-weight:600">Master Sender Verification</div>
        <div style="padding:20px;color:#111827;font-size:14px;line-height:1.6">
          <p>This message confirms the sender identity used for <strong>all system emails</strong>.</p>
          <p><strong>Configured From:</strong> ${resolvedDisplay}</p>
          <p style="color:#6b7280;font-size:12px">Sent ${new Date().toLocaleString()}</p>
        </div>
      </div>`;
    try {
      const data: any = await sendEmail({
        to: testTo,
        subject: 'Master sender verification',
        html,
        from: resolvedFrom,
        from_name: form.smtp_from_name || undefined,
        test_mode: true,
        smtp_config: smtpConfig,
      } as any);
      if (data?.success === false) {
        setResult('error');
        setMessage(data?.message || data?.error || 'Failed to send sample email.');
      } else {
        setResult('success');
        setMessage(`Sample sent to ${testTo}. Actual From: ${data?.from || data?.envelope_from || resolvedDisplay}`);
      }
    } catch (err: any) {
      setResult('error');
      setMessage(err?.message || 'Failed to send sample email.');
    } finally {
      setSending(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-16">
        <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <Card>
        <CardHeader className="pb-3">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <CardTitle className="flex items-center gap-2 text-base">
                <Crown className="h-4 w-4 text-primary" />
                Master Sender Identity
              </CardTitle>
              <CardDescription>
                The single From address used by every automated email in the system.
              </CardDescription>
            </div>
            <Badge variant={form.is_enabled ? 'default' : 'secondary'} className="gap-1">
              <Mail className="h-3 w-3" />
              {resolvedDisplay}
            </Badge>
          </div>
        </CardHeader>
        <CardContent>
          <form onSubmit={save} className="space-y-5">
            <div className="flex items-center justify-between rounded-lg border bg-muted/40 p-4">
              <div>
                <Label className="font-medium">Enable system email sending</Label>
                <p className="text-xs text-muted-foreground">Turn off to pause all automated outgoing email</p>
              </div>
              <Switch
                checked={form.is_enabled}
                onCheckedChange={(v) => setForm({ ...form, is_enabled: v })}
              />
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-2">
                <Label>From Name *</Label>
                <Input
                  value={form.smtp_from_name}
                  onChange={(e) => setForm({ ...form, smtp_from_name: e.target.value })}
                  placeholder="IT Support"
                />
              </div>
              <div className="space-y-2">
                <Label>From Email *</Label>
                <Input
                  type="email"
                  value={form.from_email}
                  onChange={(e) => setForm({ ...form, from_email: e.target.value })}
                  placeholder="support@company.com"
                />
              </div>
            </div>

            <Separator />

            <div className="grid gap-4 sm:grid-cols-3">
              <div className="space-y-2 sm:col-span-2">
                <Label>SMTP Host</Label>
                <Input
                  value={form.smtp_host}
                  onChange={(e) => setForm({ ...form, smtp_host: e.target.value })}
                  placeholder="smtp.office365.com"
                />
              </div>
              <div className="space-y-2">
                <Label>Port</Label>
                <Input
                  type="number"
                  value={form.smtp_port}
                  onChange={(e) => setForm({ ...form, smtp_port: parseInt(e.target.value) || 587 })}
                />
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-3">
              <div className="space-y-2">
                <Label>Encryption</Label>
                <Select
                  value={form.smtp_encryption}
                  onValueChange={(v) => setForm({ ...form, smtp_encryption: v })}
                >
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="none">None</SelectItem>
                    <SelectItem value="ssl">SSL</SelectItem>
                    <SelectItem value="tls">TLS (Recommended)</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label>Username</Label>
                <Input
                  value={form.smtp_username}
                  onChange={(e) => setForm({ ...form, smtp_username: e.target.value })}
                  placeholder="mailbox@company.com"
                />
              </div>
              <div className="space-y-2">
                <Label>Password</Label>
                <Input
                  type="password"
                  value={form.smtp_password_encrypted}
                  onChange={(e) => setForm({ ...form, smtp_password_encrypted: e.target.value })}
                  placeholder="••••••••"
                />
              </div>
            </div>

            <div className="flex items-center justify-between rounded-lg border p-4">
              <div>
                <Label className="font-medium">Apply to all system sender profiles</Label>
                <p className="text-xs text-muted-foreground">
                  Keeps secondary profiles (ITSM, notifications) identical to this master configuration
                </p>
              </div>
              <Switch checked={applyToAll} onCheckedChange={setApplyToAll} />
            </div>

            <Alert>
              <ShieldCheck className="h-4 w-4" />
              <AlertDescription>
                <span className="font-medium">Used by:</span> {USED_BY.join(' • ')}
              </AlertDescription>
            </Alert>

            <div className="flex flex-wrap gap-2">
              <Button type="submit" disabled={saving}>
                {saving ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Save className="mr-2 h-4 w-4" />}
                Save master sender
              </Button>
              <Button type="button" variant="outline" onClick={testConnection} disabled={testing || !form.smtp_host}>
                {testing ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <TestTube className="mr-2 h-4 w-4" />}
                Test connection
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-base">Verify sender</CardTitle>
          <CardDescription>Send a sample email and confirm the actual From address.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-3">
          <div className="flex flex-col gap-2 sm:flex-row">
            <Input
              type="email"
              value={testTo}
              onChange={(e) => setTestTo(e.target.value)}
              placeholder="you@company.com"
            />
            <Button onClick={sendSample} disabled={sending || !testTo || !resolvedFrom} className="shrink-0">
              {sending ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Send className="mr-2 h-4 w-4" />}
              Send sample
            </Button>
          </div>
          {result && (
            <Alert variant={result === 'error' ? 'destructive' : 'default'}>
              {result === 'success' ? <CheckCircle className="h-4 w-4" /> : <XCircle className="h-4 w-4" />}
              <AlertDescription>{message}</AlertDescription>
            </Alert>
          )}
        </CardContent>
      </Card>
    </div>
  );
};

export default MasterSenderSettings;
