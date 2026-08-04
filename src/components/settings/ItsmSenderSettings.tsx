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
import { Loader2, Save, Send, ShieldCheck, LifeBuoy, Mail, TestTube, CheckCircle, XCircle } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { toast } from '@/hooks/use-toast';
import { verifySmtpConnection, sendEmail } from '@/lib/sendEmail';

interface ItsmSender {
  id: string;
  smtp_host: string;
  smtp_port: number;
  smtp_encryption: string;
  smtp_username: string;
  smtp_password_encrypted: string;
  smtp_from_name: string;
  from_email: string;
  is_enabled: boolean;
}

const EMPTY: ItsmSender = {
  id: '',
  smtp_host: 'smtp.office365.com',
  smtp_port: 587,
  smtp_encryption: 'tls',
  smtp_username: 'support@cybaemtech.com',
  smtp_password_encrypted: '',
  smtp_from_name: 'IT Support',
  from_email: 'support@cybaemtech.com',
  is_enabled: true,
};

const USED_BY = [
  'Ticket created / assigned / updated emails',
  'SLA warnings & breach alerts',
  'Visit scheduling & check-in notices',
  'Approval requests from the service desk',
];

const ItsmSenderSettings: React.FC = () => {
  const [form, setForm] = useState<ItsmSender>(EMPTY);
  // Shared mailbox = no dedicated password; authenticate with the master sender
  // account and send *as* the support alias (Send As / shared mailbox rights).
  const [shared, setShared] = useState(true);
  const [master, setMaster] = useState<{ host: string; port: number; encryption: string; username: string; password: string } | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [testing, setTesting] = useState(false);
  const [sending, setSending] = useState(false);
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
        .eq('integration_name', 'smtp_itsm')
        .maybeSingle();
      if (error) throw error;
      if (data) {
        setForm({
          id: data.id,
          smtp_host: data.smtp_host || 'smtp.office365.com',
          smtp_port: data.smtp_port || 587,
          smtp_encryption: data.smtp_encryption || 'tls',
          smtp_username: data.smtp_username || '',
          smtp_password_encrypted: data.smtp_password_encrypted || '',
          smtp_from_name: data.smtp_from_name || 'IT Support',
          from_email: data.from_email || '',
          is_enabled: data.is_enabled ?? true,
        });
        setTestTo(data.from_email || '');
        setShared(!data.smtp_password_encrypted);
      }
      const { data: masterRow } = await supabase
        .from('integration_settings')
        .select('smtp_host,smtp_port,smtp_encryption,smtp_username,smtp_password_encrypted')
        .eq('integration_name', 'smtp')
        .maybeSingle();
      if (masterRow?.smtp_host) {
        setMaster({
          host: masterRow.smtp_host,
          port: masterRow.smtp_port || 587,
          encryption: masterRow.smtp_encryption || 'tls',
          username: masterRow.smtp_username || '',
          password: masterRow.smtp_password_encrypted || '',
        });
      }
    } catch (err) {
      console.error(err);
      toast({ title: 'Failed to load ITSM sender settings', variant: 'destructive' });
    } finally {
      setLoading(false);
    }
  };

  const resolvedFrom = (form.from_email || form.smtp_username || '').trim();
  const resolvedDisplay = resolvedFrom
    ? form.smtp_from_name ? `${form.smtp_from_name} <${resolvedFrom}>` : resolvedFrom
    : 'Not configured';
  const aliasMismatch =
    !shared &&
    Boolean(resolvedFrom && form.smtp_username && resolvedFrom.toLowerCase() !== form.smtp_username.toLowerCase());

  const authConfig = shared
    ? master
      ? { host: master.host, port: master.port, encryption: master.encryption, username: master.username, password: master.password }
      : null
    : { host: form.smtp_host, port: form.smtp_port, encryption: form.smtp_encryption, username: form.smtp_username, password: form.smtp_password_encrypted };

  const smtpConfig = authConfig?.host
    ? {
        host: authConfig.host,
        port: authConfig.port,
        encryption: authConfig.encryption as 'ssl' | 'tls' | 'none',
        username: authConfig.username,
        password: authConfig.password,
        from_name: form.smtp_from_name,
        from_email: resolvedFrom,
      }
    : undefined;

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!resolvedFrom) {
      toast({ title: 'From Email is required', variant: 'destructive' });
      return;
    }
    setSaving(true);
    try {
      const payload = {
        smtp_host: shared ? (master?.host || form.smtp_host) : form.smtp_host,
        smtp_port: shared ? (master?.port || form.smtp_port) : form.smtp_port,
        smtp_encryption: shared ? (master?.encryption || form.smtp_encryption) : form.smtp_encryption,
        smtp_username: shared ? '' : form.smtp_username,
        smtp_password_encrypted: shared ? '' : form.smtp_password_encrypted,
        smtp_from_name: form.smtp_from_name,
        from_email: form.from_email,
        is_enabled: form.is_enabled,
        updated_at: new Date().toISOString(),
      };

      if (form.id) {
        const { error } = await supabase.from('integration_settings').update(payload).eq('id', form.id);
        if (error) throw error;
      } else {
        const { error } = await supabase
          .from('integration_settings')
          .insert({ ...payload, integration_name: 'smtp_itsm', provider_type: 'email' });
        if (error) throw error;
      }

      toast({
        title: 'ITSM sender updated',
        description: `All ITSM emails will be sent from ${resolvedDisplay}.`,
      });
      void load();
    } catch (err: any) {
      toast({ title: 'Failed to save', description: err?.message, variant: 'destructive' });
    } finally {
      setSaving(false);
    }
  };

  const testConnection = async () => {
    setTesting(true);
    setResult(null);
    setMessage('');
    try {
      if (!smtpConfig) throw new Error('No SMTP credentials available. Configure the Master Sender first.');
      const data = await verifySmtpConnection(smtpConfig);
      if (data.success) {
        setResult('success');
        setMessage(`Connection verified for ${smtpConfig.username}${shared ? ` (sending as ${resolvedFrom})` : ''}. No email was sent.`);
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
        <div style="background:#2383E2;color:#ffffff;padding:16px 20px;font-size:16px;font-weight:600">IT Support Sender Verification</div>
        <div style="padding:20px;color:#111827;font-size:14px;line-height:1.6">
          <p>This is a sample ITSM ticket notification.</p>
          <p><strong>Expected From:</strong> ${resolvedDisplay}</p>
          <p>If the From address of this email is not <strong>${resolvedFrom}</strong>, the mailbox credentials or Send-As rights need to be corrected.</p>
          <p style="color:#6b7280;font-size:12px">Sent ${new Date().toLocaleString()}</p>
        </div>
      </div>`;
    try {
      const data: any = await sendEmail({
        to: testTo,
        subject: 'ITSM sender verification (support mailbox)',
        html,
        from: resolvedFrom,
        sender_name: form.smtp_from_name || 'IT Support',
        allow_alias_from: true,
        reply_to: resolvedFrom,
        test_mode: true,
        email_type: 'smtp_test',
        module_source: 'itsm',
        smtp_config: smtpConfig,
      });
      if (data?.success === false) {
        setResult('error');
        setMessage(data?.message || data?.error || 'Failed to send sample email.');
      } else {
        setResult('success');
        setMessage(`Sample sent to ${testTo}. Actual From: ${(data as any)?.from || resolvedDisplay}`);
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
                <LifeBuoy className="h-4 w-4 text-primary" />
                ITSM Support Sender
              </CardTitle>
              <CardDescription>
                Every ITSM / service desk email is sent from this mailbox, independent of the master sender.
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
                <Label className="font-medium">Use this sender for ITSM emails</Label>
                <p className="text-xs text-muted-foreground">
                  When off, ITSM emails fall back to the master sender identity
                </p>
              </div>
              <Switch checked={form.is_enabled} onCheckedChange={(v) => setForm({ ...form, is_enabled: v })} />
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
                  placeholder="support@cybaemtech.com"
                />
              </div>
            </div>

            <Separator />

            <div className="flex items-center justify-between rounded-lg border bg-muted/40 p-4">
              <div>
                <Label className="font-medium">Shared mailbox (no password)</Label>
                <p className="text-xs text-muted-foreground">
                  support@ is a shared mailbox — authenticate with the master sender account and send as this
                  address using Send As / shared mailbox rights.
                </p>
              </div>
              <Switch checked={shared} onCheckedChange={setShared} />
            </div>

            {shared ? (
              <Alert>
                <ShieldCheck className="h-4 w-4" />
                <AlertDescription>
                  Authenticating as <span className="font-medium">{master?.username || 'the master sender'}</span> on{' '}
                  {master?.host || 'the master SMTP host'} and sending as{' '}
                  <span className="font-medium">{resolvedFrom || 'support@cybaemtech.com'}</span>. No password needed
                  here — grant the master account "Send As" rights on the shared mailbox in Microsoft 365.
                </AlertDescription>
              </Alert>
            ) : (
            <>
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
                <Select value={form.smtp_encryption} onValueChange={(v) => setForm({ ...form, smtp_encryption: v })}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="none">None</SelectItem>
                    <SelectItem value="ssl">SSL</SelectItem>
                    <SelectItem value="tls">TLS (Recommended)</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label>Mailbox Username</Label>
                <Input
                  value={form.smtp_username}
                  onChange={(e) => setForm({ ...form, smtp_username: e.target.value })}
                  placeholder="support@cybaemtech.com"
                />
              </div>
              <div className="space-y-2">
                <Label>Mailbox Password</Label>
                <Input
                  type="password"
                  value={form.smtp_password_encrypted}
                  onChange={(e) => setForm({ ...form, smtp_password_encrypted: e.target.value })}
                  placeholder="••••••••"
                />
              </div>
            </div>
            </>
            )}



            {aliasMismatch && (
              <Alert variant="destructive">
                <XCircle className="h-4 w-4" />
                <AlertDescription>
                  The From email differs from the authenticated mailbox. Microsoft 365 will reject this with
                  <span className="font-medium"> SendAsDenied</span> unless {form.smtp_username} has "Send As"
                  rights on {resolvedFrom}. Use the support mailbox credentials directly to avoid this.
                </AlertDescription>
              </Alert>
            )}

            <Alert>
              <ShieldCheck className="h-4 w-4" />
              <AlertDescription>
                <span className="font-medium">Used by:</span> {USED_BY.join(' • ')}
              </AlertDescription>
            </Alert>

            <div className="flex flex-wrap gap-2">
              <Button type="submit" disabled={saving}>
                {saving ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Save className="mr-2 h-4 w-4" />}
                Save ITSM sender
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
          <CardTitle className="text-base">Verify support sender</CardTitle>
          <CardDescription>
            Send a sample ticket email and confirm it actually arrives from {resolvedFrom || 'the support mailbox'}.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-3">
          <div className="flex flex-wrap items-end gap-2">
            <div className="min-w-[240px] flex-1 space-y-2">
              <Label>Send test to</Label>
              <Input
                type="email"
                value={testTo}
                onChange={(e) => setTestTo(e.target.value)}
                placeholder="you@company.com"
              />
            </div>
            <Button type="button" onClick={sendSample} disabled={sending || !testTo || !resolvedFrom}>
              {sending ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Send className="mr-2 h-4 w-4" />}
              Send sample
            </Button>
          </div>

          {result && (
            <Alert variant={result === 'error' ? 'destructive' : 'default'}>
              {result === 'success' ? <CheckCircle className="h-4 w-4" /> : <XCircle className="h-4 w-4" />}
              <AlertDescription className="break-words">{message}</AlertDescription>
            </Alert>
          )}
        </CardContent>
      </Card>
    </div>
  );
};

export default ItsmSenderSettings;
