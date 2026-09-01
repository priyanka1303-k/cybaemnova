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
import { Loader2, Save, Send, ShieldCheck, LifeBuoy, Mail, TestTube, CheckCircle, XCircle, Info } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { toast } from '@/hooks/use-toast';
import { verifySmtpConnection, sendEmail } from '@/lib/sendEmail';

interface ItsmSender {
  id: string;
  smtp_host: string;
  smtp_port: number;
  smtp_encryption: string;
  /** The real licensed mailbox used for SMTP AUTH (e.g. admin@cybaemtech.com) */
  smtp_username: string;
  smtp_password_encrypted: string;
  smtp_from_name: string;
  /** The display From address shown to recipients (e.g. noreply@cybaemtech.com) */
  from_email: string;
  is_enabled: boolean;
}

const EMPTY: ItsmSender = {
  id: '',
  smtp_host: 'smtp.office365.com',
  smtp_port: 587,
  smtp_encryption: 'tls',
  smtp_username: '',
  smtp_password_encrypted: '',
  smtp_from_name: 'IT Support',
  from_email: 'noreply@cybaemtech.com',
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
      // Try smtp_itsm first, then fall back to smtp (master sender)
      const { data } = await supabase
        .from('integration_settings')
        .select('*')
        .or('integration_name.eq.smtp_itsm,integration_name.eq.smtp')
        .order('is_enabled', { ascending: false })
        .order('updated_at', { ascending: false });

      const itsmRow = (data || []).find((r: any) => r.integration_name === 'smtp_itsm');
      const masterRow = (data || []).find((r: any) => r.integration_name === 'smtp');
      const row = itsmRow || masterRow;

      if (row) {
        setForm({
          id: itsmRow?.id || '',
          smtp_host: row.smtp_host || 'smtp.office365.com',
          smtp_port: row.smtp_port || 587,
          smtp_encryption: row.smtp_encryption || 'tls',
          smtp_username: row.smtp_username || '',
          smtp_password_encrypted: row.smtp_password_encrypted || '',
          smtp_from_name: row.smtp_from_name || 'IT Support',
          from_email: itsmRow?.from_email || 'noreply@cybaemtech.com',
          is_enabled: row.is_enabled ?? true,
        });
        setTestTo(itsmRow?.from_email || row.from_email || '');
      }
    } catch (err) {
      console.error(err);
      toast({ title: 'Failed to load ITSM sender settings', variant: 'destructive' });
    } finally {
      setLoading(false);
    }
  };

  const smtpConfig = form.smtp_host && form.smtp_username && form.smtp_password_encrypted
    ? {
        host: form.smtp_host,
        port: form.smtp_port,
        encryption: form.smtp_encryption as 'ssl' | 'tls' | 'none',
        username: form.smtp_username,
        password: form.smtp_password_encrypted,
        from_name: form.smtp_from_name,
        from_email: form.from_email,
      }
    : undefined;

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.from_email) {
      toast({ title: 'Display From Email is required', variant: 'destructive' });
      return;
    }
    if (!form.smtp_username) {
      toast({ title: 'Auth Account (SMTP Username) is required', variant: 'destructive' });
      return;
    }
    if (!form.smtp_password_encrypted) {
      toast({ title: 'Password is required — use the Microsoft 365 password for the auth account', variant: 'destructive' });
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
        updated_at: new Date().toISOString(),
      };

      if (form.id) {
        const { error } = await supabase.from('integration_settings').update(payload).eq('id', form.id);
        if (error) throw error;
      } else {
        const { data: inserted, error } = await supabase
          .from('integration_settings')
          .insert({ ...payload, integration_name: 'smtp_itsm', provider_type: 'email' })
          .select()
          .maybeSingle();
        if (error) throw error;
        if (inserted) setForm(f => ({ ...f, id: (inserted as any).id }));
      }

      toast({
        title: 'ITSM sender saved',
        description: `Auth: ${form.smtp_username} → From: ${form.from_email}`,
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
      if (!smtpConfig) throw new Error('Fill in Auth Account + Password first, then test.');
      const data = await verifySmtpConnection(smtpConfig);
      if (data.success) {
        setResult('success');
        setMessage(`Connected as ${form.smtp_username}. Emails will show From: ${form.from_email}`);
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
    if (!testTo || !form.from_email) return;
    setSending(true);
    setResult(null);
    setMessage('');
    const html = `
      <div style="font-family:Segoe UI,Arial,sans-serif;max-width:640px;margin:0 auto;border:1px solid #e5e7eb;border-radius:8px;overflow:hidden">
        <div style="background:#7C3AED;color:#ffffff;padding:16px 20px;font-size:16px;font-weight:600">ITSM Sender Verification</div>
        <div style="padding:20px;color:#111827;font-size:14px;line-height:1.6">
          <p>This is a sample ITSM ticket notification.</p>
          <p><strong>Auth Account:</strong> ${form.smtp_username}</p>
          <p><strong>Display From:</strong> ${form.from_email}</p>
          <p>If this email arrived, all ITSM ticket notifications (assigned, created, updated) will now be delivered to assignees.</p>
          <p style="color:#6b7280;font-size:12px">Sent ${new Date().toLocaleString()}</p>
        </div>
      </div>`;
    try {
      const data: any = await sendEmail({
        to: testTo,
        subject: '[Nova ITSM] Sender verification — ' + new Date().toISOString(),
        html,
        from: form.from_email,
        sender_name: form.smtp_from_name || 'IT Support',
        allow_alias_from: true,
        reply_to: form.smtp_username,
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
        setMessage(`Sample sent to ${testTo}. Check inbox — From should show ${form.from_email}`);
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
      <Alert className="border-blue-200 bg-blue-50">
        <Info className="h-4 w-4 text-blue-600" />
        <AlertDescription className="text-blue-800 text-sm">
          <strong>How it works:</strong> Microsoft 365 Groups (like <code>support@cybaemtech.com</code>) have no password and cannot authenticate to SMTP.
          You need a <strong>real licensed mailbox</strong> (e.g. your admin account) for authentication.
          Recipients will see <code>noreply@cybaemtech.com</code> as the From address.
        </AlertDescription>
      </Alert>

      <Card>
        <CardHeader className="pb-3">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <CardTitle className="flex items-center gap-2 text-base">
                <LifeBuoy className="h-4 w-4 text-primary" />
                ITSM Email Sender
              </CardTitle>
              <CardDescription>
                Configure which account sends ITSM emails and what recipients see as the From address.
              </CardDescription>
            </div>
            <Badge variant={form.is_enabled ? 'default' : 'secondary'} className="gap-1">
              <Mail className="h-3 w-3" />
              {form.from_email || 'Not configured'}
            </Badge>
          </div>
        </CardHeader>
        <CardContent>
          <form onSubmit={save} className="space-y-5">
            <div className="flex items-center justify-between rounded-lg border bg-muted/40 p-4">
              <div>
                <Label className="font-medium">Enable ITSM email notifications</Label>
                <p className="text-xs text-muted-foreground">When off, ITSM ticket emails will not be sent</p>
              </div>
              <Switch checked={form.is_enabled} onCheckedChange={(v) => setForm({ ...form, is_enabled: v })} />
            </div>

            <Separator />

            {/* Section 1: Display From */}
            <div className="space-y-3">
              <div className="text-sm font-semibold">📧 Display From — what recipients see</div>
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-2">
                  <Label>From Name</Label>
                  <Input
                    value={form.smtp_from_name}
                    onChange={(e) => setForm({ ...form, smtp_from_name: e.target.value })}
                    placeholder="IT Support"
                  />
                </div>
                <div className="space-y-2">
                  <Label>From Email <span className="text-xs text-muted-foreground">(shown in inbox)</span></Label>
                  <Input
                    type="email"
                    value={form.from_email}
                    onChange={(e) => setForm({ ...form, from_email: e.target.value })}
                    placeholder="noreply@cybaemtech.com"
                  />
                </div>
              </div>
            </div>

            <Separator />

            {/* Section 2: SMTP Auth */}
            <div className="space-y-3">
              <div className="text-sm font-semibold">🔐 SMTP Authentication — real licensed M365 mailbox</div>
              <Alert>
                <ShieldCheck className="h-4 w-4" />
                <AlertDescription>
                  Enter a <strong>real Microsoft 365 licensed user</strong> with SMTP Auth enabled (not a group).
                  This is invisible to recipients — they only see the From Email above.
                  Enable SMTP Auth at{' '}
                  <a href="https://admin.microsoft.com" target="_blank" rel="noreferrer" className="underline">admin.microsoft.com</a>{' '}
                  → Users → Active Users → select user → Mail → Manage email apps → enable SMTP.
                </AlertDescription>
              </Alert>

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
                  <Label>Auth Account <span className="text-red-500">*</span></Label>
                  <Input
                    value={form.smtp_username}
                    onChange={(e) => setForm({ ...form, smtp_username: e.target.value })}
                    placeholder="sujay.palande@cybaemtech.com"
                  />
                  <p className="text-xs text-muted-foreground">Real licensed M365 mailbox</p>
                </div>
                <div className="space-y-2">
                  <Label>Password <span className="text-red-500">*</span></Label>
                  <Input
                    type="password"
                    value={form.smtp_password_encrypted}
                    onChange={(e) => setForm({ ...form, smtp_password_encrypted: e.target.value })}
                    placeholder="M365 account password"
                  />
                </div>
              </div>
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
                Save ITSM sender
              </Button>
              <Button type="button" variant="outline" onClick={testConnection} disabled={testing || !smtpConfig}>
                {testing ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <TestTube className="mr-2 h-4 w-4" />}
                Test connection
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-base">Send test email</CardTitle>
          <CardDescription>
            Send a sample ticket notification — confirm it arrives From: <strong>{form.from_email || 'noreply@...'}</strong>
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
                placeholder="ganesh.kale@cybaemtech.com"
              />
            </div>
            <Button type="button" onClick={sendSample} disabled={sending || !testTo || !smtpConfig}>
              {sending ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Send className="mr-2 h-4 w-4" />}
              Send sample
            </Button>
          </div>

          {!smtpConfig && (
            <Alert variant="destructive">
              <XCircle className="h-4 w-4" />
              <AlertDescription>
                Enter and save Auth Account username + password above before testing.
              </AlertDescription>
            </Alert>
          )}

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
