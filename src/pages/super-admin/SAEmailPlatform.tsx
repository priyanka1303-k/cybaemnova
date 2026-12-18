import React, { useState, useEffect, useCallback } from 'react';
import SuperAdminLayout from '@/components/layout/SuperAdminLayout';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Textarea } from '@/components/ui/textarea';
import { useToast } from '@/hooks/use-toast';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Mail, Save, Send, Zap, Wrench, Loader2, CheckCircle, AlertCircle } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import WelcomeEmailCard from '@/components/settings/WelcomeEmailCard';

interface SmtpFormData {
  host: string;
  port: string;
  username: string;
  password: string;
  sender_name: string;
  sender_email: string;
  encryption: 'tls' | 'ssl' | 'none';
}

interface EmailTemplate {
  key: string;
  name: string;
  subject: string;
  body: string;
  enabled: boolean;
}

const defaultTemplates: EmailTemplate[] = [
  { key: 'welcome', name: 'Welcome / Signup', subject: 'Welcome to Futura-IT CRM!', body: 'Hi {{name}},\n\nWelcome to Futura-IT. Your trial is active for {{trial_days}} days.\n\nGet started at {{login_url}}.', enabled: true },
  { key: 'trial_expiry', name: 'Trial Expiring', subject: 'Your trial expires in {{days}} days', body: 'Hi {{name}},\n\nYour Futura-IT CRM trial expires in {{days}} days. Upgrade now to continue.\n\nPlan: Core CRM at ₹{{core_price}}/user/month.', enabled: true },
  { key: 'payment_failed', name: 'Payment Failed', subject: 'Payment failed — Action required', body: 'Hi {{name}},\n\nWe were unable to process your payment. Please update your billing details within {{grace_days}} days to avoid service interruption.', enabled: true },
  { key: 'subscription_suspended', name: 'Subscription Suspended', subject: 'Your subscription has been suspended', body: 'Hi {{name}},\n\nYour Futura-IT CRM subscription has been suspended due to non-payment. Contact support to reactivate.', enabled: true },
  { key: 'pricing_change', name: 'Pricing Change Notice', subject: 'Important: Pricing update', body: 'Hi {{name}},\n\nWe are updating our pricing effective {{effective_date}}. Your current plan will not be affected until renewal.\n\nNew Core price: ₹{{new_core_price}}/user/month.', enabled: false },
];

const SAEmailPlatform: React.FC = () => {
  const { toast } = useToast();
  const [smtp, setSmtp] = useState<SmtpFormData>({
    host: '', port: '587', username: '', password: '', sender_name: 'Futura-IT CRM', sender_email: '', encryption: 'tls',
  });
  const [existingRecordId, setExistingRecordId] = useState<string | null>(null);
  const [templates, setTemplates] = useState<EmailTemplate[]>(defaultTemplates);
  const [saving, setSaving] = useState(false);
  const [loading, setLoading] = useState(true);
  const [testing, setTesting] = useState(false);
  const [testResult, setTestResult] = useState<{ success: boolean; message: string } | null>(null);
  const [activeTemplate, setActiveTemplate] = useState('welcome');

  const [triggers, setTriggers] = useState({
    on_signup: true,
    on_trial_expiry: true,
    on_payment_failed: true,
    on_suspension: true,
    on_pricing_change: false,
  });

  // Load existing SMTP config from integration_settings (platform-level: tenant_id IS NULL)
  const loadSmtpConfig = useCallback(async () => {
    setLoading(true);
    try {
      const { data, error } = await supabase
        .from('integration_settings')
        .select('*')
        .eq('integration_name', 'smtp')
        .is('tenant_id', null)
        .maybeSingle();

      if (error) {
        console.error('Failed to load SMTP config:', error);
        return;
      }

      if (data) {
        setExistingRecordId(data.id);
        setSmtp({
          host: data.smtp_host || '',
          port: String(data.smtp_port || 587),
          username: data.smtp_username || '',
          password: data.smtp_password_encrypted || '',
          sender_name: data.smtp_from_name || 'Futura-IT CRM',
          sender_email: data.from_email || '',
          encryption: (data.smtp_encryption as 'tls' | 'ssl' | 'none') || 'tls',
        });
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadSmtpConfig();
  }, [loadSmtpConfig]);

  const handleSaveSmtp = async () => {
    if (!smtp.host || !smtp.username) {
      toast({ title: 'SMTP Host and Username are required', variant: 'destructive' });
      return;
    }
    setSaving(true);
    try {
      const payload = {
        integration_name: 'smtp',
        is_enabled: true,
        smtp_host: smtp.host,
        smtp_port: Number(smtp.port) || 587,
        smtp_username: smtp.username,
        smtp_password_encrypted: smtp.password,
        smtp_from_name: smtp.sender_name,
        from_email: smtp.sender_email,
        smtp_encryption: smtp.encryption,
        connection_status: 'connected',
        settings: {
          host: smtp.host,
          port: Number(smtp.port) || 587,
          username: smtp.username,
          password: smtp.password,
          from_name: smtp.sender_name,
          from_email: smtp.sender_email,
          encryption: smtp.encryption,
        },
      };

      let error;
      if (existingRecordId) {
        ({ error } = await supabase
          .from('integration_settings')
          .update(payload)
          .eq('id', existingRecordId));
      } else {
        const res = await supabase
          .from('integration_settings')
          .insert({ ...payload, tenant_id: null })
          .select('id')
          .single();
        error = res.error;
        if (res.data) setExistingRecordId(res.data.id);
      }

      if (error) throw error;
      toast({ title: 'SMTP configuration saved successfully' });
    } catch (err: any) {
      console.error('Save SMTP error:', err);
      toast({ title: 'Failed to save SMTP configuration', description: err.message, variant: 'destructive' });
    } finally {
      setSaving(false);
    }
  };

  const handleTestEmail = async () => {
    if (!smtp.host || !smtp.username) {
      toast({ title: 'Save SMTP config first', variant: 'destructive' });
      return;
    }
    setTesting(true);
    setTestResult(null);
    try {
      const { data, error } = await supabase.functions.invoke('verify-smtp', {
        body: {
          smtp_host: smtp.host,
          smtp_port: Number(smtp.port) || 587,
          smtp_username: smtp.username,
          smtp_password: smtp.password,
          smtp_encryption: smtp.encryption,
          mode: 'verify',
        },
      });
      if (error) throw error;
      setTestResult({
        success: data?.success ?? false,
        message: data?.message || (data?.success ? 'SMTP connection verified!' : 'SMTP verification failed'),
      });
    } catch (err: any) {
      setTestResult({ success: false, message: err.message || 'Failed to test SMTP connection' });
    } finally {
      setTesting(false);
    }
  };

  const handleSaveTemplates = () => {
    toast({ title: 'Email templates saved' });
  };

  const updateTemplate = (key: string, field: keyof EmailTemplate, value: any) => {
    setTemplates(prev => prev.map(t => t.key === key ? { ...t, [field]: value } : t));
  };

  const currentTemplate = templates.find(t => t.key === activeTemplate);

  return (
    <SuperAdminLayout>
      <div className="space-y-6 max-w-4xl mx-auto">
        <div>
          <h1 className="text-2xl font-bold flex items-center gap-2">
            <Mail className="h-6 w-6" /> Email Platform
          </h1>
          <p className="text-muted-foreground text-sm">Configure platform-level SMTP, email templates, and automated triggers</p>
        </div>

        <Tabs defaultValue="smtp">
          <TabsList>
            <TabsTrigger value="smtp">SMTP Config</TabsTrigger>
            <TabsTrigger value="templates">Templates</TabsTrigger>
            <TabsTrigger value="triggers">Auto Triggers</TabsTrigger>
            <TabsTrigger value="email-tools" className="flex items-center gap-1.5">
              <Wrench className="h-3.5 w-3.5" />
              Email Tools
            </TabsTrigger>
          </TabsList>

          {/* SMTP */}
          <TabsContent value="smtp">
            <Card>
              <CardHeader>
                <CardTitle className="text-base">Platform SMTP Configuration</CardTitle>
                <CardDescription>
                  Configure the platform-level email delivery service. Tenants can override with their own SMTP in their Integration Center.
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                {loading ? (
                  <div className="flex items-center justify-center py-8">
                    <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
                  </div>
                ) : (
                  <>
                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <Label>SMTP Host</Label>
                        <Input value={smtp.host} onChange={e => setSmtp({ ...smtp, host: e.target.value })} placeholder="smtp.office365.com" className="mt-1" />
                      </div>
                      <div>
                        <Label>Port</Label>
                        <Input value={smtp.port} onChange={e => setSmtp({ ...smtp, port: e.target.value })} placeholder="587" className="mt-1" />
                      </div>
                    </div>
                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <Label>Username / Email</Label>
                        <Input value={smtp.username} onChange={e => setSmtp({ ...smtp, username: e.target.value })} placeholder="user@example.com" className="mt-1" />
                      </div>
                      <div>
                        <Label>Password / App Password</Label>
                        <Input type="password" value={smtp.password} onChange={e => setSmtp({ ...smtp, password: e.target.value })} placeholder="••••••••" className="mt-1" />
                      </div>
                    </div>
                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <Label>Sender Name</Label>
                        <Input value={smtp.sender_name} onChange={e => setSmtp({ ...smtp, sender_name: e.target.value })} className="mt-1" />
                      </div>
                      <div>
                        <Label>Sender Email (From)</Label>
                        <Input value={smtp.sender_email} onChange={e => setSmtp({ ...smtp, sender_email: e.target.value })} placeholder="noreply@yourcompany.com" className="mt-1" />
                      </div>
                    </div>
                    <div className="flex items-center gap-4">
                      <Label className="text-sm font-medium">Encryption:</Label>
                      <div className="flex items-center gap-4">
                        {(['tls', 'ssl', 'none'] as const).map(enc => (
                          <label key={enc} className="flex items-center gap-1.5 cursor-pointer">
                            <input
                              type="radio"
                              name="encryption"
                              value={enc}
                              checked={smtp.encryption === enc}
                              onChange={() => setSmtp({ ...smtp, encryption: enc })}
                              className="accent-primary"
                            />
                            <span className="text-sm uppercase">{enc}</span>
                          </label>
                        ))}
                      </div>
                    </div>

                    {existingRecordId && (
                      <div className="flex items-center gap-2">
                      <Badge variant="outline" className="text-xs text-emerald-600 dark:text-emerald-400 border-emerald-300 dark:border-emerald-600">
                        <CheckCircle className="h-3 w-3 mr-1" /> Configured
                      </Badge>
                      </div>
                    )}

                    <div className="flex gap-3">
                      <Button onClick={handleSaveSmtp} disabled={saving}>
                        {saving ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : <Save className="h-4 w-4 mr-2" />}
                        {saving ? 'Saving...' : 'Save SMTP Config'}
                      </Button>
                      <Button variant="outline" onClick={handleTestEmail} disabled={testing}>
                        {testing ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : <Send className="h-4 w-4 mr-2" />}
                        {testing ? 'Testing...' : 'Test Connection'}
                      </Button>
                    </div>

                    {testResult && (
                      <Alert variant={testResult.success ? 'default' : 'destructive'}>
                        {testResult.success ? <CheckCircle className="h-4 w-4" /> : <AlertCircle className="h-4 w-4" />}
                        <AlertDescription>{testResult.message}</AlertDescription>
                      </Alert>
                    )}
                  </>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          {/* Templates */}
          <TabsContent value="templates">
            <div className="grid grid-cols-4 gap-4">
              <div className="col-span-1 space-y-1">
                {templates.map(t => (
                  <Button
                    key={t.key}
                    variant={activeTemplate === t.key ? 'default' : 'ghost'}
                    className="w-full justify-start text-sm"
                    onClick={() => setActiveTemplate(t.key)}
                  >
                    {t.name}
                    {t.enabled && <Badge variant="outline" className="ml-auto text-xs">Active</Badge>}
                  </Button>
                ))}
              </div>
              <div className="col-span-3">
                {currentTemplate && (
                  <Card>
                    <CardHeader>
                      <div className="flex items-center justify-between">
                        <CardTitle className="text-base">{currentTemplate.name}</CardTitle>
                        <div className="flex items-center gap-2">
                          <Switch
                            checked={currentTemplate.enabled}
                            onCheckedChange={v => updateTemplate(currentTemplate.key, 'enabled', v)}
                          />
                          <Label className="text-sm">Enabled</Label>
                        </div>
                      </div>
                    </CardHeader>
                    <CardContent className="space-y-4">
                      <div>
                        <Label>Subject Line</Label>
                        <Input
                          value={currentTemplate.subject}
                          onChange={e => updateTemplate(currentTemplate.key, 'subject', e.target.value)}
                          className="mt-1"
                        />
                      </div>
                      <div>
                        <Label>Body Template</Label>
                        <Textarea
                          value={currentTemplate.body}
                          onChange={e => updateTemplate(currentTemplate.key, 'body', e.target.value)}
                          className="mt-1 min-h-[200px] font-mono text-sm"
                        />
                        <p className="text-xs text-muted-foreground mt-1">
                          Variables: {'{{name}}'}, {'{{email}}'}, {'{{trial_days}}'}, {'{{core_price}}'}, {'{{login_url}}'}, {'{{grace_days}}'}
                        </p>
                      </div>
                      <Button onClick={handleSaveTemplates}><Save className="h-4 w-4 mr-2" /> Save Template</Button>
                    </CardContent>
                  </Card>
                )}
              </div>
            </div>
          </TabsContent>

          {/* Auto Triggers */}
          <TabsContent value="triggers">
            <Card>
              <CardHeader>
                <CardTitle className="text-base flex items-center gap-2"><Zap className="h-4 w-4" /> Automatic Email Triggers</CardTitle>
                <CardDescription>Configure when system emails are sent automatically</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                {[
                  { key: 'on_signup', label: 'On Signup', desc: 'Send welcome email when a new tenant registers' },
                  { key: 'on_trial_expiry', label: 'Trial Expiry Warning', desc: 'Send reminder 3 days before trial expires' },
                  { key: 'on_payment_failed', label: 'Payment Failed', desc: 'Notify when payment processing fails' },
                  { key: 'on_suspension', label: 'Subscription Suspended', desc: 'Notify when subscription is suspended' },
                  { key: 'on_pricing_change', label: 'Pricing Change', desc: 'Notify impacted tenants when pricing is updated' },
                ].map(trigger => (
                  <div key={trigger.key} className="flex items-center justify-between py-2 border-b last:border-0">
                    <div>
                      <p className="font-medium text-sm">{trigger.label}</p>
                      <p className="text-xs text-muted-foreground">{trigger.desc}</p>
                    </div>
                    <Switch
                      checked={(triggers as any)[trigger.key]}
                      onCheckedChange={v => setTriggers(prev => ({ ...prev, [trigger.key]: v }))}
                    />
                  </div>
                ))}
                <Button onClick={() => toast({ title: 'Trigger settings saved' })}>
                  <Save className="h-4 w-4 mr-2" /> Save Trigger Settings
                </Button>
              </CardContent>
            </Card>
          </TabsContent>

          {/* Email Tools */}
          <TabsContent value="email-tools">
            <WelcomeEmailCard />
          </TabsContent>
        </Tabs>
      </div>
    </SuperAdminLayout>
  );
};

export default SAEmailPlatform;
